import type { PostImageLocation } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import { interpolateDirection, routeLength, type RouteProgress, splitRoute } from '../route'
import type { MatchedPhoto } from './matchPhotosToLocations'

/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200
/** スクロール位置の端数で写真に着いたり離れたりしないための余裕 */
const PHOTO_CENTER_TOLERANCE_PX = 1

const photoCenter = ({ top, bottom }: MatchedPhoto) => (top + bottom) / 2

/** この写真だけが画面に全部映っている間の画面中央の範囲 その間は撮影地点に留まる */
function arrivalRange(photo: MatchedPhoto, halfHeight: number) {
  const center = photoCenter(photo)
  const start = Math.max(photo.bottom - halfHeight, photo.previousPhotoBottom + halfHeight)
  const end = Math.min(photo.top + halfHeight, photo.nextPhotoTop - halfHeight)
  // 地図の点を押して写真を画面中央に寄せたときも撮影地点に着くようにする
  return start <= end
    ? { start: Math.min(start, center), end: Math.max(end, center) }
    : { start: center, end: center }
}

/** 画面中央の前後にある写真から いまルートのどこにいるかを求める */
export function locate(
  locations: readonly PostImageLocation[],
  matchedPhotos: readonly MatchedPhoto[],
  viewport: Viewport,
): RouteProgress | undefined {
  const last = matchedPhotos.at(-1)
  if (!last) return undefined

  const center = (viewport.top + viewport.bottom) / 2
  const halfHeight = (viewport.bottom - viewport.top) / 2
  // 画面中央より下にある最初の写真を次の目的地にする
  const nextOrder = matchedPhotos.findIndex(
    photo => photoCenter(photo) >= center - PHOTO_CENTER_TOLERANCE_PX,
  )
  const next = matchedPhotos[nextOrder]
  const previous = matchedPhotos[nextOrder - 1]

  // 最後の写真を過ぎたらそこに留まる
  if (!next) return atPhoto(locations, last.locationIndex)

  // 最初の写真より前にいるか 次の写真に着いている
  const arrivalAtNext = arrivalRange(next, halfHeight).start
  if (!previous || center >= arrivalAtNext - PHOTO_CENTER_TOLERANCE_PX) {
    return atPhoto(locations, next.locationIndex)
  }

  const from = locations[previous.locationIndex]
  const to = locations[next.locationIndex]
  if (!from) return atPhoto(locations, next.locationIndex)

  // まだ前の写真に留まっている
  const departureFromPrevious = arrivalRange(previous, halfHeight).end
  if (!to || center <= departureFromPrevious + PHOTO_CENTER_TOLERANCE_PX) {
    return atPhoto(locations, previous.locationIndex)
  }

  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const locationsOnTheWay = locations.slice(previous.locationIndex, next.locationIndex + 1)
  if (splitRoute(locationsOnTheWay).length > 1) return atPhoto(locations, previous.locationIndex)

  // ここからは 2 枚の間を移動中
  const ratio = walkedRatio({
    scrolledPx: center - departureFromPrevious,
    scrollLengthPx: arrivalAtNext - departureFromPrevious,
    viewportHeightPx: 2 * halfHeight,
    routeMeters: routeLength(locationsOnTheWay),
  })
  return {
    fractionalPhotoIndex:
      previous.locationIndex + (next.locationIndex - previous.locationIndex) * ratio,
    direction: interpolateDirection(from.direction, to.direction, ratio),
    isInterpolated: true,
  }
}

/** 2 枚の間をスクロールした量から 道のりの何割を歩いたことにするかを求める */
function walkedRatio({
  scrolledPx,
  scrollLengthPx,
  viewportHeightPx,
  routeMeters,
}: {
  scrolledPx: number
  scrollLengthPx: number
  viewportHeightPx: number
  routeMeters: number
}): number {
  const scrolledRatio = scrolledPx / scrollLengthPx
  const metersAtEdgePace = (SCROLL_METERS_PER_VIEWPORT * scrollLengthPx) / viewportHeightPx
  // 短い区間ほど等速に近づけ 長い区間ほど緩急を付ける
  const linearWeight = routeMeters === 0 ? 1 : Math.min(metersAtEdgePace / routeMeters, 1)
  // 両端の速さは等速部分で決まり 残りの距離は区間の中ほどで進む
  const smoothRatio = scrolledRatio * scrolledRatio * (3 - 2 * scrolledRatio)
  return linearWeight * scrolledRatio + (1 - linearWeight) * smoothRatio
}

/** 写真の撮影地点にちょうどいる */
function atPhoto(
  locations: readonly PostImageLocation[],
  index: number,
): RouteProgress | undefined {
  const location = locations[index]
  return (
    location && {
      fractionalPhotoIndex: index,
      direction: location.direction,
      isInterpolated: false,
    }
  )
}
