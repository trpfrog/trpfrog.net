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

  it('緯度か経度が欠けていれば撮影地点はない', () => {
    expect(parseArticleImageSrc('/blog/a.jpg?lat=35.1&dir=90').location).toBeUndefined()
  })
})
