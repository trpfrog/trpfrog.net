import { describe, expect, it } from 'vite-plus/test'

import { BLOG_PAGE_NUMBER__1, BlogSinglePageNumberSchema } from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { photoLocation } from '../photoLocation.fixture'
import { distanceMeters, latLngAt } from '../route'
import { locate } from './locate'
import { matchPhotosToLocations } from './matchPhotosToLocations'

const page2 = validate(BlogSinglePageNumberSchema, 2)
// 緯度 0.001 度はおよそ 111m
const point = (id: string, lat: number, direction?: number, page = 1) =>
  photoLocation({ id, page, lat, lng: 139, direction })
const locations = [point('a', 35, 10), point('b', 35.001, 20), point('c', 35.5, 30)]
const photos = [
  { key: 'a', top: 1000, bottom: 1500 },
  { key: 'b', top: 3000, bottom: 3500 },
  { key: 'c', top: 5000, bottom: 5500 },
]
const matchedPhotos = matchPhotosToLocations(locations, BLOG_PAGE_NUMBER__1, photos)
const viewportAt = (top: number) => ({
  top,
  bottom: top + 800,
})

describe('locate', () => {
  it('画像の中心が画面中央に来たらその画像の位置と方角を返す', () => {
    expect(locate(locations, matchedPhotos, viewportAt(850))).toEqual({
      direction: 10,
      isInterpolated: false,
      fractionalPhotoIndex: 0,
    })
  })

  it('それぞれの写真が1枚で完全に見える区間の間を補完する', () => {
    expect(locate(locations, matchedPhotos, viewportAt(1000))).toMatchObject({
      fractionalPhotoIndex: 0,
      isInterpolated: false,
    })
    expect(
      locate(locations, matchedPhotos, viewportAt(1010))?.fractionalPhotoIndex,
    ).toBeGreaterThan(0)
    expect(locate(locations, matchedPhotos, viewportAt(2690))?.fractionalPhotoIndex).toBeLessThan(1)
    expect(locate(locations, matchedPhotos, viewportAt(2700))).toMatchObject({
      fractionalPhotoIndex: 1,
      isInterpolated: false,
    })

    const current = locate(locations, matchedPhotos, viewportAt(1850))
    expect(current?.isInterpolated).toBe(true)
    expect(current?.fractionalPhotoIndex).toBe(0.5)
    expect(current?.direction).toBeCloseTo(15)
  })

  it('前後どちらかの写真に向きがなければ補完した区間でも向きを出さない', () => {
    const withoutDirection = [point('a', 35, 10), point('b', 35.001), point('c', 35.5, 30)]
    const current = locate(withoutDirection, matchedPhotos, viewportAt(1850))
    expect(current?.isInterpolated).toBe(true)
    expect(current?.direction).toBeUndefined()
  })

  it('向きは近い方へ回りながら補完する', () => {
    const acrossNorth = [point('a', 35, 350), point('b', 35.001, 30), point('c', 35.5, 30)]
    expect(locate(acrossNorth, matchedPhotos, viewportAt(1850))?.direction).toBeCloseTo(10)
  })

  it('前の画像がまだ画面内にある間も現在地が動く', () => {
    const nearbyPhotos = matchPhotosToLocations(locations, BLOG_PAGE_NUMBER__1, [
      photos[0],
      { key: 'b', top: 1600, bottom: 2100 },
    ])

    expect(locate(locations, nearbyPhotos, viewportAt(1000))?.fractionalPhotoIndex).toBeCloseTo(
      0.25,
    )
    expect(locate(locations, nearbyPhotos, viewportAt(1150))).toMatchObject({
      isInterpolated: true,
      fractionalPhotoIndex: 0.5,
    })
  })

  it('位置情報のない横並びの写真も画面内の枚数に数える', () => {
    const nearbyPhotos = matchPhotosToLocations(locations, BLOG_PAGE_NUMBER__1, [
      photos[0],
      { key: '', top: 1000, bottom: 1400 },
      photos[1],
    ])

    const current = locate(locations, nearbyPhotos, viewportAt(1000))
    expect(current?.isInterpolated).toBe(true)
    expect(current?.fractionalPhotoIndex).toBeGreaterThan(0)
  })

  it('遠い区間ほどスクロールに対する出だしと止まり際の動きが小さい', () => {
    const pair = matchedPhotos.slice(0, 2)
    const near = [point('a', 35), point('b', 35.00001)]
    const far = [point('a', 35), point('b', 35.02)]

    const nearStart = locate(near, pair, viewportAt(1425))?.fractionalPhotoIndex
    const farStart = locate(far, pair, viewportAt(1425))?.fractionalPhotoIndex
    const farEnd = locate(far, pair, viewportAt(2275))?.fractionalPhotoIndex
    expect(nearStart).toBeCloseTo(0.25)
    expect(farStart).toBeGreaterThan(0)
    expect(farStart).toBeLessThan(0.25)
    expect(farEnd).toBeGreaterThan(0.75)
    expect(farEnd).toBeLessThan(1)
  })

  it.each([0.01, 0.02])('距離が違っても写真の近くでは同じペースで進む (%s°)', offset => {
    const start = point('a', 35)
    const end = point('b', 35 + offset)
    const pair = matchedPhotos.slice(0, 2)

    const positionWhen = (top: number) =>
      latLngAt(
        [start, end],
        locate([start, end], pair, viewportAt(top))?.fractionalPhotoIndex ?? NaN,
      )
    const departure = positionWhen(1005)
    const arrival = positionWhen(2695)

    // 画面高 800px のうち 5px のスクロールは基準の 200m の 1/160 に相当する
    expect(distanceMeters(start, departure ?? start)).toBeCloseTo(1.25, 1)
    expect(distanceMeters(end, arrival ?? end)).toBeCloseTo(1.25, 1)
  })

  it('前後が離れすぎていれば補完せず手前の画像に留まる', () => {
    expect(locate(locations, matchedPhotos, viewportAt(4000))).toMatchObject({
      isInterpolated: false,
      fractionalPhotoIndex: 1,
    })
  })

  it('本文に見つからない写真が間にあるときは ルートの線に沿って進む', () => {
    const detour = [
      { ...point('a', 35), lng: 139 },
      { ...point('b', 35.01), lng: 139 },
      { ...point('c', 35), lng: 139.01 },
    ]
    const withoutB = matchPhotosToLocations(detour, BLOG_PAGE_NUMBER__1, [photos[0], photos[2]])
    const midway = locate(detour, withoutB, viewportAt(2850))
    expect(midway).toMatchObject({ fractionalPhotoIndex: 1, isInterpolated: true })

    const distant = [detour[0], { ...detour[1], lat: 36 }, detour[2]]
    expect(locate(distant, withoutB, viewportAt(2850))).toMatchObject({
      fractionalPhotoIndex: 0,
      isInterpolated: false,
    })
  })

  it('最初の画像より前では最初の画像の位置を返す', () => {
    expect(locate(locations, matchedPhotos, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 0,
    })
  })

  it('前ページに写真があっても、このページの最初の地点を表示する', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage2 = matchPhotosToLocations(paged, page2, [photos[1]])
    expect(locate(paged, onPage2, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 1,
      isInterpolated: false,
    })
    expect(locate(paged, onPage2, viewportAt(2450))?.fractionalPhotoIndex).toBe(1)
  })

  it('最後の写真が画面外に出ても次ページの地点へ移動しない', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage1 = matchPhotosToLocations(paged, BLOG_PAGE_NUMBER__1, [photos[0]])
    expect(locate(paged, onPage1, viewportAt(1000))).toMatchObject({
      fractionalPhotoIndex: 0,
      isInterpolated: false,
    })
    expect(locate(paged, onPage1, viewportAt(3600))?.fractionalPhotoIndex).toBe(0)
    expect(locate(paged, onPage1, viewportAt(6200))).toMatchObject({
      fractionalPhotoIndex: 0,
      isInterpolated: false,
    })
  })

  it('ページ端ですでに写真が完全に見えるなら、そのページの地点に留まる', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage1 = matchPhotosToLocations(paged, BLOG_PAGE_NUMBER__1, [
      { key: 'a', top: 6300, bottom: 6800 },
    ])
    const onPage2 = matchPhotosToLocations(paged, page2, [{ key: 'b', top: 100, bottom: 600 }])

    expect(locate(paged, onPage1, viewportAt(6200))).toMatchObject({
      fractionalPhotoIndex: 0,
      isInterpolated: false,
    })
    expect(locate(paged, onPage2, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 1,
      isInterpolated: false,
    })
  })

  it('画像がなければ現在地はない', () => {
    expect(locate(locations, [], viewportAt(0))).toBeUndefined()
  })
})
