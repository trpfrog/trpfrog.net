import { distanceMeters, interpolate, interpolateDirection, isSamePlace, type LatLng } from './geo'

/** 撮影地点 */
export interface RoutePhoto extends LatLng {
  /** 真北から時計回りの度数 */
  direction?: number
  /** exclude はルートに含めず break は一つ前の地点とつながない */
  route?: 'exclude' | 'break'
}

interface PositionOnMap {
  nearestPhotoIndex: number
  /** 分からなければ undefined */
  direction?: number
}

/** つながったルートの上にいる distanceMeters はその区間の始点から道なりに測る */
export interface OnRoutePosition extends PositionOnMap {
  type: 'on-route'
  segment: number
  distanceMeters: number
}

/** ルートに含めない写真の撮影地点にいる */
interface OffRoutePosition extends PositionOnMap {
  type: 'off-route'
}

export type RoutePosition = OnRoutePosition | OffRoutePosition

/** 位置に地図の座標を付けたもの */
export type RouteLocation = RoutePosition & LatLng

/** 途中の場所を見せながら行き来できるか */
export const isConnected = (a: RoutePosition, b: RoutePosition) =>
  a.type === 'on-route' && b.type === 'on-route' && a.segment === b.segment

export type Route<Photo extends RoutePhoto = RoutePhoto> = ReturnType<typeof createRoute<Photo>>

/** ルートに含まれる写真が どの区間の何 m のところにあるか */
interface RouteStop {
  index: number
  segment: number
  distanceMeters: number
}

interface PhotoStop<Photo> extends RouteStop {
  photo: Photo
}

/** 写真の撮影地点を順に結んだ徒歩ルート どの地点をつなぐかはここだけで決める */
export function createRoute<Photo extends RoutePhoto>(photos: readonly Photo[]) {
  const segments: PhotoStop<Photo>[][] = []
  for (const [index, photo] of photos.entries()) {
    if (photo.route === 'exclude') continue
    const previous = segments.at(-1)?.at(-1)
    if (previous && photo.route !== 'break') {
      segments[previous.segment].push({
        index,
        photo,
        segment: previous.segment,
        distanceMeters: previous.distanceMeters + distanceMeters(previous.photo, photo),
      })
    } else {
      segments.push([{ index, photo, segment: segments.length, distanceMeters: 0 }])
    }
  }
  const stops = new Map(segments.flat().map(stop => [stop.index, stop]))

  /** ルートに含まれない写真なら undefined */
  const stopAt = (photoIndex: number) => stops.get(photoIndex)

  return {
    photos,
    stopAt,
    /** つながった区間ごとの撮影地点 */
    segments: segments.map(segment => segment.map(({ photo }) => photo)),

    atPhoto: (index: number): RoutePosition => {
      const stop = stopAt(index)
      const position = { nearestPhotoIndex: index, direction: photos[index]?.direction }
      return stop
        ? {
            type: 'on-route',
            segment: stop.segment,
            distanceMeters: stop.distanceMeters,
            ...position,
          }
        : { type: 'off-route', ...position }
    },

    /** from の写真から to の写真へ歩く途中の位置 */
    between: (
      from: RouteStop,
      to: RouteStop,
      { distanceMeters, progress }: { distanceMeters: number; progress: number },
    ): OnRoutePosition => {
      const passed = segments[from.segment].filter(
        ({ index }) => from.index <= index && index <= to.index,
      )
      const { previous, next, ratio } =
        from.distanceMeters === to.distanceMeters
          ? // 同じ場所で撮った写真は距離で区別できないので 読み進めた割合で順に向きを変える
            findLegByProgress(passed, progress)
          : findLeg(passed, distanceMeters)
      return {
        type: 'on-route',
        segment: from.segment,
        distanceMeters,
        nearestPhotoIndex: (ratio < 0.5 ? previous : next).index,
        direction: interpolateDirection(previous.photo.direction, next.photo.direction, ratio),
      }
    },

    /** 位置を 地図の座標と一番近い写真に直す */
    resolve: (
      position: RoutePosition,
    ): { location: RouteLocation; nearestPhoto: Photo } | undefined => {
      const nearestPhoto = photos[position.nearestPhotoIndex]
      if (!nearestPhoto) return undefined
      if (position.type === 'off-route') {
        const { lat, lng } = nearestPhoto
        return { location: { lat, lng, ...position }, nearestPhoto }
      }
      const { previous, next, ratio } = findLeg(segments[position.segment], position.distanceMeters)
      // 写真の間は直線で結ぶ
      const latLng = interpolate(previous.photo, next.photo, ratio)
      return { location: { ...latLng, ...position }, nearestPhoto }
    },

    /** 配列が作り直されただけなら同じルートとみなす */
    isSameAs: (others: readonly RoutePhoto[]) =>
      photos.length === others.length &&
      photos.every((photo, i) => isSamePlace(photo, others[i]) && photo.route === others[i].route),
  }
}

/** 隣り合う 2 地点と その間をどこまで進んだか */
interface LegPosition<Photo> {
  previous: PhotoStop<Photo>
  next: PhotoStop<Photo>
  ratio: number
}

function findLeg<Photo>(stops: readonly PhotoStop<Photo>[], distance: number): LegPosition<Photo> {
  const i = stops.findLastIndex(stop => stop.distanceMeters <= distance)
  const previous = stops[Math.max(i, 0)]
  const next = stops[i + 1]
  // 両端より外と始点ちょうどでは端の写真に留まる
  if (!next || distance <= stops[0].distanceMeters) {
    const stop = next ? stops[0] : previous
    return { previous: stop, next: stop, ratio: 0 }
  }
  const ratio =
    (distance - previous.distanceMeters) / (next.distanceMeters - previous.distanceMeters)
  return { previous, next, ratio }
}

function findLegByProgress<Photo>(
  stops: readonly PhotoStop<Photo>[],
  progress: number,
): LegPosition<Photo> {
  const order = progress * (stops.length - 1)
  const i = Math.floor(order)
  return { previous: stops[i], next: stops[Math.ceil(order)], ratio: order - i }
}
