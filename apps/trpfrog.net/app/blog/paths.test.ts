import { describe, expect, it } from 'vite-plus/test'

import { BLOG_PAGE_NUMBER__1, BlogSinglePageNumberSchema } from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { blogPostPagePath } from './paths'

describe('blogPostPagePath', () => {
  it('omits the page number for the first page', () => {
    expect(blogPostPagePath('hello', BLOG_PAGE_NUMBER__1)).toBe('/blog/hello')
  })

  it('adds the page number for later pages', () => {
    expect(blogPostPagePath('hello', validate(BlogSinglePageNumberSchema, 2))).toBe('/blog/hello/2')
  })
})
