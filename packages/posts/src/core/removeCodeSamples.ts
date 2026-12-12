/** 他の言語のブロックは centering のように中身を描画するコンポーネントかもしれない */
const codeLanguages = new Set(['', 'md', 'markdown', 'mdx'])

const fencePattern = /^\s*(`{3,}(?!.*`)|~{3,})\s*(?:no-header:)?([^\s`:{]*)/
const commentPattern = /<!--[\s\S]*?-->/g
const inlineCodePattern = /(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g

/** コードとして表示される部分とコメントを消す */
export function removeCodeSamples(markdown: string): string {
  const openFences: { marker: string; isCode: boolean }[] = []
  const rendered: string[] = []

  for (const line of markdown.replace(commentPattern, '').split('\n')) {
    const innermost = openFences.at(-1)
    const [, marker, language = ''] = fencePattern.exec(line) ?? []
    if (!marker) {
      if (!innermost?.isCode) rendered.push(line.replace(inlineCodePattern, ''))
    } else if (innermost && !language && marker.startsWith(innermost.marker)) {
      openFences.pop()
    } else if (!innermost?.isCode) {
      openFences.push({ marker, isCode: codeLanguages.has(language) })
    }
  }
  return rendered.join('\n')
}
