import 'server-only'
import * as React from 'react'

import './shiki-style.css'
import {
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationHighlight,
} from '@shikijs/transformers'
import { addClassToHast, bundledLanguages, createHighlighter } from 'shiki'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import type { Except } from 'type-fest'

import { tv } from '@/lib/tailwind'

import { LanguageCode } from './language-code'
import { languageDisplayNames } from './language-display-names'
import { PlainCodeBlock } from './PlainCodeBlock'

export type CodeBlockProps = Except<React.ComponentPropsWithoutRef<'div'>, 'children'> & {
  children?: string
  language?: LanguageCode
  fileName?: string
  url?: string
  showBar?: boolean
}

const createStyles = tv({
  slots: {
    code: 'tw:py-4 tw:sp:py-3',
    line: 'tw:inline-block tw:w-full tw:px-4 tw:sp:px-3',
  },
  variants: {
    showBar: {
      true: { code: 'tw:py-3' },
      false: {},
    },
    wrap: {
      true: { code: 'tw:whitespace-pre-wrap' },
      false: { code: 'tw:w-full tw:min-w-max' },
    },
  },
  defaultVariants: {
    showBar: true,
    wrap: false,
  },
})

/**
 * v3: getSingletonHighlighter は使わず、モジュールスコープのシングルトンを自前で確保。
 * Cloudflare Workers は WASM を実行時にコンパイルできないので、Oniguruma (WASM) ではなく
 * JavaScript の正規表現エンジンを使う。対応しない正規表現があっても、その部分だけ色付けを諦める (forgiving)。
 */
let highlighterPromise: Promise<import('shiki').Highlighter> | undefined

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: [], // 言語は後から lazy load
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    })
  }
  return highlighterPromise
}

async function loadLanguage(languageCode: LanguageCode): Promise<void> {
  const highlighter = await getHighlighter()

  // built-in languages
  if (languageCode === 'text' || languageCode === 'ansi') {
    return
  }
  // lazy load the language
  const langModule = await bundledLanguages[languageCode]()
  await highlighter.loadLanguage(langModule)
}

export async function CodeBlock(props: CodeBlockProps) {
  'use cache'

  const { children, language, showBar, fileName, url, ...rest } = props

  if (language) {
    await loadLanguage(language)
  }

  const styles = createStyles({ showBar }) // TODO: `wrap: prefixes.includes('wrap')` が何に使われていたのか調べる

  const highlighter = await getHighlighter()
  const codeHtml = highlighter.codeToHtml((props.children as string).trimEnd(), {
    lang: language ?? 'text',
    themes: {
      light: 'github-light',
      dark: 'github-dark',
    },
    cssVariablePrefix: '--shiki-',
    transformers: [
      transformerNotationDiff({ matchAlgorithm: 'v3' }),
      transformerNotationHighlight(),
      transformerNotationErrorLevel(),
      {
        // スクロールのためのフォーカスは ScrollArea のビューポートが受け持つ
        pre(node) {
          delete node.properties.tabindex
        },
        line(hast) {
          addClassToHast(hast, styles.line())
        },
        postprocess(html) {
          return html.replace('class="shiki', `class="shiki ${styles.code()}`)
        },
      },
    ],
  })

  return (
    <PlainCodeBlock
      fileName={fileName ?? (language ? languageDisplayNames[language] : undefined)}
      url={url}
      showBar={showBar}
      copyContent={children as string}
      dangerouslySetInnerHTML={{ __html: codeHtml }}
      {...rest}
    />
  )
}
