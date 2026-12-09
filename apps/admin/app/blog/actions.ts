import { parseResponse } from 'hono/client'

import { createContentServerClient } from '@trpfrog.net/content-server'
import type { BlogPost } from '@trpfrog.net/posts'

const client = createContentServerClient(process.env.NODE_ENV)

export async function fetchPostList(tag?: string): Promise<BlogPost[]> {
  return client.alpha.posts.$get({ query: tag ? { tag } : {} }).then(parseResponse)
}

export async function fetchSlugs(): Promise<string[]> {
  return client.alpha.slugs.$get().then(parseResponse)
}

export async function fetchPostDetail(slug: string) {
  return client.alpha.posts[':slug'].$get({ param: { slug }, query: {} }).then(parseResponse)
}
