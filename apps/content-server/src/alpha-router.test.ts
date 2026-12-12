import { DetailedError } from 'hono/client'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { alphaApp } from './alpha-router'

const assets = vi.hoisted(() => ({ fetchPhotoLocations: vi.fn<() => Promise<unknown>>() }))
vi.mock('./asset-client', () => ({ createAssetsClient: () => assets }))

describe('/photo-locations/:slug', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it.each([
    {
      cause: 'データがない',
      error: new DetailedError('Not Found', { statusCode: 404 }),
      status: 404,
    },
    {
      cause: '取得元が壊れた',
      error: new DetailedError('Error', { statusCode: 500 }),
      status: 500,
    },
    { cause: 'つながらない', error: new TypeError('fetch failed'), status: 500 },
  ])('$cause ときは $status を返す', async ({ error, status }) => {
    assets.fetchPhotoLocations.mockRejectedValue(error)
    const response = await alphaApp.request('/photo-locations/walk')
    expect(response.status).toBe(status)
  })
})
