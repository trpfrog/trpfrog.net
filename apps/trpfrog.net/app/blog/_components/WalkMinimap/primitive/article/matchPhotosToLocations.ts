import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

/** 撮影地点と対応づいた本文の写真 top と bottom はページ全体の座標 */
export interface MatchedPhoto {
  locationIndex: number
  top: number
  bottom: number
  previousPhotoBottom: number
  nextPhotoTop: number
}

/** 本文の画像 key は撮影地点がなければ空文字 */
interface Photo {
  key: string
  top: number
  bottom: number
}

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchPhotosToLocations(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  photos: readonly Photo[],
): MatchedPhoto[] {
  const isOnPage = (location: PostImageLocation) => page === 'all' || location.page === page
  const neighborEdges = findNeighborEdges(photos)
  const matchedPhotos: MatchedPhoto[] = []
  // 割り当てた地点より前には戻らない
  let searchFrom = 0
  for (const [order, { key, top, bottom }] of photos.entries()) {
    // 撮影地点のない写真は前後の写真との境目にだけ使う
    if (!key) continue
    const locationIndex = locations.findIndex(
      (location, i) => i >= searchFrom && location.key === key && isOnPage(location),
    )
    if (locationIndex < 0) continue
    matchedPhotos.push({ locationIndex, top, bottom, ...neighborEdges[order] })
    searchFrom = locationIndex + 1
  }
  return matchedPhotos
}

/** 写真ごとに 前にある写真の一番下と 後ろにある写真の一番上を求める */
function findNeighborEdges(photos: readonly Photo[]) {
  let bottomSoFar = -Infinity
  const edges = photos.map(({ bottom }) => {
    const previousPhotoBottom = bottomSoFar
    bottomSoFar = Math.max(bottomSoFar, bottom)
    return { previousPhotoBottom, nextPhotoTop: Infinity }
  })
  // 後ろの写真の位置は下から順にたどって求める
  let topSoFar = Infinity
  for (let i = photos.length - 1; i >= 0; i--) {
    edges[i].nextPhotoTop = topSoFar
    topSoFar = Math.min(topSoFar, photos[i].top)
  }
  return edges
}
