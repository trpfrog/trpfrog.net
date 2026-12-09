import { describe, expect, it } from 'vite-plus/test'

import { formatArticleImageSrc, parseArticleImageSrc } from './articleImageSrc.ts'

describe('formatArticleImageSrc', () => {
  it('大きさと ThumbHash をクエリに書く', () => {
    expect(
      formatArticleImageSrc({ key: 'blog/a.jpg', width: 640, height: 480, thumbHash: 'xY_-' }),
    ).toBe('/blog/a.jpg?w=640&h=480&th=xY_-')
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
    })
  })
})
