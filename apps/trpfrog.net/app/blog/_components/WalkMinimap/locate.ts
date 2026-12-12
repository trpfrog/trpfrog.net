import type { PostImageLocation } from '@trpfrog.net/posts'

import { distanceMeters, interpolate, interpolateDirection, type LatLng } from './geo'

/** これより離れた 2 枚の間は電車や別の日の写真とみなして補完しない */
const MAX_INTERPOLATION_METERS = 3000
const SCROLL_METERS_PER_VIEWPORT = 200
const PHOTO_CENTER_TOLERANCE_PX = 1

/** 本文中の画像の位置 ページ全体の座標で持つ */
export interface ImageAnchor {
  /** locations の添字 */
  index: number
  top: number
  bottom: number
  previousPhotoBottom: number
  nextPhotoTop: number
}

export interface Viewport {
  top: number
  bottom: number
}

/** 本文をどこまで読んだかを ルート上の進み具合で表す */
export interface RouteProgress {
  /** locations の添字に補完の割合を足したもの */
  progress: number
  direction?: number
  /** 画像の位置そのものではなく前後から推定した */
  estimated: boolean
}

export interface CurrentLocation extends RouteProgress, LatLng {}

const isLinked = (a: LatLng, b: LatLng) => distanceMeters(a, b) <= MAX_INTERPOLATION_METERS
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

export const isSameRoute = (a: readonly LatLng[], b: readonly LatLng[]) =>
  a.length === b.length && a.every((p, i) => p.lat === b[i]?.lat && p.lng === b[i]?.lng)

/** ルートの線を補完できる区間ごとに分ける */
export function splitRoute(locations: readonly LatLng[]): LatLng[][] {
  const segments: LatLng[][] = []
  locations.forEach((location, i) => {
    const previous = locations[i - 1]
    if (previous && isLinked(previous, location)) segments.at(-1)?.push(location)
    else segments.push([location])
  })
  return segments
}

/** 各地点までに歩いた距離 補完しない区間は足さない */
export function cumulativeDistances(locations: readonly LatLng[]): number[] {
  let total = 0
  return locations.map((location, i) => {
    const previous = locations[i - 1]
    if (previous && isLinked(previous, location)) total += distanceMeters(previous, location)
    return total
  })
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

/** 本文の画像を記事内の順に地点と対応づける 同じ画像が 2 回出てきても順に割り当てる */
export function matchAnchors(
  locations: readonly PostImageLocation[],
  page: number | 'all',
  photos: readonly { key: string; top: number; bottom: number }[],
): ImageAnchor[] {
  let cursor = page === 'all' ? 0 : locations.findIndex(l => l.page === page)
  if (cursor < 0) return []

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
    cursor = index + 1
  }
  return anchors
}

/** 進み具合に応じて 歩いた距離を地点の間で按分する */
export function distanceAt(distances: readonly number[], progress: number): number {
  const i = Math.floor(progress)
  const from = distances[i] ?? distances.at(-1) ?? 0
  const to = distances[i + 1] ?? from
  return from + (to - from) * (progress - i)
}

/** ルート上の進み具合を位置に直す 地点の間は直線で結ぶ */
export function positionAt(locations: readonly LatLng[], progress: number): LatLng | undefined {
  const clamped = Math.min(Math.max(progress, 0), locations.length - 1)
  const i = Math.floor(clamped)
  const from = locations[i]
  const to = locations[i + 1]
  if (!from) return undefined
  return to ? interpolate(from, to, clamped - i) : from
}
