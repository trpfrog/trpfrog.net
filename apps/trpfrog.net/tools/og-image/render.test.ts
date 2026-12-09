import { describe, expect, it } from 'vite-plus/test'

import { toOgThumbnailUrl } from './render'

describe('toOgThumbnailUrl', () => {
  it('R2 のキーは OG 画像の大きさの JPEG に切り抜く', () => {
    expect(toOgThumbnailUrl('/blog/a.webp?w=4032&h=3024&th=abc')).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=1200,height=630,quality=75,fit=cover,format=jpeg/blog/a.webp',
    )
  })

  it('Cloudinary の画像は Cloudinary で OG 画像の大きさの JPEG に切り抜く', () => {
    expect(
      toOgThumbnailUrl('https://res.cloudinary.com/trpfrog/image/upload/v1/blog/a/thumbnail.webp'),
    ).toBe(
      'https://res.cloudinary.com/trpfrog/image/upload/c_fill,w_1200,h_630/v1/blog/a/thumbnail.jpg',
    )
  })

  it('サムネイルがなければ何も返さない', () => {
    expect(toOgThumbnailUrl(undefined)).toBeUndefined()
  })
})
