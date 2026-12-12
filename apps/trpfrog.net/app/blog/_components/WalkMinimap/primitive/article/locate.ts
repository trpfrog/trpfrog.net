import type { PostImageLocation } from '@trpfrog.net/posts'

import { interpolateDirection, routeLength, type RouteProgress, splitRoute } from '../route'
import type { ImageAnchor } from './photoAnchors'

/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200
/** スクロール位置の端数で写真に着いたり離れたりしないための余裕 */
const PHOTO_CENTER_TOLERANCE_PX = 1

/** 画面に映っている範囲 ページ全体の座標で持つ */
export interface Viewport {
  top: number
  bottom: number
}

const anchorCenter = ({ top, bottom }: ImageAnchor) => (top + bottom) / 2

/** この写真だけが画面に全部映っている間の画面中央の範囲 その間は撮影地点に留まる */
function arrivalRange(anchor: ImageAnchor, halfHeight: number) {
  const center = anchorCenter(anchor)
  const start = Math.max(anchor.bottom - halfHeight, anchor.previousPhotoBottom + halfHeight)
  const end = Math.min(anchor.top + halfHeight, anchor.nextPhotoTop - halfHeight)
  // 地図の点を押して写真を画面中央に寄せたときも撮影地点に着くようにする
  return start <= end
    ? { start: Math.min(start, center), end: Math.max(end, center) }
    : { start: center, end: center }
}

/** 画面中央の前後にある写真から いまルートのどこにいるかを求める */
export function locate(
  locations: readonly PostImageLocation[],
  anchors: readonly ImageAnchor[],
  viewport: Viewport,
): RouteProgress | undefined {
  const last = anchors.at(-1)
  if (!last) return undefined

  const center = (viewport.top + viewport.bottom) / 2
  const halfHeight = (viewport.bottom - viewport.top) / 2
  // 画面中央より下にある最初の写真を次の目的地にする
  const next = anchors.findIndex(
    anchor => anchorCenter(anchor) >= center - PHOTO_CENTER_TOLERANCE_PX,
  )
  const after = anchors[next]
  // 最後の写真を過ぎたらそこに留まる
  if (!after) return atAnchor(locations, last.index)

  const before = anchors[next - 1]
  // 最初の写真より前にいるか 次の写真に着いている
  const end = arrivalRange(after, halfHeight).start
  if (!before || center >= end - PHOTO_CENTER_TOLERANCE_PX) {
    return atAnchor(locations, after.index)
  }

  const from = locations[before.index]
  const to = locations[after.index]
  if (!from) return atAnchor(locations, after.index)

  // まだ前の写真に留まっている
  const start = arrivalRange(before, halfHeight).end
  if (!to || center <= start + PHOTO_CENTER_TOLERANCE_PX) return atAnchor(locations, before.index)

  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const betweenAnchors = locations.slice(before.index, after.index + 1)
  if (splitRoute(betweenAnchors).length > 1) return atAnchor(locations, before.index)
  const distance = routeLength(betweenAnchors)

  // ここからは 2 枚の間を移動中
  const span = end - start
  const t = (center - start) / span
  const distanceAtEdgePace = (SCROLL_METERS_PER_VIEWPORT * span) / (2 * halfHeight)
  // 短い区間ほど等速に近づけ 長い区間ほど緩急を付ける
  const linearWeight = distance === 0 ? 1 : Math.min(distanceAtEdgePace / distance, 1)
  // 両端の速さは等速部分で決まり 残りの距離は区間の中ほどで進む
  const smoothRatio = t * t * (3 - 2 * t)
  const ratio = linearWeight * t + (1 - linearWeight) * smoothRatio
  return {
    position: before.index + (after.index - before.index) * ratio,
    direction: interpolateDirection(from.direction, to.direction, ratio),
    estimated: true,
  }
}

/** 写真の撮影地点にちょうどいる */
function atAnchor(
  locations: readonly PostImageLocation[],
  index: number,
): RouteProgress | undefined {
  const location = locations[index]
  return location && { position: index, direction: location.direction, estimated: false }
}
