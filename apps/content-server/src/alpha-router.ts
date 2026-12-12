// alpha-router.ts -- 仮の機能を提供するためのルーター あとでなんとかする

import { sValidator } from '@hono/standard-validator'
import { Hono } from 'hono'
import { DetailedError } from 'hono/client'
import * as v from 'valibot'

import { BlogPageNumberSchema, buildBlogPost, InvalidPagePositionError } from '@trpfrog.net/posts'

import { createAssetsClient } from './asset-client'
import { Env } from './env'

export const alphaApp = new Hono<Env>()
  .get('/slugs', async c => {
    const assetsClient = createAssetsClient(c)
    const slugs = await assetsClient.fetchSlugs()
    return c.json(slugs)
  })
  .get('/tags', async c => {
    const assetsClient = createAssetsClient(c)
    const tags = await assetsClient.fetchTags()
    return c.json(tags)
  })
  .get(
    '/posts',
    sValidator(
      'query',
      v.object({
        tag: v.optional(v.string()),
      }),
    ),
    async c => {
      const assetsClient = createAssetsClient(c)
      const posts = await assetsClient.fetchPosts()
      const tag = c.req.valid('query').tag
      return tag ? c.json(posts.filter(p => p.tags.includes(tag))) : c.json(posts)
    },
  )
  .get(
    '/posts/:slug',
    sValidator(
      'query',
      v.object({
        page: v.optional(BlogPageNumberSchema, 'all'),
      }),
    ),
    async c => {
      const assetsClient = createAssetsClient(c)
      const slug = c.req.param('slug')
      try {
        const page = c.req.valid('query').page
        const content = await assetsClient.fetchContent(slug)
        return c.json(buildBlogPost(slug, content, { pagePos1Indexed: page }))
      } catch (e) {
        if (e instanceof InvalidPagePositionError) {
          return c.json({ error: e.message }, { status: 400 })
        }
        return c.json({ error: 'Not found' }, { status: 404 })
      }
    },
  )
  .get('/photo-locations', async c => {
    return c.json(await createAssetsClient(c).fetchAllPhotoLocations())
  })
  .get('/photo-locations/:slug', async c => {
    try {
      return c.json(await createAssetsClient(c).fetchPhotoLocations(c.req.param('slug')))
    } catch (error) {
      // 記事がないときだけ 404 にして 障害はエラーのまま返す
      if (error instanceof DetailedError && error.statusCode === 404) {
        return c.json({ error: 'Not found' }, { status: 404 })
      }
      throw error
    }
  })
