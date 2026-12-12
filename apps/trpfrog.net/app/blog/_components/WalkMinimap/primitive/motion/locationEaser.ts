import type { PrimitiveContext } from '@ui-sdk/core'

import { createEasedValue } from '../behaviors/easedValue'
import { distanceMeters, type LatLng, latLngAt, type RouteProgress } from '../route'
import { easingFor, nearestAngle } from './ease'

/** いま地図に表示している現在地 */
type Shown = {
  position: number
  /** 向きが分からない間は最後に分かった向き */
  direction: number
  hasDirection: boolean
  estimated: boolean
}

const interpolate = (from: Shown, to: Shown, ratio: number): Shown => ({
  position: from.position + (to.position - from.position) * ratio,
  direction: from.direction + (to.direction - from.direction) * ratio,
  hasDirection: to.hasDirection,
  estimated: to.estimated,
})

/** 補完中のスクロールで少しだけ動いた */
const isSmallStep = (from: Shown, to: Shown) =>
  to.position === from.position ||
  ((from.estimated || to.estimated) && Math.abs(to.position - from.position) < 1)

/**
 * 現在地が写真から写真へ跳んだときに ルート上を ease-in-out で動かして見せる
 * 補完中のスクロールで少しずつ動くときはそのまま追う
 */
export function createLocationEaser(
  context: Pick<PrimitiveContext<unknown, object, string>, 'onDestroy'>,
  getRoute: () => readonly LatLng[],
  onChange: (current: RouteProgress | undefined) => void,
) {
  const shown = createEasedValue<Shown>(context, {
    interpolate,
    onChange: ({ position, direction, hasDirection, estimated }) =>
      onChange({ position, direction: hasDirection ? direction : undefined, estimated }),
  })

  const distanceBetween = (from: Shown, to: Shown) => {
    const start = latLngAt(getRoute(), from.position)
    const end = latLngAt(getRoute(), to.position)
    return start && end ? distanceMeters(start, end) : 0
  }

  const clear = () => {
    shown.reset()
    onChange(undefined)
  }

  const moveTo = (next: RouteProgress | undefined) => {
    if (!next) return clear()
    const from = shown.get()
    const lastDirection = from?.direction ?? 0
    const to: Shown = {
      position: next.position,
      direction:
        next.direction === undefined ? lastDirection : nearestAngle(lastDirection, next.direction),
      hasDirection: next.direction !== undefined,
      estimated: next.estimated,
    }
    // 初めて表示するときと スクロールを追うだけのときは動かして見せない
    if (!from || (!shown.isMoving() && isSmallStep(from, to))) return shown.jumpTo(to)
    shown.easeTo(to, easingFor(distanceBetween(from, to)))
  }

  return { moveTo, clear }
}
