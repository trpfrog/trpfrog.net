/**
 * 公開済みの記事の OG 画像と Markdown を public/blog/ に書き出す。
 * vite.config.ts のプラグインが、ビルドの最初に呼ぶ。
 *
 * vinext のプリレンダーは動的な route handler を書き出さないので、ここで静的ファイルにしておく。
 * Cloudflare では静的ファイルが Worker より先に返るため、リクエスト時の描画は起きない。
 * ビルド後に追加された記事と dev では、同じ URL の route handler が代わりに描画する。
 */
import fs from 'node:fs/promises'
import path from 'node:path'

import { parseResponse } from 'hono/client'

import { createContentServerClient } from '@trpfrog.net/content-server'
import type { BlogPost } from '@trpfrog.net/posts'

import { loadOgFonts, renderOgImage } from '../app/blog/[slug]/og-image.png/render'

const outDir = path.join(import.meta.dirname, '../public/blog')
const client = createContentServerClient(
  process.env.NODE_ENV === 'development' ? 'development' : 'production',
)

async function fetchPost(slug: string, page: string): Promise<BlogPost> {
  const res = await client.alpha.posts[':slug'].$get({ param: { slug }, query: { page } })
  const post = await res.json()
  if (!res.ok || 'error' in post) {
    throw new Error(`Failed to fetch ${slug} (page ${page}): ${res.status}`)
  }
  return post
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

  const fonts = await loadOgFonts(options.googleFontsApiKey)
  if (fonts.length === 0) {
    throw new Error('Failed to load fonts for OG images. Is GOOGLE_FONTS_API_KEY set?')
  }

  // 前回のビルドで書き出した、今はない記事のファイルを残さない
  await fs.rm(outDir, { recursive: true, force: true })

  await forEachLimited(posts, 8, async post => {
    const { slug, numberOfPages } = post

    const writeOgImage = async () => {
      const image = await renderOgImage(post, { fonts })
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
