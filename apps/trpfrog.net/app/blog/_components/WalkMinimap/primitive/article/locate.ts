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
  const next = matchedPhotos.findIndex(
    photo => photoCenter(photo) >= center - PHOTO_CENTER_TOLERANCE_PX,
  )
  const after = matchedPhotos[next]
  // 最後の写真を過ぎたらそこに留まる
  if (!after) return atPhoto(locations, last.locationIndex)

  const before = matchedPhotos[next - 1]
  // 最初の写真より前にいるか 次の写真に着いている
  const end = arrivalRange(after, halfHeight).start
  if (!before || center >= end - PHOTO_CENTER_TOLERANCE_PX) {
    return atPhoto(locations, after.locationIndex)
  }

  const from = locations[before.locationIndex]
  const to = locations[after.locationIndex]
  if (!from) return atPhoto(locations, after.locationIndex)

  // まだ前の写真に留まっている
  const start = arrivalRange(before, halfHeight).end
  if (!to || center <= start + PHOTO_CENTER_TOLERANCE_PX)
    return atPhoto(locations, before.locationIndex)

  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const locationsOnTheWay = locations.slice(before.locationIndex, after.locationIndex + 1)
  if (splitRoute(locationsOnTheWay).length > 1) return atPhoto(locations, before.locationIndex)
  const distance = routeLength(locationsOnTheWay)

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
    fractionalPhotoIndex:
      before.locationIndex + (after.locationIndex - before.locationIndex) * ratio,
    direction: interpolateDirection(from.direction, to.direction, ratio),
    isInterpolated: true,
  }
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
