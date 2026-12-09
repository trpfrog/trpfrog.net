import { describe, expect, it } from 'vite-plus/test'

import { mediaImageUrl, mediaUrl, toMediaKey } from './media'

describe('toMediaKey', () => {
  it.each([
    ['blog/0123456789abcdef.jpg', 'blog/0123456789abcdef.jpg'],
    ['/blog/0123456789abcdef.jpg?w=10&h=20&th=abc', 'blog/0123456789abcdef.jpg'],
    ['https://media.trpfrog.net/stickers/1.png', 'stickers/1.png'],
  ])('%s のキーは %s', (src, key) => {
    expect(toMediaKey(src)).toBe(key)
  })
})

describe('mediaUrl', () => {
  it('変換しない元ファイルの URL を返す', () => {
    expect(mediaUrl('/balloon/a.mp3')).toBe('https://media.trpfrog.net/balloon/a.mp3')
  })

  it('他所の URL はそのまま返す', () => {
    const url = 'https://res.cloudinary.com/trpfrog/image/upload/v1/blog/a.jpg'
    expect(mediaUrl(url)).toBe(url)
  })
})

describe('mediaImageUrl', () => {
  it('幅を指定すると縮小のみで形式を最適化する', () => {
    expect(mediaImageUrl('/stickers/1.png', { width: 300 })).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=300,quality=75,fit=scale-down,format=auto/stickers/1.png',
    )
  })

  it('他所の URL は変換せずそのまま返す', () => {
    const url = 'https://res.cloudinary.com/trpfrog/image/upload/v1/blog/a.jpg'
    expect(mediaImageUrl(url, { width: 1200, height: 630, fit: 'cover' })).toBe(url)
  })

  it('AVIF を読めない処理向けに JPEG を指定できる', () => {
    expect(mediaImageUrl('blog/a.jpg', { width: 100, format: 'jpeg' })).toContain(',format=jpeg/')
  })

  it('高さと fit を指定すると切り抜く', () => {
    expect(
      mediaImageUrl('blog/a.jpg', { width: 1200, height: 630, quality: 90, fit: 'cover' }),
    ).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=1200,height=630,quality=90,fit=cover,format=auto/blog/a.jpg',
    )
  })
})
