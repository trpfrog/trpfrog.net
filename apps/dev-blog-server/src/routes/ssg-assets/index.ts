import { Hono } from 'hono'
import { ssgParams } from 'hono/ssg'

import {
  BLOG_PAGE_NUMBER__ALL,
  extractImageLocations,
  type PostPhotoLocations,
} from '@trpfrog.net/posts'
import {
  readAllBlogPosts,
  readAllSlugs,
  readBlogPost,
  readMarkdownFromSlug,
  retrieveExistingAllTags,
} from '@trpfrog.net/posts/fs'

/** _ で始まる下書きは開発中だけ見せる */
function isVisiblePostSlug(slug: string): boolean {
  return process.env.NODE_ENV === 'development' || !slug.startsWith('_')
}

async function readVisibleSlugs() {
  return (await readAllSlugs()).filter(isVisiblePostSlug)
}

/** 記事の全ページから撮影地点を集める */
async function readPhotoLocations(slug: string): Promise<PostPhotoLocations> {
  const { title, content } = await readBlogPost(slug, { pagePos1Indexed: BLOG_PAGE_NUMBER__ALL })
  return { slug, title, locations: extractImageLocations(content) }
}

export const ssgAssetsRoute = new Hono()
  .get('/slugs', async c => {
    const posts = await readAllBlogPosts({
      order: 'desc',
    })
    return c.json(posts.map(p => p.slug).filter(isVisiblePostSlug))
  })
  .get('/tags', async c => {
    const tags = await retrieveExistingAllTags()
    return c.json(tags)
  })
  .get('/posts', async c => {
    const posts = await readAllBlogPosts({
      order: 'desc',
    })
    return c.json(posts.filter(p => isVisiblePostSlug(p.slug)))
  })
  .get(
    '/posts/:slug',
    ssgParams(async () => (await readVisibleSlugs()).map(slug => ({ slug }))),
    async c => {
      const slug = c.req.param('slug')
      try {
        const fileContents = await readMarkdownFromSlug(slug)
        return c.json({
          content: fileContents,
        })
      } catch {
        return c.json({ error: 'Not found' }, { status: 404 })
      }
    },
  )
  .get('/photo-locations', async c => {
    const posts = await Promise.all((await readVisibleSlugs()).map(readPhotoLocations))
    return c.json(posts.filter(post => post.locations.length > 0))
  })
  .get(
    '/photo-locations/:slug',
    ssgParams(async () => (await readVisibleSlugs()).map(slug => ({ slug }))),
    async c => {
      const slug = c.req.param('slug')
      if (!(await readVisibleSlugs()).includes(slug)) {
        return c.json({ error: 'Not found' }, { status: 404 })
      }
      return c.json(await readPhotoLocations(slug))
    },
  )
