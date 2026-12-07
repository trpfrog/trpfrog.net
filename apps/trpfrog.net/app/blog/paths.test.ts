import { describe, expect, it } from 'vite-plus/test'

import { blogPostPagePath } from './paths'

describe('blogPostPagePath', () => {
  it('omits the page number for the first page', () => {
    expect(blogPostPagePath('hello', 1)).toBe('/blog/hello')
  })

  it('adds the page number for later pages', () => {
    expect(blogPostPagePath('hello', 2)).toBe('/blog/hello/2')
  })
})
