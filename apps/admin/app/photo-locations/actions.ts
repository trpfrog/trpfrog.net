import { parseResponse } from 'hono/client'

import { createContentServerClient } from '@trpfrog.net/content-server'
import type { PostPhotoLocations } from '@trpfrog.net/posts'

const client = createContentServerClient(process.env.NODE_ENV)

export async function fetchAllPhotoLocations(): Promise<PostPhotoLocations[]> {
  return client.alpha['photo-locations'].$get().then(parseResponse)
}
