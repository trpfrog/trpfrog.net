import { describe, expect, it } from 'vite-plus/test'

import { isMediaSrc, mediaImageUrl, mediaUrl, toMediaKey } from './media'

describe('toMediaKey', () => {
  it.each([
    ['blog/0123456789abcdef.jpg', 'blog/0123456789abcdef.jpg'],
    ['/blog/0123456789abcdef.jpg?w=10&h=20&th=abc', 'blog/0123456789abcdef.jpg'],
    ['https://media.trpfrog.net/stickers/1.png', 'stickers/1.png'],
    ['http://media.trpfrog.net/stickers/1.png', 'stickers/1.png'],
  ])('%s のキーは %s', (src, key) => {
    expect(toMediaKey(src)).toBe(key)
  })
})

describe('isMediaSrc', () => {
  it.each([
    ['blog/a.jpg', true],
    ['/blog/a.jpg?w=1', true],
    ['https://media.trpfrog.net/blog/a.jpg', true],
    ['https://res.cloudinary.com/trpfrog/image/upload/v1/blog/a.jpg', false],
    ['https://media.trpfrog.net.example.com/a.jpg', false],
    ['//example.com/a.jpg', false],
    ['data:image/png;base64,AAAA', false],
  ])('%s は %s', (src, expected) => {
    expect(isMediaSrc(src)).toBe(expected)
  })
})

describe('mediaUrl', () => {
  it('変換しない元ファイルの URL を返す', () => {
    expect(mediaUrl('/balloon/a.mp3')).toBe('https://media.trpfrog.net/balloon/a.mp3')
  })
})

describe('mediaImageUrl', () => {
  it('幅を指定すると縮小のみで形式を最適化する', () => {
    expect(mediaImageUrl('/stickers/1.png', { width: 300 })).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=300,quality=75,fit=scale-down,format=auto/stickers/1.png',
    )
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
