import { describe, expect, it } from 'vite-plus/test'

import { distanceMeters } from './geo'
import {
  cumulativeDistances,
  distanceAt,
  locate,
  matchAnchors,
  positionAt,
  splitRoute,
} from './locate'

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
const photos = [
  { key: 'a', top: 1000, bottom: 1500 },
  { key: 'b', top: 3000, bottom: 3500 },
  { key: 'c', top: 5000, bottom: 5500 },
]
const anchors = matchAnchors(locations, 1, photos)
const viewportAt = (top: number) => ({
  top,
  bottom: top + 800,
})

describe('locate', () => {
  it('画像の中心が画面中央に来たらその画像の位置と方角を返す', () => {
    expect(locate(locations, anchors, viewportAt(850))).toEqual({
      direction: 10,
      estimated: false,
      progress: 0,
    })
  })

  it('それぞれの写真が1枚で完全に見える区間の間を補完する', () => {
    expect(locate(locations, anchors, viewportAt(1000))).toMatchObject({
      progress: 0,
      estimated: false,
    })
    expect(locate(locations, anchors, viewportAt(1010))?.progress).toBeGreaterThan(0)
    expect(locate(locations, anchors, viewportAt(2690))?.progress).toBeLessThan(1)
    expect(locate(locations, anchors, viewportAt(2700))).toMatchObject({
      progress: 1,
      estimated: false,
    })

    const current = locate(locations, anchors, viewportAt(1850))
    expect(current?.estimated).toBe(true)
    expect(current?.progress).toBe(0.5)
    expect(current?.direction).toBeCloseTo(15)
  })

  it('前後どちらかの写真に向きがなければ補完した区間でも向きを出さない', () => {
    const withoutDirection = [point('a', 35, 10), point('b', 35.001), point('c', 35.5, 30)]
    const current = locate(withoutDirection, anchors, viewportAt(1850))
    expect(current?.estimated).toBe(true)
    expect(current?.direction).toBeUndefined()
  })

  it('向きは近い方へ回りながら補完する', () => {
    const acrossNorth = [point('a', 35, 350), point('b', 35.001, 30), point('c', 35.5, 30)]
    expect(locate(acrossNorth, anchors, viewportAt(1850))?.direction).toBeCloseTo(10)
  })

  it('前の画像がまだ画面内にある間も現在地が動く', () => {
    const nearbyAnchors = matchAnchors(locations, 1, [
      photos[0],
      { key: 'b', top: 1600, bottom: 2100 },
    ])

    expect(locate(locations, nearbyAnchors, viewportAt(1000))?.progress).toBeCloseTo(0.25)
    expect(locate(locations, nearbyAnchors, viewportAt(1150))).toMatchObject({
      estimated: true,
      progress: 0.5,
    })
  })

  it('位置情報のない横並びの写真も画面内の枚数に数える', () => {
    const nearbyAnchors = matchAnchors(locations, 1, [
      photos[0],
      { key: '', top: 1000, bottom: 1400 },
      photos[1],
    ])

    const current = locate(locations, nearbyAnchors, viewportAt(1000))
    expect(current?.estimated).toBe(true)
    expect(current?.progress).toBeGreaterThan(0)
  })

  it('遠い区間ほどスクロールに対する出だしと止まり際の動きが小さい', () => {
    const pair = anchors.slice(0, 2)
    const near = [point('a', 35), point('b', 35.00001)]
    const far = [point('a', 35), point('b', 35.02)]

    const nearStart = locate(near, pair, viewportAt(1425))?.progress
    const farStart = locate(far, pair, viewportAt(1425))?.progress
    const farEnd = locate(far, pair, viewportAt(2275))?.progress
    expect(nearStart).toBeCloseTo(0.25)
    expect(farStart).toBeGreaterThan(0)
    expect(farStart).toBeLessThan(0.25)
    expect(farEnd).toBeGreaterThan(0.75)
    expect(farEnd).toBeLessThan(1)
  })

  it.each([0.01, 0.02])('距離が違っても写真の近くでは同じペースで進む (%s°)', offset => {
    const start = point('a', 35)
    const end = point('b', 35 + offset)
    const pair = anchors.slice(0, 2)

    const positionWhen = (top: number) =>
      positionAt([start, end], locate([start, end], pair, viewportAt(top))?.progress ?? NaN)
    const departure = positionWhen(1005)
    const arrival = positionWhen(2695)

    // 画面高 800px のうち 5px のスクロールは基準の 200m の 1/160 に相当する
    expect(distanceMeters(start, departure ?? start)).toBeCloseTo(1.25, 1)
    expect(distanceMeters(end, arrival ?? end)).toBeCloseTo(1.25, 1)
  })

  it('前後が離れすぎていれば補完せず手前の画像に留まる', () => {
    expect(locate(locations, anchors, viewportAt(4000))).toMatchObject({
      estimated: false,
      progress: 1,
    })
  })

  it('本文に見つからない写真が間にあるときは ルートの線に沿って進む', () => {
    const detour = [
      { ...point('a', 35), lng: 139 },
      { ...point('b', 35.01), lng: 139 },
      { ...point('c', 35), lng: 139.01 },
    ]
    const withoutB = matchAnchors(detour, 1, [photos[0], photos[2]])
    const midway = locate(detour, withoutB, viewportAt(2850))
    expect(midway).toMatchObject({ progress: 1, estimated: true })

    const distant = [detour[0], { ...detour[1], lat: 36 }, detour[2]]
    expect(locate(distant, withoutB, viewportAt(2850))).toMatchObject({
      progress: 0,
      estimated: false,
    })
  })

  it('最初の画像より前では最初の画像の位置を返す', () => {
    expect(locate(locations, anchors, viewportAt(0))).toMatchObject({ progress: 0 })
  })

  it('前ページに写真があっても、このページの最初の地点を表示する', () => {
    const paged = [locations[0], { ...locations[1], page: 2 }]
    const onPage2 = matchAnchors(paged, 2, [photos[1]])
    expect(locate(paged, onPage2, viewportAt(0))).toMatchObject({ progress: 1, estimated: false })
    expect(locate(paged, onPage2, viewportAt(2450))?.progress).toBe(1)
  })

  it('最後の写真が画面外に出ても次ページの地点へ移動しない', () => {
    const paged = [locations[0], { ...locations[1], page: 2 }]
    const onPage1 = matchAnchors(paged, 1, [photos[0]])
    expect(locate(paged, onPage1, viewportAt(1000))).toMatchObject({
      progress: 0,
      estimated: false,
    })
    expect(locate(paged, onPage1, viewportAt(3600))?.progress).toBe(0)
    expect(locate(paged, onPage1, viewportAt(6200))).toMatchObject({
      progress: 0,
      estimated: false,
    })
  })

  it('ページ端ですでに写真が完全に見えるなら、そのページの地点に留まる', () => {
    const paged = [locations[0], { ...locations[1], page: 2 }]
    const onPage1 = matchAnchors(paged, 1, [{ key: 'a', top: 6300, bottom: 6800 }])
    const onPage2 = matchAnchors(paged, 2, [{ key: 'b', top: 100, bottom: 600 }])

    expect(locate(paged, onPage1, viewportAt(6200))).toMatchObject({
      progress: 0,
      estimated: false,
    })
    expect(locate(paged, onPage2, viewportAt(0))).toMatchObject({
      progress: 1,
      estimated: false,
    })
  })

  it('画像がなければ現在地はない', () => {
    expect(locate(locations, [], viewportAt(0))).toBeUndefined()
  })
})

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
