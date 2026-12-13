import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { isPhotoOnPage } from './article'
import type { MeasuredPhoto } from './measurePhotos'

/** 本文の写真 撮影地点がなければ location を持たない */
export interface ArticlePhoto extends Pick<MeasuredPhoto, 'element' | 'bounds'> {
  location?: {
    id: PostPhotoId
    /** 記事の何番目の写真か */
    index: number
  }
}

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchPhotosToLocations(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  photos: readonly MeasuredPhoto[],
): ArticlePhoto[] {
  // 割り当てた地点より前には戻らない
  let searchFrom = 0
  const match = (key: string): ArticlePhoto['location'] => {
    if (!key) return undefined
    const index = locations.findIndex(
      (location, i) => i >= searchFrom && location.key === key && isPhotoOnPage(location, page),
    )
    if (index < 0) return undefined
    searchFrom = index + 1
    return { id: locations[index].id, index }
  }
  return photos.map(({ key, element, bounds }) => ({ element, bounds, location: match(key) }))
}
