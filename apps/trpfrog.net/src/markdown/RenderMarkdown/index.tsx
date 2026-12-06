import 'katex/dist/katex.min.css'
import { toJsxRuntime } from 'hast-util-to-jsx-runtime'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import rehypeKatex from 'rehype-katex'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import rehypeUnwrapImage from 'rehype-unwrap-images'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import remarkToc from 'remark-toc'
import { unified } from 'unified'

import { type MarkdownContext } from '@/markdown/types'

import { createMDXComponents } from './createMDXComponents'

// Markdown を JS にコンパイルして評価する MDX と違い、構文木から直接 React 要素を作る。
// Cloudflare Workers は new Function を禁止しているので、評価を伴う描画はできない。
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkToc, { heading: '目次' })
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeKatex)
  .use(rehypeRaw)
  .use(rehypeSlug)
  .use(rehypeUnwrapImage)

export function RenderMarkdown(props: {
  markdown: string
  mode: 'block' | 'inline'
  context?: MarkdownContext
}) {
  const tree = processor.runSync(processor.parse(props.markdown))
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: createMDXComponents({
      inline: props.mode === 'inline',
      context: props.context,
    }),
  })
}
