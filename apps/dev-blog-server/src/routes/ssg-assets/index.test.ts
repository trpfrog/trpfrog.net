import path from 'node:path'

import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { validateUnknown } from '@trpfrog.net/utils'

import { ssgAssetsRoute } from './index'

const PhotoLocationsSchema = v.object({
  slug: v.string(),
  title: v.string(),
  locations: v.array(v.looseObject({ id: v.string(), lat: v.number(), lng: v.number() })),
})

async function fetchJson(path: string): Promise<unknown> {
  const response = await ssgAssetsRoute.request(path)
  expect(response.status).toBe(200)
  return response.json()
}

// 記事の置き場所はアプリのディレクトリを基準に決まる
beforeEach(() => {
  vi.spyOn(process, 'cwd').mockReturnValue(path.resolve(import.meta.dirname, '../../..'))
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('photo-locations', () => {
  it('撮影地点のある公開記事だけを返す', async () => {
    const posts = validateUnknown(
      v.array(PhotoLocationsSchema),
      await fetchJson('/photo-locations'),
    )
    expect(posts.length).toBeGreaterThan(0)
    expect(posts.filter(post => post.locations.length === 0)).toEqual([])
    expect(posts.filter(post => post.slug.startsWith('_'))).toEqual([])
  })

  it('どの記事でも写真の ID が重複しない', async () => {
    const posts = validateUnknown(
      v.array(PhotoLocationsSchema),
      await fetchJson('/photo-locations'),
    )
    for (const { locations } of posts) {
      expect(new Set(locations.map(({ id }) => id)).size).toBe(locations.length)
    }
  })

  it('記事ごとにも同じ内容を返す', async () => {
    const posts = validateUnknown(
      v.array(PhotoLocationsSchema),
      await fetchJson('/photo-locations'),
    )
    const post = posts[0]
    expect(await fetchJson(`/photo-locations/${post?.slug}`)).toEqual(post)
  })

  it('存在しない記事は 404 にする', async () => {
    const response = await ssgAssetsRoute.request('/photo-locations/no-such-post')
    expect(response.status).toBe(404)
  })
})
