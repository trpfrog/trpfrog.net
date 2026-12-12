import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import { interpolateDirection } from '../route/geo'
import type { ReadingPosition, Route } from '../route/route'
import { locateRow } from './locateRow'
import type { MatchedPhoto } from './matchPhotosToLocations'
import type { PhotoRow } from './photoRows'

/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200

type ArticleRoute = Route<PostImageLocation>

const firstPhoto = ({ photos }: PhotoRow<MatchedPhoto>) => photos[0]
const lastPhoto = ({ photos }: PhotoRow<MatchedPhoto>) => photos[photos.length - 1]

/**
 * 画面中央の前後にある行から いまルートのどこを読んでいるかを求める
 * 行の中では選ばれた写真に留まり 行の間では前の行の最後の写真から次の行の最初の写真へ進む
 */
export function locate(
  route: ArticleRoute,
  rows: readonly PhotoRow<MatchedPhoto>[],
  viewport: Viewport,
  { preferredPhotoId }: { preferredPhotoId?: PostPhotoId } = {},
): ReadingPosition | undefined {
  const position = locateRow(rows, viewport)
  if (!position) return undefined
  if (position.before) return atPhoto(route, firstPhoto(position.before))
  if (position.after) return atPhoto(route, lastPhoto(position.after))
  if (position.row) {
    // 横に並んだ写真はスクロール位置では区別できない
    const preferred = position.row.photos.find(photo => photo.id === preferredPhotoId)
    return atPhoto(route, preferred ?? firstPhoto(position.row))
  }

  const previous = lastPhoto(position.previous)
  const next = firstPhoto(position.next)
  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const section = route.sectionBetween(previous.locationIndex, next.locationIndex)
  if (!section.isConnected) return atPhoto(route, previous)

  const viewportHeight = viewport.bottom - viewport.top
  const viewportCount = position.scrollLengthPx / viewportHeight
  const ratio = walkedRatio({
    scrolledRatio: position.scrolledPx / position.scrollLengthPx,
    metersAtEdgePace: SCROLL_METERS_PER_VIEWPORT * viewportCount,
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
  scrolledRatio,
  metersAtEdgePace,
  routeMeters,
}: {
  scrolledRatio: number
  metersAtEdgePace: number
  routeMeters: number
}): number {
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
