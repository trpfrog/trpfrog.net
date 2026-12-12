import { describe, expect, it } from 'vite-plus/test'

import { cumulativeDistances, distanceAt, positionAt, splitRoute } from './route'

// 緯度 0.001 度はおよそ 111m
const point = (key: string, lat: number, direction?: number) => ({
  id: key,
  key,
  page: 1,
  lat,
  lng: 139,
  direction,
})
const locations = [point('a', 35, 10), point('b', 35.001, 20), point('c', 35.5, 30)]

describe('splitRoute', () => {
  it('離れすぎた地点の間で線を分ける', () => {
    expect(splitRoute(locations).map(segment => segment.length)).toEqual([2, 1])
  })
})

describe('cumulativeDistances', () => {
  it('補完しない区間の距離は足さない', () => {
    const [a, b, c] = cumulativeDistances(locations)
    expect(a).toBe(0)
    expect(b).toBeCloseTo(111, 0)
    expect(c).toBe(b)
  })
})

describe('distanceAt', () => {
  it('地点の間を按分する', () => {
    expect(distanceAt([0, 100, 300], 1.5)).toBe(200)
  })

  it('最後の地点より先は最後の距離のまま', () => {
    expect(distanceAt([0, 100], 1)).toBe(100)
  })
})

describe('positionAt', () => {
  const route = [
    { lat: 35, lng: 139 },
    { lat: 36, lng: 140 },
  ]

  it('地点の間を直線で補間する', () => {
    expect(positionAt(route, 0.5)).toEqual({ lat: 35.5, lng: 139.5 })
  })

  it('範囲の外は端の地点に留める', () => {
    expect(positionAt(route, 5)).toEqual(route[1])
    expect(positionAt(route, -1)).toEqual(route[0])
  })
})
