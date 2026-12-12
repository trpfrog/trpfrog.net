import type { PostImageLocation } from '@trpfrog.net/posts'

import { interpolateDirection } from '../route/geo'
import { cumulativeDistances, type RouteProgress, splitRoute } from '../route/route'
import type { ImageAnchor } from './photoAnchors'

const SCROLL_METERS_PER_VIEWPORT = 200
const PHOTO_CENTER_TOLERANCE_PX = 1

export interface Viewport {
  top: number
  bottom: number
}

const anchorCenter = ({ top, bottom }: ImageAnchor) => (top + bottom) / 2

function arrivalRange(anchor: ImageAnchor, halfHeight: number) {
  const center = anchorCenter(anchor)
  const start = Math.max(anchor.bottom - halfHeight, anchor.previousPhotoBottom + halfHeight)
  const end = Math.min(anchor.top + halfHeight, anchor.nextPhotoTop - halfHeight)
  // 地図の点を押して写真を画面中央に寄せたときも撮影地点に着くようにする
  return start <= end
    ? { start: Math.min(start, center), end: Math.max(end, center) }
    : { start: center, end: center }
}

export function locate(
  locations: readonly PostImageLocation[],
  anchors: readonly ImageAnchor[],
  viewport: Viewport,
): RouteProgress | undefined {
  const last = anchors.at(-1)
  if (!last) return undefined

  const center = (viewport.top + viewport.bottom) / 2
  const halfHeight = (viewport.bottom - viewport.top) / 2
  const next = anchors.findIndex(
    anchor => anchorCenter(anchor) >= center - PHOTO_CENTER_TOLERANCE_PX,
  )
  const after = anchors[next]
  if (!after) return atAnchor(locations, last.index)

  const before = anchors[next - 1]
  const end = arrivalRange(after, halfHeight).start
  if (!before || center >= end - PHOTO_CENTER_TOLERANCE_PX) {
    return atAnchor(locations, after.index)
  }

  const from = locations[before.index]
  const to = locations[after.index]
  if (!from) return atAnchor(locations, after.index)

  const start = arrivalRange(before, halfHeight).end
  if (!to || center <= start + PHOTO_CENTER_TOLERANCE_PX) return atAnchor(locations, before.index)

  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const segments = splitRoute(locations.slice(before.index, after.index + 1))
  if (segments.length > 1) return atAnchor(locations, before.index)
  const distance = cumulativeDistances(segments.flat()).at(-1) ?? 0

  const span = end - start
  const t = (center - start) / span
  const distanceAtEdgePace = (SCROLL_METERS_PER_VIEWPORT * span) / (2 * halfHeight)
  const linearWeight = distance === 0 ? 1 : Math.min(distanceAtEdgePace / distance, 1)
  // 両端の速さは等速部分で決まり 残りの距離は区間の中ほどで進む
  const smoothProgress = t * t * (3 - 2 * t)
  const progress = linearWeight * t + (1 - linearWeight) * smoothProgress
  return {
    progress: before.index + (after.index - before.index) * progress,
    direction: interpolateDirection(from.direction, to.direction, progress),
    estimated: true,
  }
}

function atAnchor(
  locations: readonly PostImageLocation[],
  index: number,
): RouteProgress | undefined {
  const location = locations[index]
  return location && { progress: index, direction: location.direction, estimated: false }
}
