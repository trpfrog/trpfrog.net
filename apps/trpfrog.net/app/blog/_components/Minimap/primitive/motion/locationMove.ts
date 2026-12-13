import type { Easing } from '../behaviors/easedValue'
import type { Route } from '../route/route'
import { easingFor } from './locationEasing'
import type { ShownPosition } from './shownPosition'

/** 一度に移すか 途中を見せながら動かすか */
export type LocationMove = { type: 'jump' } | { type: 'ease'; easing: Easing }

/**
 * スクロールで少しずつ動くときはそのまま追い 写真から写真へ跳んだときだけ途中を見せる
 * 歩いていない区間を挟むときは 途中を見せずに移る
 */
export function decideLocationMove(
  route: Pick<Route, 'sectionBetween'>,
  {
    from,
    to,
    isMoving,
  }: {
    /** まだ何も見せていなければ undefined */
    from: ShownPosition | undefined
    to: ShownPosition
    isMoving: boolean
  },
): LocationMove {
  if (!from) return { type: 'jump' }
  if (!isMoving && isSmallStep(from, to)) return { type: 'jump' }
  const section = route.sectionBetween(from.fractionalPhotoIndex, to.fractionalPhotoIndex)
  if (!section.isConnected) return { type: 'jump' }
  return { type: 'ease', easing: easingFor(section.distanceMeters) }
}

/** 写真の間を読んでいるスクロールで少しだけ動いた */
const isSmallStep = (from: ShownPosition, to: ShownPosition) =>
  to.fractionalPhotoIndex === from.fractionalPhotoIndex ||
  ((from.source === 'between-photos' || to.source === 'between-photos') &&
    Math.abs(to.fractionalPhotoIndex - from.fractionalPhotoIndex) < 1)
