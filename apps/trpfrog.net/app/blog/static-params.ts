import { fetchPostList } from './rpc'

/**
 * ビルド時に生成する記事のページ。1 ページ目は URL にページ番号を付けない。
 * 2 ページ目以降と、全ページを 1 枚にまとめた `all` も生成する。
 */
export async function fetchBlogPageParams(): Promise<{ slug: string; pages: string[] }[]> {
  const posts = await fetchPostList()
  return posts.map(({ slug, numberOfPages }) => ({
    slug,
    pages: Array.from({ length: numberOfPages - 1 }, (_, i) => String(i + 2)).concat(
      numberOfPages > 1 ? ['all'] : [],
    ),
  }))
}
