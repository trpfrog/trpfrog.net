import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import { interpolateDirection } from '../route/geo'
import type { ReadingPosition, Route } from '../route/route'
import type { MatchedPhoto } from './matchPhotosToLocations'

/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200
/** スクロール位置の端数で写真に着いたり離れたりしないための余裕 */
const PHOTO_CENTER_TOLERANCE_PX = 1

type ArticleRoute = Route<PostImageLocation>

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

/** 画面中央の前後にある写真から いまルートのどこを読んでいるかを求める */
export function locate(
  route: ArticleRoute,
  matchedPhotos: readonly MatchedPhoto[],
  viewport: Viewport,
  { preferredPhotoId }: { preferredPhotoId?: PostPhotoId } = {},
): ReadingPosition | undefined {
  const center = (viewport.top + viewport.bottom) / 2
  // 横に並んだ写真はスクロール位置では区別できないので 読者が選んだ写真を優先する
  const preferred = matchedPhotos.find(
    photo =>
      photo.id === preferredPhotoId &&
      Math.abs(photoCenter(photo) - center) <= PHOTO_CENTER_TOLERANCE_PX,
  )
  if (preferred) return atPhoto(route, preferred)

  const { previous, next } = findSurroundingPhotos(matchedPhotos, center)
  if (previous && next) return locateBetween(route, previous, next, viewport)
  // 最初の写真より前と 最後の写真より後では その写真に留まる
  const only = next ?? previous
  return only && atPhoto(route, only)
}

/** 画面中央を挟む 2 枚 ちょうど中央にある写真は next にする */
function findSurroundingPhotos(matchedPhotos: readonly MatchedPhoto[], center: number) {
  const nextIndex = matchedPhotos.findIndex(
    photo => photoCenter(photo) >= center - PHOTO_CENTER_TOLERANCE_PX,
  )
  return nextIndex < 0
    ? { previous: matchedPhotos.at(-1), next: undefined }
    : { previous: matchedPhotos[nextIndex - 1], next: matchedPhotos[nextIndex] }
}

/** 2 枚のどちらかに留まっているか その間のどこまで進んだかを求める */
function locateBetween(
  route: ArticleRoute,
  previous: MatchedPhoto,
  next: MatchedPhoto,
  viewport: Viewport,
): ReadingPosition {
  const center = (viewport.top + viewport.bottom) / 2
  const viewportHeightPx = viewport.bottom - viewport.top
  const departure = arrivalRange(previous, viewportHeightPx / 2).end
  const arrival = arrivalRange(next, viewportHeightPx / 2).start

  const hasArrived = center >= arrival - PHOTO_CENTER_TOLERANCE_PX
  if (hasArrived) return atPhoto(route, next)
  const hasDeparted = center > departure + PHOTO_CENTER_TOLERANCE_PX
  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const section = route.sectionBetween(previous.locationIndex, next.locationIndex)
  if (!hasDeparted || !section.isConnected) return atPhoto(route, previous)

  const ratio = walkedRatio({
    scrolledPx: center - departure,
    scrollLengthPx: arrival - departure,
    viewportHeightPx,
    routeMeters: section.distanceMeters,
  })
  return {
    fractionalPhotoIndex:
      previous.locationIndex + (next.locationIndex - previous.locationIndex) * ratio,
    direction: interpolateDirection(
      route.photos[previous.locationIndex]?.direction,
      route.photos[next.locationIndex]?.direction,
      ratio,
    ),
    source: 'between-photos',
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
function atPhoto(route: ArticleRoute, { locationIndex }: MatchedPhoto): ReadingPosition {
  return {
    fractionalPhotoIndex: locationIndex,
    direction: route.photos[locationIndex]?.direction,
    source: 'photo',
  }
}
