import type { PrimitiveContext } from '@ui-sdk/core'

import type { RoutePosition } from '../../lib/route/route'
import type { ReadingChange } from '../article/articlePhotos'
import { createEasedValue } from '../behaviors/easedValue'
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
  { onChange }: { onChange: (position: RoutePosition | undefined) => void },
) {
  const shown = createEasedValue<ShownPosition>(context, {
    interpolate: interpolateShownPosition,
    onChange: position => onChange(toRoutePosition(position)),
  })

  const clear = () => {
    shown.reset()
    onChange(undefined)
  }

  const moveTo = (position: RoutePosition | undefined, change: ReadingChange) => {
    if (!position) return clear()
    const from = shown.get()
    const to = toShownPosition(position, from)
    const move = decideLocationMove({
      from: from?.position,
      to: position,
      change,
      isMoving: shown.isMoving(),
    })
    if (move.type === 'jump') shown.jumpTo(to)
    else shown.easeTo(to, move.easing)
  }

  return { moveTo, clear }
}
