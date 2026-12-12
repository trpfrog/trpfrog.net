const MEDIA_ORIGIN = 'https://media.trpfrog.net'
const mediaOriginPattern = /^https?:\/\/media\.trpfrog\.net(?=\/|$)/
// data: や //example.com/a.png のようにスキームかホストを持つ
const absoluteUrlPattern = /^([a-z][a-z\d+.-]*:|\/\/)/i

/** URL や先頭のスラッシュ付きのパスを R2 のキーにする */
export function toMediaKey(src: string) {
  const [path = ''] = src.replace(mediaOriginPattern, '').split('?')
  return path.replace(/^\/+/, '')
}

/** R2 のキーか media.trpfrog.net の URL なら true */
export function isMediaSrc(src: string) {
  return mediaOriginPattern.test(src) || !absoluteUrlPattern.test(src)
}

export function mediaUrl(src: string) {
  return `${MEDIA_ORIGIN}/${toMediaKey(src)}`
}

interface MediaImageOptions {
  width: number
  height?: number
  quality?: number
  fit?: 'scale-down' | 'cover'
  /** auto はブラウザの Accept で AVIF や WebP を選ぶ */
  format?: 'auto' | 'jpeg'
}

/** Cloudflare Image Transformations で縮小と形式の最適化をした URL */
export function mediaImageUrl(src: string, options: MediaImageOptions) {
  const params = [
    `width=${options.width}`,
    options.height && `height=${options.height}`,
    `quality=${options.quality ?? 75}`,
    `fit=${options.fit ?? 'scale-down'}`,
    `format=${options.format ?? 'auto'}`,
  ].filter(Boolean)
  return `${MEDIA_ORIGIN}/cdn-cgi/image/${params.join(',')}/${toMediaKey(src)}`
}

/** 本文の画像の変換条件 地図のプレビューなども同じ URL を使って変換を増やさない */
export const ARTICLE_IMAGE_QUALITY = 50
export const DEFAULT_ARTICLE_IMAGE_SIZE = { width: 1000, height: 750 }

const ARTICLE_IMAGE_MIN_WIDTH = 1000
const ARTICLE_IMAGE_MAX_HEIGHT = 700

/** 小さい画像は広げ 縦に長い画像は縮めて 本文に表示する大きさにする */
export function fitArticleImageSize(width: number, height: number) {
  if (width < ARTICLE_IMAGE_MIN_WIDTH) {
    height = Math.round(ARTICLE_IMAGE_MIN_WIDTH * (height / width))
    width = ARTICLE_IMAGE_MIN_WIDTH
  }
  if (height > ARTICLE_IMAGE_MAX_HEIGHT) {
    width = Math.round(ARTICLE_IMAGE_MAX_HEIGHT * (width / height))
    height = ARTICLE_IMAGE_MAX_HEIGHT
  }
  return { width, height }
}

/** 本文に表示されるのと同じ変換の URL */
export function articleImageUrl({
  key,
  width = DEFAULT_ARTICLE_IMAGE_SIZE.width,
  height = DEFAULT_ARTICLE_IMAGE_SIZE.height,
}: {
  key: string
  width?: number
  height?: number
}) {
  return mediaImageUrl(key, {
    width: fitArticleImageSize(width, height).width,
    quality: ARTICLE_IMAGE_QUALITY,
  })
}
