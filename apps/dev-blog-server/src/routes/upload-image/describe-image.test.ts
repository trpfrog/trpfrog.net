import sharp from 'sharp'
import { describe, expect, it } from 'vite-plus/test'

import { describeImage, UnsupportedImageFormatError } from './describe-image'

function createImage(width: number, height: number, format: 'png' | 'jpeg' | 'avif') {
  return sharp({
    create: { width, height, channels: 3, background: { r: 80, g: 160, b: 80 } },
  })
    .toFormat(format)
    .toBuffer()
}

describe('describeImage', () => {
  it('内容のハッシュと形式からキーを決めてサイズと ThumbHash を返す', async () => {
    const image = await describeImage(await createImage(40, 30, 'png'))
    expect(image.key).toMatch(/^blog\/[0-9a-f]{16}\.png$/)
    expect(image).toMatchObject({ contentType: 'image/png', width: 40, height: 30 })
    expect(image.thumbHash).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('同じ画像は同じキーになる', async () => {
    const png = await createImage(10, 10, 'png')
    const [a, b] = await Promise.all([describeImage(png), describeImage(Buffer.from(png))])
    expect(a.key).toBe(b.key)
  })

  it('JPEG の拡張子は jpg にする', async () => {
    const image = await describeImage(await createImage(10, 10, 'jpeg'))
    expect(image.key).toMatch(/\.jpg$/)
  })

  it('AVIF は avif として受け付ける', async () => {
    const image = await describeImage(await createImage(10, 10, 'avif'))
    expect(image).toMatchObject({
      key: expect.stringMatching(/\.avif$/),
      contentType: 'image/avif',
    })
  })

  it('EXIF の向きを反映したサイズを返す', async () => {
    const rotated = await sharp(await createImage(40, 30, 'jpeg'))
      .withMetadata({ orientation: 6 })
      .toBuffer()
    expect(await describeImage(rotated)).toMatchObject({ width: 30, height: 40 })
  })

  it('対応していない形式は専用のエラーにする', async () => {
    const tiff = await sharp(await createImage(10, 10, 'png'))
      .tiff()
      .toBuffer()
    await expect(describeImage(tiff)).rejects.toThrow(UnsupportedImageFormatError)
  })
})
