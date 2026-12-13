import { describe, expect, it } from 'vite-plus/test'

import { formatArticleImageSrc, parseArticleImageSrc } from './articleImageSrc.ts'

describe('formatArticleImageSrc', () => {
  it('大きさと ThumbHash をクエリに書く', () => {
    expect(
      formatArticleImageSrc({ key: 'blog/a.jpg', width: 640, height: 480, thumbHash: 'xY_-' }),
    ).toBe('/blog/a.jpg?w=640&h=480&th=xY_-')
  })

  it('撮影地点と方角をクエリに書く', () => {
    expect(
      formatArticleImageSrc({
        key: 'blog/a.jpg',
        width: 640,
        location: { lat: 35.65858, lng: 139.74543, direction: 182.5 },
      }),
    ).toBe('/blog/a.jpg?w=640&lat=35.65858&lng=139.74543&dir=182.5')
  })

  it.each([
    { lat: 35.658589, lng: 139.745439, query: 'lat=35.65858&lng=139.74543' },
    { lat: -33.856789, lng: -70.123456, query: 'lat=-33.85678&lng=-70.12345' },
    { lat: 1.00001, lng: 0.000009, query: 'lat=1.00001&lng=0' },
  ])('緯度 $lat と経度 $lng は小数第 5 位までで切り捨てる', ({ lat, lng, query }) => {
    expect(formatArticleImageSrc({ key: 'a.jpg', location: { lat, lng } })).toBe(`/a.jpg?${query}`)
  })

  it('書いた座標を読んで書き直しても変わらない', () => {
    const coordinates = Array.from({ length: 2000 }, (_, i) => (13900000 + i * 37) / 1e5)
    const rewritten = coordinates.map(lng => {
      const src = formatArticleImageSrc({ key: 'a.jpg', location: { lat: 35, lng } })
      return parseArticleImageSrc(src).location?.lng
    })
    expect(rewritten).toEqual(coordinates)
  })

  it('情報がなければクエリを付けない', () => {
    expect(formatArticleImageSrc({ key: 'blog/a.jpg' })).toBe('/blog/a.jpg')
  })
})

describe('parseArticleImageSrc', () => {
  it('書いた src を読み戻せる', () => {
    const src = { key: 'blog/a.jpg', width: 640, height: 480, thumbHash: 'xY_-' }
    expect(parseArticleImageSrc(formatArticleImageSrc(src))).toEqual(src)
  })

  it('クエリのない古い形式も読める', () => {
    expect(parseArticleImageSrc('blog/a.jpg')).toEqual({
      key: 'blog/a.jpg',
      width: undefined,
      height: undefined,
      thumbHash: undefined,
      location: undefined,
    })
  })

  it('撮影地点を読み戻せる', () => {
    const src = {
      key: 'blog/a.jpg',
      width: 640,
      height: 480,
      thumbHash: 'xY_-',
      location: { lat: 35.65858, lng: 139.74543, direction: 182.5 },
    }
    expect(parseArticleImageSrc(formatArticleImageSrc(src))).toEqual(src)
  })

  it('方角がなくても撮影地点を読める', () => {
    expect(parseArticleImageSrc('/blog/a.jpg?lat=35.1&lng=139.2').location).toEqual({
      lat: 35.1,
      lng: 139.2,
    })
  })

  it.each(['lat=90.1&lng=0', 'lat=-90.1&lng=0', 'lat=0&lng=180.1', 'lat=0&lng=-180.1'])(
    '範囲の外にある %s は撮影地点とみなさない',
    query => {
      expect(parseArticleImageSrc(`/blog/a.jpg?${query}`).location).toBeUndefined()
    },
  )

  it.each(['lat=90&lng=180', 'lat=-90&lng=-180'])('範囲の端にある %s は読める', query => {
    expect(parseArticleImageSrc(`/blog/a.jpg?${query}`).location).toBeDefined()
  })

  it.each(['lat=&lng=139.2', 'lat=35.1north&lng=139.2'])(
    '座標が数字でない %s は撮影地点とみなさない',
    query => {
      expect(parseArticleImageSrc(`/blog/a.jpg?${query}`).location).toBeUndefined()
    },
  )

  it('方角が数字でなければ方角だけを捨てる', () => {
    expect(parseArticleImageSrc('/blog/a.jpg?lat=35.1&lng=139.2&dir=north').location).toEqual({
      lat: 35.1,
      lng: 139.2,
    })
  })

  it.each(['exclude', 'break'] as const)('ルートの指定 %s を読み戻せる', route => {
    const src = '/blog/a.jpg?lat=35.1&lng=139.2&dir=90&route=' + route
    const parsed = parseArticleImageSrc(src)
    expect(parsed.location).toEqual({ lat: 35.1, lng: 139.2, direction: 90, route })
    expect(formatArticleImageSrc(parsed)).toBe(src)
  })

  it('知らないルートの指定は通常の写真として読む', () => {
    expect(parseArticleImageSrc('/blog/a.jpg?lat=35.1&lng=139.2&route=skip').location).toEqual({
      lat: 35.1,
      lng: 139.2,
    })
  })

  it('緯度か経度が欠けていれば撮影地点はない', () => {
    expect(parseArticleImageSrc('/blog/a.jpg?lat=35.1&dir=90').location).toBeUndefined()
  })
})
