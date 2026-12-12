/** 中身を Markdown として描画するコードブロック 他のブロックに書いた画像は画像として表示されない */
export const markdownContainers = [
  'caution',
  'centering',
  'centering-with-size',
  'conversation',
  'details',
  'horizontal-images',
  'horizontal-scroll',
  'ignore-read-count',
  'infobox',
  'link-embed',
  'markdown-example',
  'show-all',
  'titled-frame',
] as const

export type MarkdownContainer = (typeof markdownContainers)[number]
