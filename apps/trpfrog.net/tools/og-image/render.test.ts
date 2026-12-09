import { describe, expect, it } from 'vite-plus/test'

import { toOgThumbnailUrl } from './render'

describe('toOgThumbnailUrl', () => {
  it('R2 のキーは OG 画像の大きさの JPEG に切り抜く', () => {
    expect(toOgThumbnailUrl('/blog/a.webp?w=4032&h=3024&th=abc')).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=1200,height=630,quality=75,fit=cover,format=jpeg/blog/a.webp',
    )
  })

  it('R2 にない画像は縮められないので使わない', () => {
    expect(
      toOgThumbnailUrl('https://res.cloudinary.com/trpfrog/image/upload/v1/blog/a/thumbnail.jpg'),
    ).toBeUndefined()
  })

  it('サムネイルがなければ何も返さない', () => {
    expect(toOgThumbnailUrl(undefined)).toBeUndefined()
  })
})
