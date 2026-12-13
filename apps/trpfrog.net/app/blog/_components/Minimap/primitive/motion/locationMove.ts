import { isConnected, type RoutePosition } from '../../lib/route/route'
import type { ReadingChange } from '../article/articlePhotos'
import type { Easing } from '../behaviors/easedValue'
import { easingFor } from './locationEasing'

/** 一度に移すか 途中を見せながら動かすか */
export type LocationMove = { type: 'jump' } | { type: 'ease'; easing: Easing }

/**
 * スクロールで動くときはそのまま追い 離れた場所へ移るときだけ途中を見せる
 * つながっていない場所へは 途中を見せずに移る
 */
export function decideLocationMove({
  from,
  to,
  change,
  isMoving,
}: {
  /** まだ何も見せていなければ undefined */
  from: RoutePosition | undefined
  to: RoutePosition
  change: ReadingChange
  isMoving: boolean
}): LocationMove {
  if (!from || from.type !== 'on-route' || to.type !== 'on-route') return { type: 'jump' }
  if (!isConnected(from, to) || (change === 'scroll' && !isMoving)) return { type: 'jump' }
  const distanceMeters = Math.abs(from.distanceMeters - to.distanceMeters)
  const isSamePosition = distanceMeters === 0 && from.direction === to.direction
  return isSamePosition ? { type: 'jump' } : { type: 'ease', easing: easingFor(distanceMeters) }
}
