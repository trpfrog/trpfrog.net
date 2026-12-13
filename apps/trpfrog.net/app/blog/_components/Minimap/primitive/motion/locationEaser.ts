import type { PrimitiveContext } from '@ui-sdk/core'

import type { ReadingPosition } from '../article/readingPosition'
import { createEasedValue } from '../behaviors/easedValue'
import type { Route, RoutePosition } from '../route/route'
import { decideLocationMove } from './locationMove'
import {
  interpolateShownPosition,
  type ShownPosition,
  toRoutePosition,
  toShownPosition,
} from './shownPosition'

/** 読書位置が変わるたびに 地図に見せる位置をそこまで動かす */
export function createLocationEaser(
  context: Pick<PrimitiveContext<unknown, object, string>, 'onDestroy'>,
  {
    getRoute,
    onChange,
  }: {
    getRoute: () => Route
    onChange: (position: RoutePosition | undefined) => void
  },
) {
  const shown = createEasedValue<ShownPosition>(context, {
    interpolate: interpolateShownPosition,
    onChange: position => onChange(toRoutePosition(position)),
  })

  const clear = () => {
    shown.reset()
    onChange(undefined)
  }

  const moveTo = (reading: ReadingPosition | undefined) => {
    if (!reading) return clear()
    const from = shown.get()
    const to = toShownPosition(reading, from)
    const move = decideLocationMove(getRoute(), { from, to, isMoving: shown.isMoving() })
    if (move.type === 'jump') shown.jumpTo(to)
    else shown.easeTo(to, move.easing)
  }

  return { moveTo, clear }
}
