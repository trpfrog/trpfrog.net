import { writeFile } from 'node:fs/promises'
import path from 'node:path'

import { exiftool } from 'exiftool-vendored'

import type { ArticleImageLocation } from '@trpfrog.net/posts'

import { withTempDir } from './temp-dir'

/** 写真の EXIF から撮影地点と向きを読む 位置情報がなければ undefined */
export async function readShootingLocation(
  image: Uint8Array,
): Promise<ArticleImageLocation | undefined> {
  const tags = await withTempDir(async dir => {
    const file = path.join(dir, 'image')
    await writeFile(file, image)
    return exiftool.read(file)
  })
  const { GPSLatitude: lat, GPSLongitude: lng, GPSImgDirection, GPSImgDirectionRef } = tags
  if (typeof lat !== 'number' || typeof lng !== 'number') return undefined
  // 磁北からの角度は真北からずれる
  if (typeof GPSImgDirection !== 'number' || GPSImgDirectionRef === 'Magnetic North') {
    return { lat, lng }
  }
  return { lat, lng, direction: Math.round(GPSImgDirection) % 360 }
}
