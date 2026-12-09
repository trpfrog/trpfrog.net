import { createHash } from 'node:crypto'

import sharp, { type Sharp } from 'sharp'
import { rgbaToThumbHash } from 'thumbhash'

const formats = {
  jpeg: { extension: 'jpg', contentType: 'image/jpeg' },
  png: { extension: 'png', contentType: 'image/png' },
  webp: { extension: 'webp', contentType: 'image/webp' },
  gif: { extension: 'gif', contentType: 'image/gif' },
  avif: { extension: 'avif', contentType: 'image/avif' },
  svg: { extension: 'svg', contentType: 'image/svg+xml' },
} as const

type SupportedFormat = keyof typeof formats

const contentHashLength = 16
// ThumbHash は 100px 以下の入力を前提にしている
const maxThumbHashInputSize = 100

export class UnsupportedImageFormatError extends Error {}

function isSupportedFormat(format: string | undefined): format is SupportedFormat {
  return format !== undefined && format in formats
}

async function computeThumbHash(image: Sharp) {
  const { data, info } = await image
    .rotate()
    .resize(maxThumbHashInputSize, maxThumbHashInputSize, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return Buffer.from(rgbaToThumbHash(info.width, info.height, data)).toString('base64url')
}

/** キーは内容のハッシュなので同じ画像は同じキーになり上書きで中身が変わらない */
export async function describeImage(image: Uint8Array) {
  const pipeline = sharp(image, { animated: false })
  const metadata = await pipeline.metadata()
  if (!isSupportedFormat(metadata.format)) {
    throw new UnsupportedImageFormatError(`${metadata.format ?? '不明な形式'} には対応していません`)
  }

  const hash = createHash('sha256').update(image).digest('hex').slice(0, contentHashLength)
  const { extension, contentType } = formats[metadata.format]
  const { width, height } = metadata.autoOrient

  return {
    key: `blog/${hash}.${extension}`,
    contentType,
    width,
    height,
    thumbHash: await computeThumbHash(pipeline),
  }
}
