import { describe, expect, it } from 'vite-plus/test'

import { extractImageLocations } from './imageLocations.ts'

describe('extractImageLocations', () => {
  it('撮影地点を持つ画像だけを記事内の順に取り出す', () => {
    const content = [
      '![](/blog/a.jpg?w=1&lat=35.1&lng=139.1&dir=90 "a")',
      '![](/blog/b.png?w=1)\n\n![x](/blog/c.jpg?lat=35.2&lng=139.2)',
    ]
    expect(extractImageLocations(content)).toEqual([
      { key: 'blog/a.jpg', width: 1, page: 1, lat: 35.1, lng: 139.1, direction: 90 },
      { key: 'blog/c.jpg', page: 1, lat: 35.2, lng: 139.2 },
    ])
  })

  it('大きさと ThumbHash も持たせる', () => {
    const content = ['![](/blog/a.jpg?w=800&h=600&th=abc&lat=35.1&lng=139.1)']
    expect(extractImageLocations(content)).toEqual([
      {
        key: 'blog/a.jpg',
        width: 800,
        height: 600,
        thumbHash: 'abc',
        page: 1,
        lat: 35.1,
        lng: 139.1,
      },
    ])
  })

  it('元のページ番号を付ける', () => {
    const content = [
      '<span id="original-page-1"/>\n\n![](/blog/a.jpg?lat=35.1&lng=139.1)',
      '<span id="original-page-2"/>\n\n![](/blog/b.jpg?lat=35.2&lng=139.2)',
    ]
    expect(extractImageLocations(content).map(l => l.page)).toEqual([1, 2])
  })
})
