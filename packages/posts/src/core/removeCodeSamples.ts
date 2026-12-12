import { markdownContainers } from './markdownContainers.ts'

const containerNames = new Set<string>(markdownContainers)

/** コードブロックの開始行か終了行 記号と名前を取り出す */
const fencePattern = /^\s*(`{3,}(?!.*`)|~{3,})\s*(\S*)/
const commentPattern = /<!--[\s\S]*?-->/g
/** 同じ数のバッククォートで囲まれた部分 */
const inlineCodePattern = /(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g

/** コードとして表示される部分とコメントを消す */
export function removeCodeSamples(markdown: string): string {
  // 入れ子を追うために 開いているブロックを外側から順に積む
  const openFences: { marker: string; isCode: boolean }[] = []
  const rendered: string[] = []

  for (const line of markdown.replace(commentPattern, '').split('\n')) {
    const innermost = openFences.at(-1)
    const [, marker, name = ''] = fencePattern.exec(line) ?? []
    // ふつうの行 コードの中でなければ残す
    if (!marker) {
      if (!innermost?.isCode) rendered.push(line.replace(inlineCodePattern, ''))
    } else if (innermost && !name && marker.startsWith(innermost.marker)) {
      // 一番内側のブロックを閉じる行
      openFences.pop()
    } else if (!innermost?.isCode) {
      // 新しいブロックを開く行 コードの中なら見本として書かれたもの
      openFences.push({ marker, isCode: !containerNames.has(name) })
    }
  }
  return rendered.join('\n')
}
