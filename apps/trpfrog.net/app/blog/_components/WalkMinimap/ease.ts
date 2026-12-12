const EASING_DISTANCE_METERS = 1000
const MAX_EASING_STRENGTH = 3

/** strength が 1 なら等速 大きいほど出だしと止まり際がゆっくりになる */
export function easeInOut(t: number, strength: number): number {
  return t < 0.5 ? (2 * t) ** strength / 2 : 1 - (2 - 2 * t) ** strength / 2
}

function easingStrength(distanceMeters: number): number {
  return Math.min(1 + Math.log10(1 + distanceMeters / EASING_DISTANCE_METERS), MAX_EASING_STRENGTH)
}

/** 遠くへ動くときほど緩急を強くし 少しだけ時間をかける */
export function easingFor(distanceMeters: number): { strength: number; durationMs: number } {
  const strength = easingStrength(distanceMeters)
  return { strength, durationMs: 350 + 150 * (strength - 1) }
}

/** from から短い向きに回って to に着く角度 戻り値は 360 度を超えたり負になったりする */
export function nearestAngle(from: number, to: number): number {
  const delta = ((((to - from) % 360) + 540) % 360) - 180
  return from + delta
}
