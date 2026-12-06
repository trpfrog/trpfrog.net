/**
 * gray-matter のうち、このサイトが使う `matter(text)` と `matter.stringify(content, data)` だけを
 * 同じ結果になるよう実装したもの。vite.config.ts で gray-matter をこれに差し替える。
 *
 * gray-matter はモジュールの読み込み時に CommonJS の `require('fs')` を呼ぶ。
 * バンドルすると Cloudflare Workers では require がないため、読み込んだ時点で例外になる。
 */
import { dump, load } from 'js-yaml'

const OPEN = '---'
const CLOSE = '\n---'

export type GrayMatterFile = {
  data: Record<string, unknown>
  content: string
  matter: string
  isEmpty: boolean
}

function parse(input: string): GrayMatterFile {
  const str = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  // `----` のように区切りの後に同じ文字が続くものは front matter ではない
  if (!str.startsWith(OPEN) || str.charAt(OPEN.length) === '-') {
    return { data: {}, content: str, matter: '', isEmpty: false }
  }

  const body = str.slice(OPEN.length)
  const closeIndex = body.indexOf(CLOSE)
  const matter = closeIndex === -1 ? body : body.slice(0, closeIndex)
  const isEmpty = matter.replace(/^\s*#[^\n]+/gm, '').trim() === ''
  const data = isEmpty ? {} : ((load(matter) ?? {}) as Record<string, unknown>)

  let content = closeIndex === -1 ? '' : body.slice(closeIndex + CLOSE.length)
  if (content.startsWith('\r')) content = content.slice(1)
  if (content.startsWith('\n')) content = content.slice(1)

  return { data, content, matter, isEmpty }
}

function withNewline(str: string): string {
  return str.endsWith('\n') ? str : `${str}\n`
}

function stringify(content: string, data: object): string {
  const matter = dump(data).trim()
  const header = matter === '{}' ? '' : withNewline(OPEN) + withNewline(matter) + withNewline('---')
  return header + withNewline(content)
}

const matter = Object.assign(parse, { stringify })

// oxlint-disable-next-line no-restricted-exports -- `import matter from 'gray-matter'` を差し替えるため
export default matter
