import { shortestTurn } from '../../lib/route/geo'
import { isConnected, type RoutePosition } from '../../lib/route/route'

/** 地図に見せている位置 */
export interface ShownPosition {
  position: RoutePosition
  /** 向きが分からない間は最後に分かった向き 回り続けると 360 度を超えたり負になったりする */
  direction: number
}

/** 読んでいる位置を 直前の向きから近い方へ回って着く位置にする */
export function toShownPosition(
  position: RoutePosition,
  previous: ShownPosition | undefined,
): ShownPosition {
  const last = previous?.direction ?? 0
  const { direction } = position
  return {
    position,
    direction: direction === undefined ? last : last + shortestTurn(last, direction),
  }
}

/** つながった区間の道のりに沿って補間する 一番近い写真は着く先のものにする */
export function interpolateShownPosition(
  from: ShownPosition,
  to: ShownPosition,
  ratio: number,
): ShownPosition {
  const mix = (a: number, b: number) => a + (b - a) * ratio
  const isWalked = isConnected(from.position, to.position) && ratio < 1
  if (!isWalked || from.position.type !== 'on-route' || to.position.type !== 'on-route') return to
  return {
    position: {
      ...to.position,
      distanceMeters: mix(from.position.distanceMeters, to.position.distanceMeters),
    },
    direction: mix(from.direction, to.direction),
  }
}

/** 分からない向きは分からないまま渡す */
export const toRoutePosition = ({ position, direction }: ShownPosition): RoutePosition => ({
  ...position,
  direction: position.direction === undefined ? undefined : direction,
})
