import { describe, expect, it } from 'vite-plus/test'

import { mediaLoader } from './media'

describe('mediaLoader', () => {
  it('next/image の幅と品質を渡す', () => {
    expect(mediaLoader({ src: 'blog/a.jpg', width: 640, quality: 50 })).toBe(
      'https://media.trpfrog.net/cdn-cgi/image/width=640,quality=50,fit=scale-down,format=auto/blog/a.jpg',
    )
  })
})
