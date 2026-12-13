import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { exiftool, type WriteTags } from 'exiftool-vendored'
import sharp from 'sharp'
import { describe, expect, it } from 'vite-plus/test'

import { readShootingLocation } from './shooting-location'
import { withTempDir } from './temp-dir'

function createJpeg() {
  return sharp({
    create: { width: 10, height: 10, channels: 3, background: { r: 80, g: 160, b: 80 } },
  })
    .jpeg()
    .toBuffer()
}

async function withTags(image: Uint8Array, tags: WriteTags) {
  return withTempDir(async dir => {
    const file = path.join(dir, 'image')
    await writeFile(file, image)
    await exiftool.write(file, tags, { writeArgs: ['-overwrite_original'] })
    return readFile(file)
  })
}

const tokyoTower = {
  GPSLatitude: 35.658589,
  GPSLongitude: 139.745439,
}

describe('readShootingLocation', () => {
  it('撮影地点と真北からの方角を読む', async () => {
    const image = await withTags(await createJpeg(), {
      ...tokyoTower,
      GPSImgDirection: 182.4,
      GPSImgDirectionRef: 'True North',
    })
    expect(await readShootingLocation(image)).toEqual({
      lat: expect.closeTo(35.658589, 6),
      lng: expect.closeTo(139.745439, 6),
      direction: 182,
    })
  })

  it('南緯と西経は負の値にする', async () => {
    const image = await withTags(await createJpeg(), {
      GPSLatitude: -33.856789,
      GPSLongitude: -70.123456,
    })
    expect(await readShootingLocation(image)).toEqual({
      lat: expect.closeTo(-33.856789, 6),
      lng: expect.closeTo(-70.123456, 6),
    })
  })

  it('磁北からの方角は使わない', async () => {
    const image = await withTags(await createJpeg(), {
      ...tokyoTower,
      GPSImgDirection: 182.4,
      GPSImgDirectionRef: 'Magnetic North',
    })
    expect(await readShootingLocation(image)).not.toHaveProperty('direction')
  })

  it('HEIC からも読む', async () => {
    const heic = await readFile(new URL('./fixtures/64x48.heic', import.meta.url))
    expect(await readShootingLocation(await withTags(heic, tokyoTower))).toEqual({
      lat: expect.closeTo(35.658589, 6),
      lng: expect.closeTo(139.745439, 6),
    })
  })

  it('位置情報のない写真には撮影地点がない', async () => {
    expect(await readShootingLocation(await createJpeg())).toBeUndefined()
  })

  it('SVG には撮影地点がない', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')
    expect(await readShootingLocation(svg)).toBeUndefined()
  })
})
