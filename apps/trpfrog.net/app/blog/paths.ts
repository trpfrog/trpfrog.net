import type { BlogSinglePageNumber } from '@trpfrog.net/posts'

export function blogPostPagePath(slug: string, page: BlogSinglePageNumber): string {
  return page === 1 ? `/blog/${slug}` : `/blog/${slug}/${page}`
}
