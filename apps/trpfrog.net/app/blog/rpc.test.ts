import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { fetchPhotoLocations } from './rpc'

// テスト環境には content-server の接続先がない 通信はテストごとに差し替える
vi.hoisted(() => vi.stubEnv('NODE_ENV', 'production'))
vi.mock('next/cache', () => ({ cacheLife: () => {} }))

const location = { id: 'a.jpg', key: 'blog/a.jpg', page: 1, lat: 35, lng: 139 }
const success = async () => Response.json({ slug: 'walk', title: '散歩', locations: [location] })
const failure = (status: number) => async () => Response.json({ error: 'error' }, { status })
const unreachable = async () => {
  throw new TypeError('fetch failed')
}

describe('fetchPhotoLocations', () => {
  const fetchMock = vi.fn<typeof fetch>()
  const fetchWalk = async () => {
    const result = fetchPhotoLocations('walk')
    await vi.runAllTimersAsync()
    return result
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('記事の撮影地点を返す', async () => {
    fetchMock.mockImplementation(success)
    expect(await fetchWalk()).toEqual([location])
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it.each([
    { cause: 'API が 500 を返した', fail: failure(500) },
    { cause: 'API につながらなかった', fail: unreachable },
  ])('$cause だけなら取得し直す', async ({ fail }) => {
    fetchMock.mockImplementationOnce(fail).mockImplementationOnce(fail).mockImplementation(success)
    expect(await fetchWalk()).toEqual([location])
    expect(console.error).not.toHaveBeenCalled()
  })

  it.each([
    { cause: 'API が 500 を返し続けても', fail: failure(500), calls: 3 },
    { cause: 'API につながらないままでも', fail: unreachable, calls: 3 },
    { cause: '撮影地点がなければ取得し直さず', fail: failure(404), calls: 1 },
  ])('$cause 記事を表示できるように空にする', async ({ fail, calls }) => {
    fetchMock.mockImplementation(fail)
    expect(await fetchWalk()).toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(calls)
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('API が応答しなければ 打ち切って取得し直す', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
    fetchMock.mockImplementationOnce(async (_input, init) => {
      init?.signal?.throwIfAborted()
      return success()
    })
    fetchMock.mockImplementation(success)
    expect(await fetchWalk()).toEqual([location])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(timeout).toHaveBeenCalled()
  })
})
