import type { PrimitiveContext } from '@ui-sdk/core'

import { createEasedValue, type Easing } from '../behaviors/easedValue'
import { distanceMeters, type LatLng, latLngAt, type RouteProgress, shortestTurn } from '../route'

/** いま地図に表示している現在地 */
type Shown = {
  fractionalPhotoIndex: number
  /** 向きが分からない間は最後に分かった向き */
  direction: number
  hasDirection: boolean
  isInterpolated: boolean
}

const interpolate = (from: Shown, to: Shown, ratio: number): Shown => ({
  fractionalPhotoIndex:
    from.fractionalPhotoIndex + (to.fractionalPhotoIndex - from.fractionalPhotoIndex) * ratio,
  direction: from.direction + (to.direction - from.direction) * ratio,
  hasDirection: to.hasDirection,
  isInterpolated: to.isInterpolated,
})

/** 補完中のスクロールで少しだけ動いた */
const isSmallStep = (from: Shown, to: Shown) =>
  to.fractionalPhotoIndex === from.fractionalPhotoIndex ||
  ((from.isInterpolated || to.isInterpolated) &&
    Math.abs(to.fractionalPhotoIndex - from.fractionalPhotoIndex) < 1)

/**
 * 現在地が写真から写真へ跳んだときに ルート上を ease-in-out で動かして見せる
 * 補完中のスクロールで少しずつ動くときはそのまま追う
 */
export function createLocationEaser(
  context: Pick<PrimitiveContext<unknown, object, string>, 'onDestroy'>,
  {
    getRoute,
    onChange,
  }: {
    getRoute: () => readonly LatLng[]
    onChange: (progress: RouteProgress | undefined) => void
  },
) {
  const shown = createEasedValue<Shown>(context, {
    interpolate,
    onChange: ({ fractionalPhotoIndex, direction, hasDirection, isInterpolated }) =>
      onChange({
        fractionalPhotoIndex,
        direction: hasDirection ? direction : undefined,
        isInterpolated,
      }),
  })

  const distanceBetween = (from: Shown, to: Shown) => {
    const start = latLngAt(getRoute(), from.fractionalPhotoIndex)
    const end = latLngAt(getRoute(), to.fractionalPhotoIndex)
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
      fractionalPhotoIndex: next.fractionalPhotoIndex,
      direction:
        next.direction === undefined ? lastDirection : nearestAngle(lastDirection, next.direction),
      hasDirection: next.direction !== undefined,
      isInterpolated: next.isInterpolated,
    }
    // 初めて表示するときと スクロールを追うだけのときは動かして見せない
    if (!from || (!shown.isMoving() && isSmallStep(from, to))) return shown.jumpTo(to)
    shown.easeTo(to, easingFor(distanceBetween(from, to)))
  }

  return { moveTo, clear }
}

/** 緩急の強さを決める距離の目安 これより短い移動はほぼ等速になる */
const EASING_DISTANCE_METERS = 1000
const MAX_EASING_STRENGTH = 3
const MIN_DURATION_MS = 350
/** 緩急の強さが 1 増えるごとに延ばす時間 */
const EXTRA_DURATION_MS = 150

/** 距離の対数で強くするので どれだけ遠くても急に強くなりすぎない */
function easingStrength(meters: number): number {
  return Math.min(1 + Math.log10(1 + meters / EASING_DISTANCE_METERS), MAX_EASING_STRENGTH)
}

/** 遠くへ動くときほど緩急を強くし 少しだけ時間をかける */
export function easingFor(meters: number): Easing {
  const strength = easingStrength(meters)
  return { strength, durationMs: MIN_DURATION_MS + EXTRA_DURATION_MS * (strength - 1) }
}

/** from から短い向きに回って to に着く角度 戻り値は 360 度を超えたり負になったりする */
export function nearestAngle(from: number, to: number): number {
  return from + shortestTurn(from, to)
}
