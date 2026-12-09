/** 撮影地点 direction は真北から時計回りの度数 */
export interface ArticleImageLocation {
  lat: number
  lng: number
  direction?: number
}

/** 記事の画像構文に書く src で 大きさと ThumbHash と撮影地点をクエリに持つ */
export interface ArticleImageSrc {
  key: string
  width?: number
  height?: number
  thumbHash?: string
  location?: ArticleImageLocation
}

export function formatArticleImageSrc({
  key,
  width,
  height,
  thumbHash,
  location,
}: ArticleImageSrc) {
  const params = new URLSearchParams()
  if (width) params.set('w', String(width))
  if (height) params.set('h', String(height))
  if (thumbHash) params.set('th', thumbHash)
  if (location) {
    params.set('lat', String(location.lat))
    params.set('lng', String(location.lng))
    if (location.direction !== undefined) params.set('dir', String(location.direction))
  }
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
    location: parseLocation(params),
  }
}

function parseLocation(params: URLSearchParams): ArticleImageLocation | undefined {
  const toFloat = (value: string | null) => {
    const n = parseFloat(value ?? '')
    return Number.isFinite(n) ? n : undefined
  }
  const lat = toFloat(params.get('lat'))
  const lng = toFloat(params.get('lng'))
  if (lat === undefined || lng === undefined) return undefined
  const direction = toFloat(params.get('dir'))
  return direction === undefined ? { lat, lng } : { lat, lng, direction }
}
