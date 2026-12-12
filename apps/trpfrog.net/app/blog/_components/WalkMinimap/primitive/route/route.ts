import { distanceMeters, interpolate, type LatLng } from './geo'

/** これより離れた 2 枚の間は電車や別の日の写真とみなして補完しない */
const MAX_INTERPOLATION_METERS = 3000

/** 本文をどこまで読んだかを ルート上の進み具合で表す */
export interface RouteProgress {
  /** 何枚目の写真か 12.3 なら添字 12 から 13 の写真へ 3 割進んだところ */
  fractionalPhotoIndex: number
  direction?: number
  /** 写真の撮影地点そのものではなく 前後の写真の間を補って出した */
  isInterpolated: boolean
}

export interface CurrentLocation extends RouteProgress, LatLng {}

/** 歩いてつながっているとみなせる距離か */
const isLinked = (a: LatLng, b: LatLng) => distanceMeters(a, b) <= MAX_INTERPOLATION_METERS

/** 配列が作り直されただけなら同じルートとみなす */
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

/** ルートの線に沿った長さ (メートル) */
export function routeLength(locations: readonly LatLng[]): number {
  return locations
    .slice(1)
    .reduce((total, location, i) => total + distanceMeters(locations[i], location), 0)
}

/** 地点の間は直線で結ぶ */
export function latLngAt(
  locations: readonly LatLng[],
  fractionalPhotoIndex: number,
): LatLng | undefined {
  // 整数部分が通り過ぎた写真の添字 小数部分が次の写真までの割合
  const clamped = Math.min(Math.max(fractionalPhotoIndex, 0), locations.length - 1)
  const i = Math.floor(clamped)
  const from = locations[i]
  const to = locations[i + 1]
  if (!from) return undefined
  return to ? interpolate(from, to, clamped - i) : from
}
