import { describe, expect, it } from 'vite-plus/test'

import { matchAnchors } from './photoAnchors'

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

describe('matchAnchors', () => {
  const figure = (key: string, top: number) => ({ key, top, bottom: top + 10 })

  it('そのページの地点から順に対応づける', () => {
    const paged = [
      { ...point('a', 35), page: 1 },
      { ...point('b', 35), page: 2 },
    ]
    expect(matchAnchors(paged, 2, [figure('b', 100)])).toEqual([
      expect.objectContaining({ index: 1, top: 100, bottom: 110 }),
    ])
    expect(matchAnchors(paged, 1, [figure('a', 0), figure('b', 100)]).map(a => a.index)).toEqual([
      0,
    ])
  })

  it('同じ画像が 2 回出てきたら別の地点に割り当てる', () => {
    const twice = [point('a', 35), point('a', 35.001)]
    expect(matchAnchors(twice, 'all', [figure('a', 0), figure('a', 50)]).map(a => a.index)).toEqual(
      [0, 1],
    )
  })

  it('位置を持たない画像は飛ばす', () => {
    expect(
      matchAnchors(locations, 'all', [figure('x', 0), figure('b', 50)]).map(a => a.index),
    ).toEqual([1])
  })
})
