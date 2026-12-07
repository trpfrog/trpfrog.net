import { globSync } from 'node:fs'
import path from 'node:path'

import type { NextConfig } from 'next'

import { servicesEnvForNext } from '@trpfrog.net/constants'

import { collectPagePaths } from './tools/fuzzyPagePaths'

const pageExtensions = ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx']

// 本番では、ページも 'use cache' も次のデプロイまで描画し直さない。内容は再デプロイで更新する
// (.github/workflows/deploy-trpfrog-net.yml)。Infinity だと vinext が静的ページを使わないので有限にする
const ONE_YEAR = 60 * 60 * 24 * 365
const forever = { stale: 300, revalidate: ONE_YEAR, expire: ONE_YEAR * 2 }
const untilNextDeploy = Object.fromEntries(
  ['default', 'seconds', 'minutes', 'hours', 'days', 'weeks', 'max', 'cache-if-production'].map(
    name => [name, forever],
  ),
)

// 開発中は記事の変更をすぐ見たいので、記事のキャッシュを使わない
const noCacheInDevelopment = {
  'cache-if-production': { stale: 0, revalidate: 0, expire: 0 },
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  pageExtensions,

  // Discover pages before bundling; deployed functions do not need the source tree.
  env: {
    ...servicesEnvForNext(),
    FUZZY_PAGE_PATHS: JSON.stringify(
      collectPagePaths(
        globSync(`**/page.{${pageExtensions.join(',')}}`, {
          cwd: path.join(import.meta.dirname, 'app'),
        }),
      ),
    ),
  },

  cacheComponents: true,
  cacheLife: process.env.NODE_ENV === 'production' ? untilNextDeploy : noCacheInDevelopment,

  experimental: {
    globalNotFound: true,
    serverActions: {
      bodySizeLimit: '10mb',
    },
    optimizePackageImports: [
      '@fortawesome/fontawesome-svg-core',
      '@fortawesome/free-brands-svg-icons',
      '@fortawesome/free-solid-svg-icons',
      '@fortawesome/react-fontawesome',
    ],
  },

  async rewrites() {
    return {
      // 記事ページの動的ルートより先に、`.md` 付きの URL を Markdown のルートへ振り分ける
      beforeFiles: [
        { source: '/blog/:slug.md', destination: '/blog-md/:slug/all' },
        { source: '/blog/:slug/:page.md', destination: '/blog-md/:slug/:page' },
      ],
    }
  },

  async redirects() {
    return [
      {
        source: '/:path*/index.html',
        destination: '/:path*',
        permanent: true,
      },
      {
        source: '/medipro-game/:path*',
        destination: 'https://trpfrog.github.io/medipro-game/:path*',
        permanent: true,
      },
      {
        source: '/notes',
        destination: '/blog',
        permanent: true,
      },
      {
        source: '/notes/:path*',
        destination: '/blog/:path*',
        permanent: true,
      },
      {
        // 拡張子のない旧 URL。OG 画像は静的ファイルとして配るので .png を付ける
        source: '/blog/:slug/og-image',
        destination: '/blog/:slug/og-image.png',
        permanent: true,
      },
      {
        source: '/blog/:slug/1',
        destination: '/blog/:slug',
        permanent: true,
      },
      {
        source: '/blog/entry/:slug',
        destination: '/blog/:slug',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
