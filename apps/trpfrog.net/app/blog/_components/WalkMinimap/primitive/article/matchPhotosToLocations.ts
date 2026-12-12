import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import type { MeasuredPhoto } from './measurePhotos'
import type { PhotoRow } from './photoRows'

/** 撮影地点と対応づいた本文の写真 */
export interface MatchedPhoto {
  id: PostPhotoId
  locationIndex: number
  top: number
  bottom: number
}

/**
 * 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる
 * 撮影地点のない写真は除き 行の範囲にだけ残す
 */
export function matchPhotosToLocations(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  rows: readonly PhotoRow<MeasuredPhoto>[],
): PhotoRow<MatchedPhoto>[] {
  const isOnPage = (location: PostImageLocation) => page === 'all' || location.page === page
  // 割り当てた地点より前には戻らない
  let searchFrom = 0
  const match = ({ key, top, bottom }: MeasuredPhoto): MatchedPhoto | undefined => {
    if (!key) return undefined
    const locationIndex = locations.findIndex(
      (location, i) => i >= searchFrom && location.key === key && isOnPage(location),
    )
    if (locationIndex < 0) return undefined
    searchFrom = locationIndex + 1
    return { id: locations[locationIndex].id, locationIndex, top, bottom }
  }
  return rows
    .map(row => ({ ...row, photos: row.photos.map(match).filter(photo => photo !== undefined) }))
    .filter(row => row.photos.length > 0)
}
