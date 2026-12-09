/** 記事の画像構文に書く src で 大きさと ThumbHash をクエリに持つ */
export interface ArticleImageSrc {
  key: string
  width?: number
  height?: number
  thumbHash?: string
}

export function formatArticleImageSrc({ key, width, height, thumbHash }: ArticleImageSrc) {
  const params = new URLSearchParams()
  if (width) params.set('w', String(width))
  if (height) params.set('h', String(height))
  if (thumbHash) params.set('th', thumbHash)
  const query = params.toString()
  return `/${key}${query ? `?${query}` : ''}`
}

export function parseArticleImageSrc(src: string): ArticleImageSrc {
  const [path = '', query] = src.split('?')
  const params = new URLSearchParams(query)
  const toNumber = (value: string | null) => parseInt(value ?? '', 10) || undefined
  return {
    key: path.replace(/^\/+/, ''),
    width: toNumber(params.get('w')),
    height: toNumber(params.get('h')),
    thumbHash: params.get('th') ?? undefined,
  }
}
