import type { Easing } from '../behaviors/easedValue'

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
