import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import { interpolateDirection } from '../route/geo'
import type { ReadingPosition, Route } from '../route/route'
import { locateRow, type RowPosition } from './locateRow'
import type { ArticlePhoto } from './matchPhotosToLocations'
import type { PhotoRow } from './photoRows'

/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200

type ArticleRoute = Route<PostImageLocation>
type LocatedPhoto = ArticlePhoto & Required<Pick<ArticlePhoto, 'location'>>
export type LocatedRow = PhotoRow<LocatedPhoto>
type BetweenRows = Extract<RowPosition<LocatedRow>, { type: 'between-rows' }>

const isLocated = (photo: ArticlePhoto): photo is LocatedPhoto => photo.location !== undefined

/** 現在地になれる写真だけを残す 撮影地点のない写真は行の高さにだけ残る */
export function toLocatedRows(rows: readonly PhotoRow<ArticlePhoto>[]): LocatedRow[] {
  return rows
    .map(row => ({ ...row, photos: row.photos.filter(isLocated) }))
    .filter(row => row.photos.length > 0)
}

const firstPhoto = ({ photos }: LocatedRow) => photos[0]
const lastPhoto = ({ photos }: LocatedRow) => photos[photos.length - 1]

/**
 * 画面中央の前後にある行から いまルートのどこを読んでいるかを求める
 * 行の中では選ばれた写真に留まり 行の間では前の行の最後の写真から次の行の最初の写真へ進む
 */
export function locate(
  route: ArticleRoute,
  rows: readonly LocatedRow[],
  viewport: Viewport,
  { preferredPhotoId }: { preferredPhotoId?: PostPhotoId } = {},
): ReadingPosition | undefined {
  const position = locateRow(rows, viewport)
  switch (position?.type) {
    case undefined:
      return undefined
    case 'before-first':
      return atPhoto(route, firstPhoto(position.row))
    case 'after-last':
      return atPhoto(route, lastPhoto(position.row))
    case 'at-row': {
      // 横に並んだ写真はスクロール位置では区別できない
      const preferred = position.row.photos.find(({ location }) => location.id === preferredPhotoId)
      return atPhoto(route, preferred ?? firstPhoto(position.row))
    }
    case 'between-rows':
      return betweenRows(route, position, viewport)
  }
}

function betweenRows(
  route: ArticleRoute,
  { previous, next, scrolledPx, scrollLengthPx }: BetweenRows,
  viewport: Viewport,
): ReadingPosition {
  const from = lastPhoto(previous)
  const to = firstPhoto(next)
  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const section = route.sectionBetween(from.location.index, to.location.index)
  if (!section.isConnected) return atPhoto(route, from)

  const viewportCount = scrollLengthPx / (viewport.bottom - viewport.top)
  const ratio = walkedRatio({
    scrolledRatio: scrolledPx / scrollLengthPx,
    metersAtEdgePace: SCROLL_METERS_PER_VIEWPORT * viewportCount,
    routeMeters: section.distanceMeters,
  })
  return {
    fractionalPhotoIndex: from.location.index + (to.location.index - from.location.index) * ratio,
    direction: interpolateDirection(
      route.photos[from.location.index]?.direction,
      route.photos[to.location.index]?.direction,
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
function atPhoto(route: ArticleRoute, { location }: LocatedPhoto): ReadingPosition {
  return {
    fractionalPhotoIndex: location.index,
    direction: route.photos[location.index]?.direction,
    source: 'photo',
  }
}
