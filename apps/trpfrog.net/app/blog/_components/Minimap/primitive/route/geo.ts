export interface LatLng {
  lat: number
  lng: number
}

/** 同じ地点か */
export const isSamePlace = (a: LatLng, b: LatLng) => a.lat === b.lat && a.lng === b.lng

const EARTH_RADIUS_METERS = 6_371_000
const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** 地球を球とみなした 2 点間の距離 (ハバーサインの公式) */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h))
}

/** from から to へ近い方に回る角度 -180 度から 180 度 */
export function shortestTurn(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180
}

/** 方角を近い向きへ回りながら補間する どちらかが分からなければ分からないままにする */
export function interpolateDirection(
  a: number | undefined,
  b: number | undefined,
  t: number,
): number | undefined {
  if (a === undefined || b === undefined) return undefined
  return (a + shortestTurn(a, b) * t + 360) % 360
}

/** 徒歩の範囲なら平面とみなして線形補間で足りる */
export function interpolate(a: LatLng, b: LatLng, t: number): LatLng {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }
}
