const MEDIA_ORIGIN = 'https://media.trpfrog.net'

/** URL や先頭のスラッシュ付きのパスを R2 のキーにする */
export function toMediaKey(src: string) {
  const [path = ''] = src.replace(MEDIA_ORIGIN, '').split('?')
  return path.replace(/^\/+/, '')
}

// 移行前の記事が返す Cloudinary の URL などは変換できないのでそのまま使う
function isExternalUrl(src: string) {
  return /^https?:\/\//.test(src) && !src.startsWith(`${MEDIA_ORIGIN}/`)
}

export function mediaUrl(src: string) {
  if (isExternalUrl(src)) return src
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
  if (isExternalUrl(src)) return src
  const params = [
    `width=${options.width}`,
    options.height && `height=${options.height}`,
    `quality=${options.quality ?? 75}`,
    `fit=${options.fit ?? 'scale-down'}`,
    `format=${options.format ?? 'auto'}`,
  ].filter(Boolean)
  return `${MEDIA_ORIGIN}/cdn-cgi/image/${params.join(',')}/${toMediaKey(src)}`
}
