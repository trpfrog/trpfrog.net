import type { LatLng } from '../route/geo'
import type { CurrentLocation, Route } from '../route/route'
import type { LeafletRouteMap, PhotoMarker } from './leafletRouteMap'

/** 現在地が地図の端からこの割合まで近づいたら地図を動かす */
const FOLLOW_EDGE_RATIO = 0.25

/** 地図をいつ作り直し いつ現在地を追うかを決める 描き方は leafletRouteMap に任せる */
export function createMapController({
  getRoute,
  getCurrentLocation,
  onMoveStart,
  onPhotoMarkersChange,
  onVisiblePhotosChange,
}: {
  getRoute: () => Route
  getCurrentLocation: () => CurrentLocation | undefined
  onMoveStart: () => void
  onPhotoMarkersChange: (markers: readonly PhotoMarker[]) => void
  onVisiblePhotosChange: (indexes: readonly number[]) => void
}) {
  let map: LeafletRouteMap | undefined
  let recreateMap: (() => void) | undefined
  /** 最後に見せた現在地 ページを移る間などに現在地が消えても覚えておく */
  let lastLocation: CurrentLocation | undefined
  /** 地図が動き終わったら続ける追従 */
  let pendingFollow: { location: CurrentLocation; animate: boolean } | undefined

  const removeMap = () => {
    map?.remove()
    map = undefined
    lastLocation = undefined
    pendingFollow = undefined
    onPhotoMarkersChange([])
    onVisiblePhotosChange([])
  }

  /** 現在地が端に近づいたときだけ地図を動かす 毎フレーム動かすと酔うし 動いている途中でやり直すとカクつく */
  const followLocation = (location: CurrentLocation, { animate }: { animate: boolean }) => {
    if (!map) return
    if (map.isMoving()) {
      pendingFollow = { location, animate: animate && (pendingFollow?.animate ?? true) }
      return
    }
    pendingFollow = undefined
    if (!map.isInside(location, FOLLOW_EDGE_RATIO)) map.panTo(location, { animate })
  }

  const showCurrentLocation = (location: CurrentLocation | undefined) => {
    map?.setCurrentLocation(location)
    if (!location) {
      pendingFollow = undefined
      return
    }
    const previous = lastLocation
    lastLocation = location
    // 画像の読み込みなどで同じ現在地が届いても 読者が動かした地図を戻さない
    if (previous && isSamePlace(previous, location)) return
    // 歩いていない区間の上は 地図も通らずに移る
    followLocation(location, { animate: !previous || isWalkable(previous, location) })
  }

  const isWalkable = (from: CurrentLocation, to: CurrentLocation) =>
    getRoute().sectionBetween(from.fractionalPhotoIndex, to.fractionalPhotoIndex).isConnected

  return {
    bind: (container: HTMLElement) => {
      // 読み込んでいる間に画面から消えたら地図を作らない
      let isCanceled = false
      void import('./leafletRouteMap').then(({ createLeafletRouteMap }) => {
        if (isCanceled) return
        recreateMap = () => {
          removeMap()
          const route = getRoute()
          const currentLocation = getCurrentLocation()
          // 現在地がまだ決まっていなければ最初の写真を中心にする
          const center = currentLocation ?? route.photos[0]
          if (!center) return
          map = createLeafletRouteMap(container, {
            route,
            center,
            onMoveStart,
            onMoveEnd: () => pendingFollow && followLocation(pendingFollow.location, pendingFollow),
            onVisiblePhotosChange,
          })
          onPhotoMarkersChange(map.photoMarkers)
          showCurrentLocation(currentLocation)
        }
        recreateMap()
      })
      return () => {
        isCanceled = true
        recreateMap = undefined
        removeMap()
      }
    },
    recreateMap: () => recreateMap?.(),
    showCurrentLocation,
    revealPhoto: (photo: LatLng) => map?.panTo(photo),
  }
}

const isSamePlace = (a: LatLng, b: LatLng) => a.lat === b.lat && a.lng === b.lng
