import { cacheLife } from 'next/cache'
import { notFound } from 'next/navigation'

import { DetailedError, parseResponse } from 'hono/client'

import { createContentServerClient } from '@trpfrog.net/content-server'
import {
  type BlogPost,
  BLOG_PAGE_NUMBER__1,
  BlogPageNumber,
  type PostImageLocation,
} from '@trpfrog.net/posts'

const client = createContentServerClient(process.env.NODE_ENV)

export async function fetchPost(
  slug: string,
  page: BlogPageNumber = BLOG_PAGE_NUMBER__1,
): Promise<BlogPost> {
  'use cache'
  cacheLife('cache-if-production')

  return client.alpha.posts[':slug']
    .$get({ param: { slug }, query: { page: page.toString() } })
    .then(parseResponse)
    .catch((error: unknown) => {
      if (
        error instanceof DetailedError &&
        (error.statusCode === 400 || error.statusCode === 404)
      ) {
        return notFound()
      }
      throw error
    })
}

export async function fetchPostList(tag?: string): Promise<BlogPost[]> {
  'use cache'
  cacheLife('cache-if-production')

  return client.alpha.posts.$get({ query: tag ? { tag } : {} }).then(parseResponse)
}

export async function fetchSlugs(): Promise<string[]> {
  'use cache'
  cacheLife('cache-if-production')

  return client.alpha.slugs.$get().then(parseResponse)
}

/** 地図がなくても記事は読めるので 取得に失敗したら空にする */
export async function fetchPhotoLocations(slug: string): Promise<PostImageLocation[]> {
  'use cache'
  cacheLife('cache-if-production')

  try {
    const { locations } = await client.alpha['photo-locations'][':slug']
      .$get({ param: { slug } })
      .then(parseResponse)
    return locations
  } catch (error) {
    console.error(`Failed to fetch photo locations of ${slug}.`, error)
    return []
  }
}
