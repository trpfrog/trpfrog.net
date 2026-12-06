import { notFound } from 'next/navigation'

import { BlogPageNumberSchema } from '@trpfrog.net/posts'
import { safeValidate } from '@trpfrog.net/utils'

import { fetchPost } from '@blog/rpc'

// /blog/:slug.md と /blog/:slug/:page.md は next.config.ts の rewrites でここに届く。
// 公開済みの記事の Markdown は tools/exportBlogStaticFiles.ts がビルド前に public/ へ書き出し、
// 静的ファイルとして返る。ここに届くのは dev と、ビルド後に追加された記事だけ。

export async function GET(_req: Request, context: RouteContext<'/blog-md/[slug]/[page]'>) {
  const { slug, page } = await context.params
  const pageNumber = safeValidate(BlogPageNumberSchema, page)
  if (!pageNumber.success) {
    notFound()
  }
  const { markdown } = await fetchPost(slug, pageNumber.output)
  return new Response(markdown, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
