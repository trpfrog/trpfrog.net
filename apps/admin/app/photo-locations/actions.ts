import { extractImageLocations, type PostImageLocation } from '@trpfrog.net/posts'

import { fetchPostDetail, fetchSlugs } from '../blog/actions'

export interface PostPhotoLocations {
  slug: string
  title: string
  locations: PostImageLocation[]
}

/** content-server に一度に投げる記事の数 */
const CONCURRENCY = 6

async function fetchPhotoLocations(slug: string): Promise<PostPhotoLocations> {
  const post = await fetchPostDetail(slug)
  return { slug, title: post.title, locations: extractImageLocations(post.content) }
}

export async function fetchAllPhotoLocations(): Promise<PostPhotoLocations[]> {
  const slugs = await fetchSlugs()
  const results: PostPhotoLocations[] = []
  let next = 0
  const worker = async () => {
    for (let i = next++; i < slugs.length; i = next++) {
      const slug = slugs[i]
      if (slug) results[i] = await fetchPhotoLocations(slug)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  return results
}
