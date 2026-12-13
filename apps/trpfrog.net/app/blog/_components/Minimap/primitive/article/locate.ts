import type { PostPhotoId } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import type { Article } from './article'
import { findPhotoIndex, firstPhotoIndex, lastPhotoIndex, type LocatedRow } from './locatedRow'
import { locateRow, type RowPosition } from './locateRow'
import { atPhoto, betweenPhotos, type ReadingPosition } from './readingPosition'
import { walkedRatio } from './walkingPace'

type BetweenRows = Extract<RowPosition<LocatedRow>, { type: 'between-rows' }>

/**
 * 画面中央の前後にある行から いまルートのどこを読んでいるかを求める
 * 行の中では選ばれた写真に留まり 行の間では前の行の最後の写真から次の行の最初の写真へ進む
 */
export function locate(
  route: Article['route'],
  rows: readonly LocatedRow[],
  viewport: Viewport,
  { preferredPhotoId }: { preferredPhotoId?: PostPhotoId } = {},
): ReadingPosition | undefined {
  const position = locateRow(rows, viewport)
  switch (position?.type) {
    case undefined:
      return undefined
    case 'before-first':
      return atPhoto(route, firstPhotoIndex(position.row))
    case 'after-last':
      return atPhoto(route, lastPhotoIndex(position.row))
    case 'at-row':
      // 横に並んだ写真はスクロール位置では区別できない
      return atPhoto(
        route,
        findPhotoIndex(position.row, preferredPhotoId) ?? firstPhotoIndex(position.row),
      )
    case 'between-rows':
      return locateBetweenRows(route, position, viewport)
  }
}

function locateBetweenRows(
  route: Article['route'],
  { previous, next, scrolledPx, scrollLengthPx }: BetweenRows,
  viewport: Viewport,
): ReadingPosition {
  const from = lastPhotoIndex(previous)
  const to = firstPhotoIndex(next)
  // 本文に見つからない写真が間にあっても ルートの線に沿って進める
  const section = route.sectionBetween(from, to)
  if (!section.isConnected) return atPhoto(route, from)

  const ratio = walkedRatio({
    scrolledPx,
    scrollLengthPx,
    viewportHeightPx: viewport.bottom - viewport.top,
    routeMeters: section.distanceMeters,
  })
  return betweenPhotos(route, { from, to, ratio })
}
