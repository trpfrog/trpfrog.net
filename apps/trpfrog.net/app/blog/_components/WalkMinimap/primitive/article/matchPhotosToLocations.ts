import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import type { MeasuredPhoto } from './measurePhotos'

/** 本文の写真 撮影地点がなければ location を持たない */
export interface ArticlePhoto {
  top: number
  bottom: number
  location?: {
    id: PostPhotoId
    /** ルートの何番目の写真か */
    index: number
  }
}

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchPhotosToLocations(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  photos: readonly MeasuredPhoto[],
): ArticlePhoto[] {
  const isOnPage = (location: PostImageLocation) => page === 'all' || location.page === page
  // 割り当てた地点より前には戻らない
  let searchFrom = 0
  const match = (key: string): ArticlePhoto['location'] => {
    if (!key) return undefined
    const index = locations.findIndex(
      (location, i) => i >= searchFrom && location.key === key && isOnPage(location),
    )
    if (index < 0) return undefined
    searchFrom = index + 1
    return { id: locations[index].id, index }
  }
  return photos.map(({ key, top, bottom }) => ({ top, bottom, location: match(key) }))
}
