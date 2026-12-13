import type { PostImageLocation } from '@trpfrog.net/posts'

import { articleImageUrl } from '@/lib/media'
import { thumbHashToBlurDataURL } from '@/lib/thumbhash'

/** 写真が読み込まれるまで見せるぼかし画像 */
export function photoBlurStyle({ thumbHash }: PostImageLocation) {
  const blur = thumbHashToBlurDataURL(thumbHash)
  return { backgroundImage: blur ? `url(${blur})` : undefined }
}

/** 本文の画像と同じ URL を使う小さな写真 */
export function PhotoThumbnail({ photo }: { photo: PostImageLocation }) {
  return <img src={articleImageUrl(photo)} alt="" style={photoBlurStyle(photo)} />
}
