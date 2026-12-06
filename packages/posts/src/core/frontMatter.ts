import { test } from '@std/front-matter/test'
import { extract } from '@std/front-matter/yaml'
import { stringify } from '@std/yaml'

/** YAML の front matter と本文に分ける。front matter がなければ全体を本文とする */
export function parseFrontMatter(text: string): { attrs: unknown; body: string } {
  if (!test(text, ['yaml'])) {
    return { attrs: {}, body: text }
  }
  const { attrs, body } = extract(text)
  return { attrs, body }
}

/** parseFrontMatter で読める Markdown を作る */
export function stringifyFrontMatter(body: string, attrs: Record<string, unknown>): string {
  // undefined の項目を省き長い値も折り返さない
  const yaml = stringify(attrs, { skipInvalid: true, lineWidth: -1 })
  return `---\n${yaml}---\n${body.endsWith('\n') ? body : `${body}\n`}`
}
