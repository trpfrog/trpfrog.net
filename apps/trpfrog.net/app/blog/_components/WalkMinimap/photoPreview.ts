import { articleImageUrl } from '@trpfrog.net/constants'
import type { PostImageLocation } from '@trpfrog.net/posts'

/** 本文と同じ URL にして画像の変換を増やさない */
export const previewImageUrl = (location: PostImageLocation) =>
  articleImageUrl(location.key, location)
