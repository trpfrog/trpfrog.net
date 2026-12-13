import type { PostPhotoId } from '@trpfrog.net/posts'

import type { Viewport } from '../behaviors/pageScroll'
import { interpolateDirection } from '../route/geo'
import type { RoutePosition } from '../route/route'
import type { Article } from './article'
import { findPhotoIndex, firstPhotoIndex, lastPhotoIndex, type LocatedRow } from './photoRows'
import { type BetweenRows, type RowPosition, rowPositionAt } from './rowPosition'
import { walkedRatio } from './walkingPace'

/** 本文をどこまで読んだかを ルート上の位置で表したもの */
export interface ReadingPosition extends RoutePosition {
  /** 写真を読んでいるか 前後の写真の間を読んでいるか 行の間でも歩いて行けなければ photo になる */
  source: 'photo' | 'between-photos'
}

/** 画面中央の前後にある行から いまルートのどこを読んでいるかを求める */
export function readingPositionAt(
  route: Article['route'],
  rows: readonly LocatedRow[],
  viewport: Viewport,
  { preferredPhotoId }: { preferredPhotoId?: PostPhotoId } = {},
): ReadingPosition | undefined {
  const position = rowPositionAt(rows, viewport)
  return position && toReadingPosition(route, position, viewport, preferredPhotoId)
}

/** 行の中では選ばれた写真に留まり 行の間では前の行の最後の写真から次の行の最初の写真へ進む */
function toReadingPosition(
  route: Article['route'],
  position: RowPosition,
  viewport: Viewport,
  preferredPhotoId: PostPhotoId | undefined,
): ReadingPosition {
  switch (position.type) {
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
      return walkBetweenRows(route, position, viewport)
  }
}

function walkBetweenRows(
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

/** 写真の撮影地点にちょうどいる */
export function atPhoto({ photos }: Article['route'], index: number): ReadingPosition {
  return { fractionalPhotoIndex: index, direction: photos[index]?.direction, source: 'photo' }
}

/** from から to の写真まで ratio の割合だけ歩いた */
function betweenPhotos(
  { photos }: Article['route'],
  { from, to, ratio }: { from: number; to: number; ratio: number },
): ReadingPosition {
  return {
    fractionalPhotoIndex: from + (to - from) * ratio,
    direction: interpolateDirection(photos[from]?.direction, photos[to]?.direction, ratio),
    source: 'between-photos',
  }
}
