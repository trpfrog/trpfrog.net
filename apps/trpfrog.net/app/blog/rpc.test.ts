import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { fetchPhotoLocations } from './rpc'

// テスト環境には content-server の接続先がない 通信はテストごとに差し替える
vi.hoisted(() => vi.stubEnv('NODE_ENV', 'production'))
vi.mock('next/cache', () => ({ cacheLife: () => {} }))

const location = { id: 'a.jpg', key: 'blog/a.jpg', page: 1, lat: 35, lng: 139 }

describe('fetchPhotoLocations', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('記事の撮影地点を返す', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({ slug: 'walk', title: '散歩', locations: [location] }),
    )
    await expect(fetchPhotoLocations('walk')).resolves.toEqual([location])
    expect(console.error).not.toHaveBeenCalled()
  })

  it.each([404, 500])('API が %i を返しても記事を表示できるように空にする', async status => {
    vi.stubGlobal('fetch', async () => Response.json({ error: 'error' }, { status }))
    await expect(fetchPhotoLocations('walk')).resolves.toEqual([])
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('API につながらなくても空にする', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(fetchPhotoLocations('walk')).resolves.toEqual([])
  })
})
