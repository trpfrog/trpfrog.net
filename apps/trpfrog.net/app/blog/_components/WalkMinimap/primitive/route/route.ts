import { distanceMeters, interpolate, type LatLng } from './geo'

/** これより離れた 2 枚の間は電車や別の日の写真とみなして補完しない */
const MAX_INTERPOLATION_METERS = 3000

/** 本文をどこまで読んだかを ルート上の進み具合で表す */
export interface RouteProgress {
  /** locations の添字に補完の割合を足したもの */
  progress: number
  direction?: number
  /** 画像の位置そのものではなく前後から推定した */
  estimated: boolean
}

export interface CurrentLocation extends RouteProgress, LatLng {}

const isLinked = (a: LatLng, b: LatLng) => distanceMeters(a, b) <= MAX_INTERPOLATION_METERS

export const isSameRoute = (a: readonly LatLng[], b: readonly LatLng[]) =>
  a.length === b.length && a.every((p, i) => p.lat === b[i]?.lat && p.lng === b[i]?.lng)

/** ルートの線を補完できる区間ごとに分ける */
export function splitRoute(locations: readonly LatLng[]): LatLng[][] {
  const segments: LatLng[][] = []
  locations.forEach((location, i) => {
    const previous = locations[i - 1]
    if (previous && isLinked(previous, location)) segments.at(-1)?.push(location)
    else segments.push([location])
  })
  return segments
}

/** 各地点までに歩いた距離 補完しない区間は足さない */
export function cumulativeDistances(locations: readonly LatLng[]): number[] {
  let total = 0
  return locations.map((location, i) => {
    const previous = locations[i - 1]
    if (previous && isLinked(previous, location)) total += distanceMeters(previous, location)
    return total
  })
}

/** 進み具合に応じて 歩いた距離を地点の間で按分する */
export function distanceAt(distances: readonly number[], progress: number): number {
  const i = Math.floor(progress)
  const from = distances[i] ?? distances.at(-1) ?? 0
  const to = distances[i + 1] ?? from
  return from + (to - from) * (progress - i)
}

/** ルート上の進み具合を位置に直す 地点の間は直線で結ぶ */
export function positionAt(locations: readonly LatLng[], progress: number): LatLng | undefined {
  const clamped = Math.min(Math.max(progress, 0), locations.length - 1)
  const i = Math.floor(clamped)
  const from = locations[i]
  const to = locations[i + 1]
  if (!from) return undefined
  return to ? interpolate(from, to, clamped - i) : from
}
