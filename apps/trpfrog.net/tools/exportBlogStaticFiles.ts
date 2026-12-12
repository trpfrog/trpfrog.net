/**
 * 公開済みの記事の OG 画像と Markdown を public/blog/ に書き出す。
 * vite.config.ts のプラグインが、ビルドの最初に呼ぶ。
 *
 * vinext のプリレンダーは動的な route handler を書き出さないので、ここで静的ファイルにしておく。
 * Cloudflare では静的ファイルが Worker より先に返るため、リクエスト時の描画は起きない。
 * OG 画像は Worker では描画しない。ビルド後に追加された記事の OG 画像は、content-server の
 * デプロイ後の再デプロイまでない。dev でも表示されない。
 * Markdown は、ビルド後に追加された記事と dev では app/blog-md の route handler が返す。
 */
import fs from 'node:fs/promises'
import path from 'node:path'

import { DetailedError, parseResponse } from 'hono/client'

import { createContentServerClient } from '@trpfrog.net/content-server'
import type { BlogPost } from '@trpfrog.net/posts'

import { loadOgFonts, renderOgImage } from './og-image/render'

const outDir = path.join(import.meta.dirname, '../public/blog')
const client = createContentServerClient(
  process.env.NODE_ENV === 'development' ? 'development' : 'production',
)

async function fetchPost(slug: string, page: string): Promise<BlogPost> {
  return client.alpha.posts[':slug']
    .$get({ param: { slug }, query: { page } })
    .then(parseResponse)
    .catch((error: unknown) => {
      throw new Error(`Failed to fetch ${slug} (page ${page})`, { cause: error })
    })
}

/** 一度の失敗でビルドが止まるので 描画時より長く待つ */
const PHOTO_LOCATIONS_TIMEOUT_MS = 10_000

/**
 * 撮影地点を取得できるかを描画の前に確かめる。
 * 描画中の失敗ではビルドが止まらず 地図のないページが次のデプロイまで残る。
 */
async function assertPhotoLocationsAvailable(slug: string) {
  await client.alpha['photo-locations'][':slug']
    .$get(
      { param: { slug } },
      { init: { signal: AbortSignal.timeout(PHOTO_LOCATIONS_TIMEOUT_MS) } },
    )
    .then(parseResponse)
    .catch((error: unknown) => {
      if (error instanceof DetailedError && error.statusCode === 404) return
      throw new Error(`Failed to fetch photo locations of ${slug}`, { cause: error })
    })
}

async function write(relativePath: string, data: string | Uint8Array) {
  const file = path.join(outDir, relativePath)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, data)
}

/** 同時に投げるリクエストを limit 件までにして順に処理する */
async function forEachLimited<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  const queue = [...items]
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
        await fn(item)
      }
    }),
  )
}

export async function exportBlogStaticFiles(options: { googleFontsApiKey: string | undefined }) {
  const posts = await client.alpha.posts.$get({ query: {} }).then(parseResponse)

  const postsWithMinimap = posts.filter(post => post.minimap === 'enabled')
  await forEachLimited(postsWithMinimap, 8, post => assertPhotoLocationsAvailable(post.slug))

  const fonts = await loadOgFonts(options.googleFontsApiKey)

  // 前回のビルドで書き出した、今はない記事のファイルを残さない
  await fs.rm(outDir, { recursive: true, force: true })

  await forEachLimited(posts, 8, async post => {
    const { slug, numberOfPages } = post

    const writeOgImage = async () => {
      const image = await renderOgImage(post, fonts)
      await write(`${slug}/og-image.png`, new Uint8Array(await image.arrayBuffer()))
    }

    // /blog/:slug.md と /blog/:slug/all.md は全ページ、/blog/:slug/:page.md はそのページ
    const writeAll = async () => {
      const { markdown } = await fetchPost(slug, 'all')
      await Promise.all([write(`${slug}.md`, markdown), write(`${slug}/all.md`, markdown)])
    }
    const writePage = async (page: number) => {
      await write(`${slug}/${page}.md`, (await fetchPost(slug, String(page))).markdown)
    }
    const pages = Array.from({ length: numberOfPages }, (_, i) => i + 1)

    await Promise.all([writeOgImage(), writeAll(), ...pages.map(writePage)])
  })

  console.log(`  Exported OG images and Markdown of ${posts.length} posts to public/blog/`)
}
