import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { exiftool } from 'exiftool-vendored'
import decodeHeic from 'heic-decode'
import sharp from 'sharp'

const jpegQuality = 90
const metadataNeededForDisplay = ['Orientation', 'ICC_Profile']

/** sharp は出力にメタデータを書かないので撮影場所なども残らない */
async function heicToJpeg(image: Uint8Array) {
  const { width, height, data } = await decodeHeic({ buffer: image })
  return sharp(data, { raw: { width, height, channels: 4 } })
    .jpeg({ quality: jpegQuality })
    .toBuffer()
}

async function stripMetadata(image: Uint8Array) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dev-blog-image-'))
  try {
    const file = path.join(dir, 'image')
    await writeFile(file, image)
    await exiftool.deleteAllTags(file, { retain: metadataNeededForDisplay })
    return await readFile(file)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/**
 * 撮影場所などのメタデータを画素を変えずに消す
 * HEIC はブラウザも OpenAI も読めないので JPEG にする
 */
export async function toPublishableImage(image: Uint8Array): Promise<Uint8Array> {
  const { format, compression } = await sharp(image).metadata()
  if (format === 'heif' && compression === 'hevc') {
    return heicToJpeg(image)
  }
  // exiftool は SVG を書き換えられず SVG は撮影情報も持たない
  if (format === 'svg') {
    return image
  }
  return stripMetadata(image)
}
