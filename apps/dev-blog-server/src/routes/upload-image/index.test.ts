import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { exiftool } from 'exiftool-vendored'
import sharp from 'sharp'
import * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { parseArticleImageSrc } from '@trpfrog.net/posts'
import { validateUnknown } from '@trpfrog.net/utils'

import { readShootingLocation } from '../../lib/shooting-location'
import { withTempDir } from '../../lib/temp-dir'
import { route } from './index'
import { uploadToR2 } from './upload-to-r2'

vi.mock('./upload-to-r2', () => ({
  uploadToR2: vi.fn<(key: string, body: Uint8Array, contentType: string) => Promise<void>>(),
}))

const createJpeg = () =>
  sharp({ create: { width: 10, height: 10, channels: 3, background: 'green' } })
    .jpeg()
    .toBuffer()

async function createJpegWithLocation() {
  const jpeg = await createJpeg()
  return withTempDir(async dir => {
    const file = path.join(dir, 'image.jpg')
    await writeFile(file, jpeg)
    await exiftool.write(file, { GPSLatitude: 35.658589, GPSLongitude: 139.745439 })
    return readFile(file)
  })
}

async function upload(image: Buffer, includeLocation?: 'true' | 'false') {
  const form = new FormData()
  form.set('image', new File([new Uint8Array(image)], 'image.jpg'))
  if (includeLocation) form.set('includeLocation', includeLocation)
  const response = await route.request('/', { method: 'POST', body: form })
  expect(response.status).toBe(200)
  const { path: src } = validateUnknown(v.object({ path: v.string() }), await response.json())
  return parseArticleImageSrc(src)
}

describe('upload-image', () => {
  beforeEach(() => {
    vi.mocked(uploadToR2).mockClear()
  })

  it('指定すると撮影地点を URL に書く', async () => {
    const { location } = await upload(await createJpegWithLocation(), 'true')
    expect(location).toEqual({ lat: 35.65858, lng: 139.74543 })
  })

  it.each(['false', undefined] as const)(
    'includeLocation が %s なら撮影地点を URL に書かない',
    async includeLocation => {
      const { location } = await upload(await createJpegWithLocation(), includeLocation)
      expect(location).toBeUndefined()
    },
  )

  it('位置情報のない写真は指定しても撮影地点を書かない', async () => {
    const { location } = await upload(await createJpeg(), 'true')
    expect(location).toBeUndefined()
  })

  it('指定しても公開する画像には位置情報を残さない', async () => {
    await upload(await createJpegWithLocation(), 'true')
    const published = vi.mocked(uploadToR2).mock.calls[0]?.[1]
    if (!published) throw new Error('画像がアップロードされていない')
    expect(await readShootingLocation(published)).toBeUndefined()
  })
})
