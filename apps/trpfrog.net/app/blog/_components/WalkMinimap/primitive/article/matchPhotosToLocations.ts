import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

/** 撮影地点と対応づいた本文の写真 top と bottom はページ全体の座標 */
export interface MatchedPhoto {
  locationIndex: number
  top: number
  bottom: number
  previousPhotoBottom: number
  nextPhotoTop: number
}

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchPhotosToLocations(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  photos: readonly { key: string; top: number; bottom: number }[],
): MatchedPhoto[] {
  // このページの最初の写真から探し始める
  let cursor = page === 'all' ? 0 : locations.findIndex(l => l.page === page)
  if (cursor < 0) return []

  // 下から順にたどって それぞれの写真より後ろで一番上にある写真の位置を求める
  const nextPhotoTops: number[] = []
  let nextPhotoTop = Infinity
  for (let i = photos.length - 1; i >= 0; i--) {
    nextPhotoTops[i] = nextPhotoTop
    nextPhotoTop = Math.min(nextPhotoTop, photos[i].top)
  }

  const matchedPhotos: MatchedPhoto[] = []
  let previousPhotoBottom = -Infinity
  for (const [photoIndex, { key, top, bottom }] of photos.entries()) {
    const previousBottom = previousPhotoBottom
    previousPhotoBottom = Math.max(previousPhotoBottom, bottom)
    // 撮影地点のない写真は前後の写真との境目にだけ使う
    if (!key) continue

    const locationIndex = locations.findIndex(
      (location, i) =>
        i >= cursor && location.key === key && (page === 'all' || location.page === page),
    )
    if (locationIndex < 0) continue
    matchedPhotos.push({
      locationIndex,
      top,
      bottom,
      previousPhotoBottom: previousBottom,
      nextPhotoTop: nextPhotoTops[photoIndex],
    })
    // 割り当てた地点より前には戻らない
    cursor = locationIndex + 1
  }
  return matchedPhotos
}
