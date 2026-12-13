import { describe, expect, it } from 'vite-plus/test'

import { BLOG_PAGE_NUMBER__1, BlogSinglePageNumberSchema } from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { photoLocation } from '../photoLocation.fixture'
import { distanceMeters } from '../route/geo'
import { createRoute } from '../route/route'
import { matchPhotosToLocations } from './matchPhotosToLocations'
import type { MeasuredPhoto } from './measurePhotos'
import { toLocatedRows } from './photoRows'
import { readingPositionAt } from './readingPosition'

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
const route = createRoute(locations)
const toRows = (
  locations: Parameters<typeof matchPhotosToLocations>[0],
  page: Parameters<typeof matchPhotosToLocations>[1],
  photos: readonly MeasuredPhoto[],
) => toLocatedRows(matchPhotosToLocations(locations, page, photos))
const rows = toRows(locations, BLOG_PAGE_NUMBER__1, photos)
const viewportAt = (top: number) => ({
  top,
  bottom: top + 800,
})

describe('readingPositionAt', () => {
  it('画像の中心が画面中央に来たらその画像の位置と方角を返す', () => {
    expect(readingPositionAt(route, rows, viewportAt(850))).toEqual({
      direction: 10,
      source: 'photo',
      fractionalPhotoIndex: 0,
    })
  })

  it('横に並んだ写真は 選ばれた方の撮影地点を返す', () => {
    const sideBySide = toRows(locations, BLOG_PAGE_NUMBER__1, [
      { key: 'a', top: 1000, bottom: 1500 },
      { key: 'b', top: 1000, bottom: 1500 },
    ])
    const at = (top: number, selected?: number) =>
      readingPositionAt(route, sideBySide, viewportAt(top), {
        preferredPhotoId: selected === undefined ? undefined : locations[selected].id,
      })
    expect(at(850)?.fractionalPhotoIndex).toBe(0)
    expect(at(850, 0)).toMatchObject({ fractionalPhotoIndex: 0, direction: 10 })
    expect(at(850, 1)).toMatchObject({ fractionalPhotoIndex: 1, direction: 20 })
    expect(at(750, 1)?.fractionalPhotoIndex).toBe(1)
    expect(at(950, 0)?.fractionalPhotoIndex).toBe(0)
  })

  it('高さが違う横並びの写真は どれを中央に寄せても選択を保つ', () => {
    const rows = toRows(locations, BLOG_PAGE_NUMBER__1, [
      { key: 'a', top: 1000, bottom: 2000 },
      { key: 'b', top: 1000, bottom: 1400 },
    ])
    const at = (top: number) =>
      readingPositionAt(route, rows, viewportAt(top), { preferredPhotoId: locations[1].id })
    expect(at(800)?.direction).toBe(20)
    expect(at(950)?.direction).toBe(20)
    expect(at(1100)?.direction).toBe(20)
  })

  it('上下の端が少し重なるだけの写真は別の行として扱う', () => {
    const rows = toRows(locations, BLOG_PAGE_NUMBER__1, [
      photos[0],
      { key: 'b', top: 1499, bottom: 1999 },
    ])
    expect(readingPositionAt(route, rows, viewportAt(1100))?.source).toBe('between-photos')
  })

  it('選ばれた写真から離れたら スクロール位置だけで決める', () => {
    const preferredPhotoId = locations[1].id
    expect(readingPositionAt(route, rows, viewportAt(850), { preferredPhotoId })).toEqual(
      readingPositionAt(route, rows, viewportAt(850)),
    )
  })

  it('それぞれの写真が1枚で完全に見える区間の間を補完する', () => {
    expect(readingPositionAt(route, rows, viewportAt(1000))).toMatchObject({
      fractionalPhotoIndex: 0,
      source: 'photo',
    })
    expect(readingPositionAt(route, rows, viewportAt(1010))?.fractionalPhotoIndex).toBeGreaterThan(
      0,
    )
    expect(readingPositionAt(route, rows, viewportAt(2690))?.fractionalPhotoIndex).toBeLessThan(1)
    expect(readingPositionAt(route, rows, viewportAt(2700))).toMatchObject({
      fractionalPhotoIndex: 1,
      source: 'photo',
    })

    const current = readingPositionAt(route, rows, viewportAt(1850))
    expect(current?.source).toBe('between-photos')
    expect(current?.fractionalPhotoIndex).toBe(0.5)
    expect(current?.direction).toBeCloseTo(15)
  })

  it('前後どちらかの写真に向きがなければ補完した区間でも向きを出さない', () => {
    const withoutDirection = [point('a', 35, 10), point('b', 35.001), point('c', 35.5, 30)]
    const current = readingPositionAt(createRoute(withoutDirection), rows, viewportAt(1850))
    expect(current?.source).toBe('between-photos')
    expect(current?.direction).toBeUndefined()
  })

  it('向きは近い方へ回りながら補完する', () => {
    const acrossNorth = [point('a', 35, 350), point('b', 35.001, 30), point('c', 35.5, 30)]
    expect(
      readingPositionAt(createRoute(acrossNorth), rows, viewportAt(1850))?.direction,
    ).toBeCloseTo(10)
  })

  it('前の画像がまだ画面内にある間も現在地が動く', () => {
    const nearbyRows = toRows(locations, BLOG_PAGE_NUMBER__1, [
      photos[0],
      { key: 'b', top: 1600, bottom: 2100 },
    ])

    expect(
      readingPositionAt(route, nearbyRows, viewportAt(1000))?.fractionalPhotoIndex,
    ).toBeCloseTo(0.25)
    expect(readingPositionAt(route, nearbyRows, viewportAt(1150))).toMatchObject({
      source: 'between-photos',
      fractionalPhotoIndex: 0.5,
    })
  })

  it.each([
    { order: '前', keys: ['', 'a', 'b'] },
    { order: '間', keys: ['a', '', 'b'] },
    { order: '後', keys: ['a', 'b', ''] },
  ])('撮影地点のない写真が並んでいても 選択を保つ ($order)', ({ keys }) => {
    const sideBySide = toRows(
      locations,
      BLOG_PAGE_NUMBER__1,
      keys.map(key => ({ key, top: 1000, bottom: 1500 })),
    )
    const at = (top: number) =>
      readingPositionAt(route, sideBySide, viewportAt(top), { preferredPhotoId: locations[1].id })
    expect(at(750)?.fractionalPhotoIndex).toBe(1)
    expect(at(850)?.fractionalPhotoIndex).toBe(1)
    expect(at(950)?.fractionalPhotoIndex).toBe(1)
  })

  it('撮影地点のない別の行が画面に入ったら移動を始める', () => {
    const rows = toRows(locations, BLOG_PAGE_NUMBER__1, [
      photos[0],
      { key: '', top: 1600, bottom: 1800 },
      photos[1],
    ])
    expect(readingPositionAt(route, rows, viewportAt(1000))?.source).toBe('between-photos')
  })

  it('横並びの写真には最初の写真から着き 最後の写真から出発する', () => {
    const points = ['a', 'b', 'c', 'd', 'e'].map((id, i) => point(id, 35 + i * 0.001))
    const rows = toRows(points, BLOG_PAGE_NUMBER__1, [
      photos[0],
      ...['b', 'c', 'd'].map(key => ({ ...photos[1], key })),
      { ...photos[2], key: 'e' },
    ])
    const walk = createRoute(points)
    const at = (top: number) =>
      readingPositionAt(walk, rows, viewportAt(top), { preferredPhotoId: points[2].id })
        ?.fractionalPhotoIndex
    expect(at(1850)).toBe(0.5)
    expect(at(2700)).toBe(2)
    expect(at(3000)).toBe(2)
    expect(at(3850)).toBe(3.5)
  })

  it('横並びの行しかないページでは 行の前で最初の写真 行の後で最後の写真を返す', () => {
    const sideBySide = toRows(locations, BLOG_PAGE_NUMBER__1, [
      { key: 'a', top: 1000, bottom: 1500 },
      { key: 'b', top: 1000, bottom: 1500 },
    ])
    expect(readingPositionAt(route, sideBySide, viewportAt(0))?.fractionalPhotoIndex).toBe(0)
    expect(readingPositionAt(route, sideBySide, viewportAt(3000))?.fractionalPhotoIndex).toBe(1)
  })

  it('遠い区間ほどスクロールに対する出だしと止まり際の動きが小さい', () => {
    const pair = rows.slice(0, 2)
    const near = [point('a', 35), point('b', 35.00001)]
    const far = [point('a', 35), point('b', 35.02)]

    const nearStart = readingPositionAt(
      createRoute(near),
      pair,
      viewportAt(1425),
    )?.fractionalPhotoIndex
    const farStart = readingPositionAt(
      createRoute(far),
      pair,
      viewportAt(1425),
    )?.fractionalPhotoIndex
    const farEnd = readingPositionAt(createRoute(far), pair, viewportAt(2275))?.fractionalPhotoIndex
    expect(nearStart).toBeCloseTo(0.25)
    expect(farStart).toBeGreaterThan(0)
    expect(farStart).toBeLessThan(0.25)
    expect(farEnd).toBeGreaterThan(0.75)
    expect(farEnd).toBeLessThan(1)
  })

  it.each([0.01, 0.02])('距離が違っても写真の近くでは同じペースで進む (%s°)', offset => {
    const start = point('a', 35)
    const end = point('b', 35 + offset)
    const pair = rows.slice(0, 2)

    const walk = createRoute([start, end])
    const positionWhen = (top: number) => {
      const position = readingPositionAt(walk, pair, viewportAt(top))
      return position && walk.resolve(position)?.location
    }
    const departure = positionWhen(1005)
    const arrival = positionWhen(2695)

    // 画面高 800px のうち 5px のスクロールは基準の 200m の 1/160 に相当する
    expect(distanceMeters(start, departure ?? start)).toBeCloseTo(1.25, 1)
    expect(distanceMeters(end, arrival ?? end)).toBeCloseTo(1.25, 1)
  })

  it('前後が離れすぎていれば補完せず手前の画像に留まる', () => {
    expect(readingPositionAt(route, rows, viewportAt(4000))).toMatchObject({
      source: 'photo',
      fractionalPhotoIndex: 1,
    })
  })

  it('本文に見つからない写真が間にあるときは ルートの線に沿って進む', () => {
    const detour = [
      { ...point('a', 35), lng: 139 },
      { ...point('b', 35.01), lng: 139 },
      { ...point('c', 35), lng: 139.01 },
    ]
    const withoutB = toRows(detour, BLOG_PAGE_NUMBER__1, [photos[0], photos[2]])
    const midway = readingPositionAt(createRoute(detour), withoutB, viewportAt(2850))
    expect(midway).toMatchObject({ fractionalPhotoIndex: 1, source: 'between-photos' })

    const distant = [detour[0], { ...detour[1], lat: 36 }, detour[2]]
    expect(readingPositionAt(createRoute(distant), withoutB, viewportAt(2850))).toMatchObject({
      fractionalPhotoIndex: 0,
      source: 'photo',
    })
  })

  it('最初の画像より前では最初の画像の位置を返す', () => {
    expect(readingPositionAt(route, rows, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 0,
    })
  })

  it('前ページに写真があっても、このページの最初の地点を表示する', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage2 = toRows(paged, page2, [photos[1]])
    expect(readingPositionAt(createRoute(paged), onPage2, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 1,
      source: 'photo',
    })
    expect(
      readingPositionAt(createRoute(paged), onPage2, viewportAt(2450))?.fractionalPhotoIndex,
    ).toBe(1)
  })

  it('最後の写真が画面外に出ても次ページの地点へ移動しない', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage1 = toRows(paged, BLOG_PAGE_NUMBER__1, [photos[0]])
    expect(readingPositionAt(createRoute(paged), onPage1, viewportAt(1000))).toMatchObject({
      fractionalPhotoIndex: 0,
      source: 'photo',
    })
    expect(
      readingPositionAt(createRoute(paged), onPage1, viewportAt(3600))?.fractionalPhotoIndex,
    ).toBe(0)
    expect(readingPositionAt(createRoute(paged), onPage1, viewportAt(6200))).toMatchObject({
      fractionalPhotoIndex: 0,
      source: 'photo',
    })
  })

  it('ページ端ですでに写真が完全に見えるなら、そのページの地点に留まる', () => {
    const paged = [locations[0], point('b', 35.001, 20, 2)]
    const onPage1 = toRows(paged, BLOG_PAGE_NUMBER__1, [{ key: 'a', top: 6300, bottom: 6800 }])
    const onPage2 = toRows(paged, page2, [{ key: 'b', top: 100, bottom: 600 }])

    expect(readingPositionAt(createRoute(paged), onPage1, viewportAt(6200))).toMatchObject({
      fractionalPhotoIndex: 0,
      source: 'photo',
    })
    expect(readingPositionAt(createRoute(paged), onPage2, viewportAt(0))).toMatchObject({
      fractionalPhotoIndex: 1,
      source: 'photo',
    })
  })

  it('画像がなければ現在地はない', () => {
    expect(readingPositionAt(route, [], viewportAt(0))).toBeUndefined()
  })
})
