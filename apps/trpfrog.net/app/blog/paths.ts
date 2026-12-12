import type { BlogSinglePageNumber } from '@trpfrog.net/posts'

/** 1 ページ目の URL にはページ番号を付けない */
export function blogPostPagePath(slug: string, page: BlogSinglePageNumber): string {
  return page === 1 ? `/blog/${slug}` : `/blog/${slug}/${page}`
}
