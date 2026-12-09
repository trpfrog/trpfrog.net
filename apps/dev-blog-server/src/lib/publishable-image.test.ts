import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

import sharp from 'sharp'
import { describe, expect, it } from 'vite-plus/test'

import { toPublishableImage } from './publishable-image'

async function createJpeg() {
  return sharp({
    create: { width: 40, height: 30, channels: 3, background: { r: 80, g: 160, b: 80 } },
  })
    .jpeg()
    .withIccProfile('srgb')
    .withMetadata({ orientation: 6 })
    .withExif({ IFD0: { Make: 'trpfrog camera' }, IFD3: { GPSMapDatum: 'WGS-84' } })
    .toBuffer()
}

async function exifText(image: Uint8Array) {
  return (await sharp(image).metadata()).exif?.toString('latin1') ?? ''
}

async function pixelHash(image: Uint8Array) {
  const pixels = await sharp(image).raw().toBuffer()
  return createHash('sha256').update(pixels).digest('hex')
}

describe('toPublishableImage', () => {
  it('位置情報やカメラの情報を消す', async () => {
    const jpeg = await createJpeg()
    expect(await exifText(jpeg)).toMatch(/trpfrog camera[\s\S]*WGS-84/)
    expect(await exifText(await toPublishableImage(jpeg))).not.toMatch(/trpfrog camera|WGS-84/)
  })

  it('画素と向きと色空間は変えない', async () => {
    const jpeg = await createJpeg()
    const published = await toPublishableImage(jpeg)
    expect(await pixelHash(published)).toBe(await pixelHash(jpeg))
    expect(await sharp(published).metadata()).toMatchObject({ orientation: 6, hasProfile: true })
  })

  it('HEIC を同じサイズの JPEG にする', async () => {
    const heic = await readFile(new URL('./fixtures/64x48.heic', import.meta.url))
    expect(await sharp(await toPublishableImage(heic)).metadata()).toMatchObject({
      format: 'jpeg',
      width: 64,
      height: 48,
    })
  })

  it('HEIC の色空間のプロファイルを引き継ぐ', async () => {
    const heic = await readFile(new URL('./fixtures/64x48-display-p3.heic', import.meta.url))
    const { icc } = await sharp(await toPublishableImage(heic)).metadata()
    // ICC のプロファイル名は UTF-16BE で入っている
    const name = Buffer.from('Display P3', 'utf16le').swap16()
    expect(icc?.includes(name)).toBe(true)
  })

  it('SVG はそのまま返す', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
    )
    expect(await toPublishableImage(svg)).toBe(svg)
  })
})
