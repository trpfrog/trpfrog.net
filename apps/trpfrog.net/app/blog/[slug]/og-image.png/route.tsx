import { env } from '@/env/server'

import { fetchPost } from '../../rpc'
import { loadOgFonts, renderOgImage } from './render'
import { ogFonts } from './variables'

let fontsPromise: ReturnType<typeof loadOgFonts> | undefined

// 公開済みの記事の OG 画像は tools/exportBlogStaticFiles.ts がビルド前に public/ へ書き出し、
// 静的ファイルとして返る。ここに届くのは dev と、ビルド後に追加された記事だけ。
export async function GET(_req: Request, context: RouteContext<'/blog/[slug]/og-image.png'>) {
  const slug = (await context.params).slug
  const fonts = await (fontsPromise ??= loadOgFonts(env.GOOGLE_FONTS_API_KEY))
  // 読み込めなかったフォントがあれば、次のリクエストで読み直す
  if (fonts.length < Object.keys(ogFonts).length) fontsPromise = undefined
  return renderOgImage(await fetchPost(slug), {
    fonts,
    headers: {
      'Cache-Control': 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400',
    },
  })
}
