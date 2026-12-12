import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

/** 本文中の画像の位置 ページ全体の座標で持つ */
export interface ImageAnchor {
  /** locations の添字 */
  index: number
  top: number
  bottom: number
  previousPhotoBottom: number
  nextPhotoTop: number
}

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchAnchors(
  locations: readonly PostImageLocation[],
  page: BlogPageNumber,
  photos: readonly { key: string; top: number; bottom: number }[],
): ImageAnchor[] {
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

  const anchors: ImageAnchor[] = []
  let previousPhotoBottom = -Infinity
  for (const [photoIndex, { key, top, bottom }] of photos.entries()) {
    const previousBottom = previousPhotoBottom
    previousPhotoBottom = Math.max(previousPhotoBottom, bottom)
    // 撮影地点のない写真は前後の写真との境目にだけ使う
    if (!key) continue

    const index = locations.findIndex(
      (location, i) =>
        i >= cursor && location.key === key && (page === 'all' || location.page === page),
    )
    if (index < 0) continue
    anchors.push({
      index,
      top,
      bottom,
      previousPhotoBottom: previousBottom,
      nextPhotoTop: nextPhotoTops[photoIndex],
    })
    // 割り当てた地点より前には戻らない
    cursor = index + 1
  }
  return anchors
}
