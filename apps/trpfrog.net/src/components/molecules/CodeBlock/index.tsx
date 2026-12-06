import 'server-only'
import * as React from 'react'

import './shiki-style.css'
import {
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationHighlight,
} from '@shikijs/transformers'
import { addClassToHast, createHighlighterCore, type HighlighterCore } from 'shiki/core'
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
 * Cloudflare Workers は WASM を実行時にコンパイルできないので、Oniguruma (WASM) ではなく
 * JavaScript の正規表現エンジンを使う。対応しない正規表現があっても、その部分だけ色付けを諦める (forgiving)。
 * `shiki` から読むと全言語・全テーマが Worker に入るので、`shiki/core` に使う分だけ渡す。
 */
let highlighterPromise: Promise<HighlighterCore> | undefined

function getHighlighter() {
  highlighterPromise ??= createHighlighterCore({
    themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
    langs: [], // 言語は後から lazy load
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  })
  return highlighterPromise
}

const languageModules = {
  js: () => import('shiki/langs/javascript.mjs'),
  ts: () => import('shiki/langs/typescript.mjs'),
  sh: () => import('shiki/langs/shellscript.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  scss: () => import('shiki/langs/scss.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  jsx: () => import('shiki/langs/jsx.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  go: () => import('shiki/langs/go.mjs'),
  markdown: () => import('shiki/langs/markdown.mjs'),
} satisfies Record<Exclude<LanguageCode, 'text' | 'ansi'>, unknown>

async function loadLanguage(languageCode: LanguageCode): Promise<void> {
  // text と ansi は shiki に組み込まれている
  if (languageCode === 'text' || languageCode === 'ansi') {
    return
  }
  const highlighter = await getHighlighter()
  await highlighter.loadLanguage(languageModules[languageCode]())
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
