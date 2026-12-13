// @vitest-environment node
import { describe, expect, it } from 'vite-plus/test'

import { createRoute, isConnected, type RoutePhoto } from './route'

// 緯度 0.001 度はおよそ 111m
const at = (lat: number, rest: Partial<RoutePhoto> = {}): RoutePhoto => ({ lat, lng: 139, ...rest })

/** from から to へ歩く途中の位置 */
function walk(
  photos: RoutePhoto[],
  {
    from,
    to,
    meters,
    progress = 0,
  }: Record<'from' | 'to' | 'meters', number> & { progress?: number },
) {
  const route = createRoute(photos)
  const [start, end] = [route.stopAt(from), route.stopAt(to)]
  if (!start || !end) throw new Error('ルートに含まれない写真です')
  return route.between(start, end, { distanceMeters: meters, progress })
}

describe('createRoute', () => {
  it('何 km 離れていても 指定がなければつなぐ', () => {
    const photos = [at(35), at(35.001), at(36)]
    expect(createRoute(photos).segments).toEqual([photos])
  })

  it('break の写真から新しい区間を始める', () => {
    const photos = [at(35), at(35.001), at(35.1, { route: 'break' }), at(35.101)]
    const route = createRoute(photos)
    expect(route.segments).toEqual([photos.slice(0, 2), photos.slice(2)])
    expect(route.stopAt(2)).toMatchObject({ segment: 1, distanceMeters: 0 })
  })

  it('exclude の写真を飛ばして前後をつなぐ', () => {
    const photos = [at(35), at(40, { route: 'exclude' }), at(35.001)]
    const route = createRoute(photos)
    expect(route.segments).toEqual([[photos[0], photos[2]]])
    expect(route.stopAt(1)).toBeUndefined()
    expect(route.stopAt(2)?.distanceMeters).toBeCloseTo(111.2, 1)
  })

  it.each([
    { order: 'exclude → break', options: ['exclude', 'break'] as const, lines: [[0], [2, 3]] },
    { order: 'break → exclude', options: ['break', 'exclude'] as const, lines: [[0], [1, 3]] },
  ])('続いていても ルートの写真の前だけを切る ($order)', ({ options, lines }) => {
    const photos = [at(35), ...options.map((route, i) => at(36 + i, { route })), at(37.5)]
    expect(createRoute(photos).segments).toEqual(lines.map(line => line.map(i => photos[i])))
  })

  it('行って戻る道のりも ルートの線に沿って測る', () => {
    const route = createRoute([at(35), at(35.001), at(35)])
    expect(route.stopAt(2)?.distanceMeters).toBeCloseTo(222.4, 1)
  })

  describe('between', () => {
    it('途中の写真を距離の比で通り その区間の写真の間で向きを変える', () => {
      const photos = [at(35, { direction: 350 }), at(35.001, { direction: 10 }), at(35.01)]
      expect(walk(photos, { from: 0, to: 2, meters: 111.195 / 4 }).direction).toBeCloseTo(355, 3)
      expect(walk(photos, { from: 0, to: 2, meters: 60 }).nearestPhotoIndex).toBe(1)
      expect(walk(photos, { from: 0, to: 2, meters: 500 }).direction).toBeUndefined()
    })

    it('同じ場所の写真の間では 読み進めた割合で向きを変える', () => {
      const photos = [0, 40, 80].map(direction => at(35, { direction }))
      const halfway = (progress: number) => walk(photos, { from: 0, to: 2, meters: 0, progress })
      expect(halfway(0)).toMatchObject({ nearestPhotoIndex: 0, direction: 0 })
      expect(halfway(0.25)).toMatchObject({ direction: 20 })
      expect(halfway(1)).toMatchObject({ nearestPhotoIndex: 2, direction: 80 })
    })

    it('同じ場所の写真が並んでいても 始点では先頭の写真 終点では末尾の写真になる', () => {
      const photos = [35, 35, 35.001, 35.001].map((lat, i) => at(lat, { direction: i * 10 }))
      const total = createRoute(photos).stopAt(3)?.distanceMeters ?? NaN
      expect(walk(photos, { from: 0, to: 3, meters: 0 }).nearestPhotoIndex).toBe(0)
      expect(walk(photos, { from: 0, to: 3, meters: total }).nearestPhotoIndex).toBe(3)
    })
  })

  describe('resolve', () => {
    const photos = [at(35), at(35.002), at(40, { route: 'exclude', direction: 90 })]
    const route = createRoute(photos)

    it('写真の間は直線で結び 向きは渡されたものを残す', () => {
      const distanceMeters = (route.stopAt(1)?.distanceMeters ?? NaN) / 4
      const position = { type: 'on-route', segment: 0, distanceMeters } as const
      const resolved = route.resolve({ ...position, nearestPhotoIndex: 0, direction: 90 })
      expect(resolved?.location.lat).toBeCloseTo(35.0005, 8)
      expect(resolved?.location).toMatchObject({ lng: 139, direction: 90 })
      expect(resolved?.nearestPhoto).toBe(photos[0])
    })

    it('ルート外の写真はその撮影地点に直す', () => {
      expect(route.resolve(route.atPhoto(2))).toMatchObject({
        location: { lat: 40, lng: 139, direction: 90 },
        nearestPhoto: photos[2],
      })
    })

    it('写真がなければ場所もない', () => {
      const empty = createRoute([])
      expect(empty.resolve(empty.atPhoto(0))).toBeUndefined()
    })
  })

  it('座標が同じでもルートの指定が変わったら別のルートとみなす', () => {
    const route = createRoute([at(35), at(36)])
    expect(route.isSameAs([at(35), at(36)])).toBe(true)
    expect(route.isSameAs([at(35), at(36, { route: 'break' })])).toBe(false)
  })
})

describe('isConnected', () => {
  const route = createRoute([
    at(35),
    at(35.001),
    at(36, { route: 'break' }),
    at(40, { route: 'exclude' }),
  ])
  it.each([
    { from: 0, to: 1, expected: true },
    { from: 2, to: 2, expected: true },
    { from: 1, to: 2, expected: false },
    { from: 1, to: 3, expected: false },
    { from: 3, to: 3, expected: false },
  ])('$from から $to へ途中を見せて動けるかは $expected', ({ from, to, expected }) => {
    expect(isConnected(route.atPhoto(from), route.atPhoto(to))).toBe(expected)
  })
})
