import { env } from '@/env/server'

import { fetchPost } from '../../rpc'
import { loadOgFonts, renderOgImage } from './render'

// 公開済みの記事の OG 画像は tools/exportBlogStaticFiles.ts がビルド前に public/ へ書き出し、
// 静的ファイルとして返る。ここに届くのは dev と、ビルド後に追加された記事だけ。
export async function GET(_req: Request, context: RouteContext<'/blog/[slug]/og-image.png'>) {
  const slug = (await context.params).slug
  return renderOgImage(await fetchPost(slug), {
    fonts: await loadOgFonts(env.GOOGLE_FONTS_API_KEY),
    headers: {
      'Cache-Control': 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400',
    },
  })
}
