import { describe, expect, it } from 'vite-plus/test'

import { extractImageLocations } from './imageLocations.ts'

describe('extractImageLocations', () => {
  it('撮影地点を持つ画像だけを記事内の順に取り出す', () => {
    const content = [
      '![](/blog/a.jpg?w=1&lat=35.1&lng=139.1&dir=90 "a")',
      '![](/blog/b.png?w=1)\n\n![x](/blog/c.jpg?lat=35.2&lng=139.2)',
    ]
    expect(extractImageLocations(content)).toEqual([
      { id: 'a.jpg', key: 'blog/a.jpg', width: 1, page: 1, lat: 35.1, lng: 139.1, direction: 90 },
      { id: 'c.jpg', key: 'blog/c.jpg', page: 1, lat: 35.2, lng: 139.2 },
    ])
  })

  it('大きさと ThumbHash も持たせる', () => {
    const content = ['![](/blog/a.jpg?w=800&h=600&th=abc&lat=35.1&lng=139.1)']
    expect(extractImageLocations(content)).toEqual([
      {
        id: 'a.jpg',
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

  it('徒歩ルートの指定も持たせる', () => {
    const content = ['a.jpg?', 'b.jpg?route=exclude&', 'c.jpg?route=break&'].map(
      image => `![](/blog/${image}lat=35&lng=139)`,
    )
    expect(extractImageLocations(content).map(l => l.route)).toEqual([
      undefined,
      'exclude',
      'break',
    ])
  })

  it('元のページ番号を付ける', () => {
    const content = [
      '<span id="original-page-1"/>\n\n![](/blog/a.jpg?lat=35.1&lng=139.1)',
      '<span id="original-page-2"/>\n\n![](/blog/b.jpg?lat=35.2&lng=139.2)',
    ]
    expect(extractImageLocations(content).map(l => l.page)).toEqual([1, 2])
  })

  it('同じファイルの 2 回目からは ID に出現番号を付ける', () => {
    const content = ['a', 'b', 'a', 'a'].map(name => `![](/blog/${name}.jpg?lat=35&lng=139)`)
    expect(extractImageLocations(content).map(l => l.id)).toEqual([
      'a.jpg',
      'b.jpg',
      'a.jpg~2',
      'a.jpg~3',
    ])
  })

  it('コードとして表示される画像は取り出さない', () => {
    const content = [
      '![](/a.jpg?lat=35&lng=139)',
      '```md\n![](/b.jpg?lat=35&lng=139)\n```',
      '```horizontal-images\n![](/c.jpg?lat=35&lng=139)\n```',
    ]
    expect(extractImageLocations(content).map(l => l.id)).toEqual(['a.jpg', 'c.jpg'])
  })
})
