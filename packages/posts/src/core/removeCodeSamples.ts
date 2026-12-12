import { markdownContainers } from './markdownContainers.ts'

const containerNames = new Set<string>(markdownContainers)

const fencePattern = /^\s*(`{3,}(?!.*`)|~{3,})\s*(\S*)/
const commentPattern = /<!--[\s\S]*?-->/g
const inlineCodePattern = /(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g

/** コードとして表示される部分とコメントを消す */
export function removeCodeSamples(markdown: string): string {
  const openFences: { marker: string; isCode: boolean }[] = []
  const rendered: string[] = []

  for (const line of markdown.replace(commentPattern, '').split('\n')) {
    const innermost = openFences.at(-1)
    const [, marker, name = ''] = fencePattern.exec(line) ?? []
    if (!marker) {
      if (!innermost?.isCode) rendered.push(line.replace(inlineCodePattern, ''))
    } else if (innermost && !name && marker.startsWith(innermost.marker)) {
      openFences.pop()
    } else if (!innermost?.isCode) {
      openFences.push({ marker, isCode: !containerNames.has(name) })
    }
  }
  return rendered.join('\n')
}
