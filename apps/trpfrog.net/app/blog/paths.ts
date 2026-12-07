export function blogPostPagePath(slug: string, page: number): string {
  return page === 1 ? `/blog/${slug}` : `/blog/${slug}/${page}`
}
