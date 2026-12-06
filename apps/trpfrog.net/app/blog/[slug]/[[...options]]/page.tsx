import { Metadata } from 'next'
import { cacheLife } from 'next/cache'

import { env } from '@/env/server.ts'
import { BlogMarkdown } from '@blog/_components/BlogMarkdown'
import { DevBlogMarkdown } from '@blog/_components/DevBlogMarkdown'
import { fetchPost } from '@blog/rpc'

import { fetchBlogPageParams } from '../../static-params'
import { validateBlogPath } from '../../validate-path'

// 公開済みの記事は全ページをビルド時に描画する。記事が増えたら content-server のデプロイ後に再デプロイして反映する。
// 再デプロイが終わるまでの間だけ、新しい記事はアクセスのたびに描画される
export async function generateStaticParams() {
  const params = await fetchBlogPageParams()
  return params.flatMap(({ slug, pages }) => [
    { slug, options: [] },
    ...pages.map(page => ({ slug, options: [page] })),
  ])
}

export async function generateMetadata(props: PageProps<'/blog/[slug]/[[...options]]'>) {
  const params = await props.params
  const { slug } = validateBlogPath(params.slug, params.options?.[0])

  const { title, description } = await fetchPost(slug)

  const metadata: Metadata = {
    title,
    description,
    openGraph: {
      locale: 'ja-JP',
      siteName: title,
      description,
      type: 'website',
      images: [{ url: `/blog/${slug}/og-image.png` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      site: '@TrpFrog',
      creator: '@TrpFrog',
    },
  }

  return metadata
}

export default async function Index(props: PageProps<'/blog/[slug]/[[...options]]'>) {
  'use cache'
  cacheLife('cache-if-production')

  const params = await props.params
  const { slug, page } = validateBlogPath(params.slug, params.options?.[0])
  const entry = await fetchPost(slug, page)
  return process.env.NODE_ENV === 'production' || env.USE_DEV_REALTIME_BLOG_PREVIEW !== 'true' ? (
    <BlogMarkdown entry={entry} />
  ) : (
    <DevBlogMarkdown slug={slug} page={page} />
  )
}
