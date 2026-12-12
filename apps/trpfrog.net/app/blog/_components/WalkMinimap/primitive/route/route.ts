import { distanceMeters, interpolate, type LatLng } from './geo'

/** これより離れた 2 枚の間は電車や別の日の写真とみなして補完しない */
const MAX_INTERPOLATION_METERS = 3000

/** 本文をどこまで読んだかを表す ルート上の目標位置 */
export interface ReadingPosition {
  /** 何枚目の写真か 12.3 なら添字 12 から 13 の写真へ 3 割進んだところ */
  fractionalPhotoIndex: number
  direction?: number
  /** 写真の撮影地点か 前後の写真の間を補って出した場所か */
  source: 'photo' | 'between-photos'
}

/** いま見せている位置 目標位置へ動いている途中のこともある */
export interface DisplayedPosition {
  fractionalPhotoIndex: number
  direction?: number
}

export interface CurrentLocation extends DisplayedPosition, LatLng {}

/** ルート上の 2 点の間 */
interface RouteSection {
  /** ルートの線に沿った長さ */
  distanceMeters: number
  /** 途中に歩いていない区間がない */
  isConnected: boolean
}

export type Route<Photo extends LatLng = LatLng> = ReturnType<typeof createRoute<Photo>>

/** 写真の撮影地点を順に結んだ徒歩ルート どこを歩いたとみなすかはここだけで決める */
export function createRoute<Photo extends LatLng>(photos: readonly Photo[]) {
  const legs = photos.slice(1).map((photo, i) => {
    const meters = distanceMeters(photos[i], photo)
    return { meters, isWalked: meters <= MAX_INTERPOLATION_METERS }
  })

  const metersFromStart = (fractionalPhotoIndex: number) =>
    legs.reduce((total, { meters }, i) => total + meters * clamp(fractionalPhotoIndex - i, 0, 1), 0)

  /** 写真の間は直線で結ぶ */
  const latLngAt = (fractionalPhotoIndex: number): LatLng | undefined => {
    const index = clamp(fractionalPhotoIndex, 0, photos.length - 1)
    const from = photos[Math.floor(index)]
    const to = photos[Math.ceil(index)]
    return from && to && interpolate(from, to, index % 1)
  }

  return {
    photos,
    /** 歩いていない区間で分けた線 */
    segments: photos.reduce<Photo[][]>((segments, photo, i) => {
      const isContinued = legs[i - 1]?.isWalked ?? false
      if (isContinued) segments.at(-1)?.push(photo)
      else segments.push([photo])
      return segments
    }, []),
    /** 向きは問わない */
    sectionBetween: (a: number, b: number): RouteSection => {
      const [start, end] = a < b ? [a, b] : [b, a]
      return {
        distanceMeters: metersFromStart(end) - metersFromStart(start),
        isConnected: legs.every(({ isWalked }, i) => isWalked || end <= i || i + 1 <= start),
      }
    },
    /** 位置を 地図の座標と一番近い写真に直す */
    resolve: (
      position: DisplayedPosition,
    ): { location: CurrentLocation; nearestPhoto: Photo } | undefined => {
      const latLng = latLngAt(position.fractionalPhotoIndex)
      const nearestPhoto = photos[Math.round(position.fractionalPhotoIndex)]
      return latLng && nearestPhoto && { location: { ...latLng, ...position }, nearestPhoto }
    },
    /** 配列が作り直されただけなら同じルートとみなす */
    isSameAs: (others: readonly LatLng[]) =>
      photos.length === others.length &&
      photos.every(({ lat, lng }, i) => lat === others[i]?.lat && lng === others[i]?.lng),
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
