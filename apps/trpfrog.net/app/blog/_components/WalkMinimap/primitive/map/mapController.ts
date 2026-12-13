import { isSamePlace, type LatLng } from '../route/geo'
import type { Route, RouteLocation } from '../route/route'
import type { createLeafletRouteMap, LeafletRouteMap, PhotoMarker } from './leafletRouteMap'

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
  getCurrentLocation: () => RouteLocation | undefined
  onMoveStart: () => void
  onPhotoMarkersChange: (markers: readonly PhotoMarker[]) => void
  onVisiblePhotosChange: (indexes: readonly number[]) => void
}) {
  let map: LeafletRouteMap | undefined
  /** 地図を作るのに要るもの Leaflet を読み込んでから画面から消えるまで持つ */
  let mount:
    | { container: HTMLElement; createLeafletRouteMap: typeof createLeafletRouteMap }
    | undefined
  /** 最後に見せた現在地 ページを移る間などに現在地が消えても覚えておく */
  let lastLocation: RouteLocation | undefined
  /** 地図が動き終わったら続ける追従 */
  let pendingFollow: { target: LatLng; animate: boolean } | undefined

  const removeMap = () => {
    map?.remove()
    map = undefined
    lastLocation = undefined
    pendingFollow = undefined
    onPhotoMarkersChange([])
    onVisiblePhotosChange([])
  }

  /** 現在地が端に近づいたときだけ地図を動かす 毎フレーム動かすと酔うし 動いている途中でやり直すとカクつく */
  const follow = (target: LatLng, { animate }: { animate: boolean }) => {
    if (!map) return
    if (map.isMoving()) {
      pendingFollow = { target, animate: animate && (pendingFollow?.animate ?? true) }
      return
    }
    pendingFollow = undefined
    if (!map.isInside(target, FOLLOW_EDGE_RATIO)) map.panTo(target, { animate })
  }

  const showCurrentLocation = (location: RouteLocation | undefined) => {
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
    follow(location, { animate: !previous || isWalkable(previous, location) })
  }

  const isWalkable = (from: RouteLocation, to: RouteLocation) =>
    getRoute().sectionBetween(from.fractionalPhotoIndex, to.fractionalPhotoIndex).isConnected

  /** いまのルートと現在地で地図を作り直す */
  const recreateMap = () => {
    if (!mount) return
    removeMap()
    const route = getRoute()
    const currentLocation = getCurrentLocation()
    // 現在地がまだ決まっていなければ最初の写真を中心にする
    const center = currentLocation ?? route.photos[0]
    if (!center) return
    map = mount.createLeafletRouteMap(mount.container, {
      route,
      center,
      onMoveStart,
      onMoveEnd: () => pendingFollow && follow(pendingFollow.target, pendingFollow),
      onVisiblePhotosChange,
    })
    onPhotoMarkersChange(map.photoMarkers)
    showCurrentLocation(currentLocation)
  }

  return {
    bind: (container: HTMLElement) => {
      // 読み込んでいる間に画面から消えたら地図を作らない
      let isCanceled = false
      void import('./leafletRouteMap').then(leaflet => {
        if (isCanceled) return
        mount = { container, createLeafletRouteMap: leaflet.createLeafletRouteMap }
        recreateMap()
      })
      return () => {
        isCanceled = true
        mount = undefined
        removeMap()
      }
    },
    recreateMap,
    showCurrentLocation,
    revealPhoto: (photo: LatLng) => map?.panTo(photo),
  }
}
