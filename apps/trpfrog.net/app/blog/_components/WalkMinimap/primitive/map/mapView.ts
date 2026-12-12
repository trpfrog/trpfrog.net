import type { CurrentLocation, LatLng } from '../route'
import type { RouteMap } from './routeMap'

export interface MapViewState {
  /** 地図の上で写真の点を描く場所 locations と同じ順 */
  photoPointContainers: readonly HTMLElement[]
  visiblePhotoIndexes: readonly number[]
}

export const EMPTY_MAP_VIEW: MapViewState = { photoPointContainers: [], visiblePhotoIndexes: [] }

/** Leaflet を後から読み込み ルートが変わったら地図を作り直す */
export function createMapView({
  getLocations,
  getCurrentLocation,
  onMoveStart,
  onChange,
}: {
  getLocations: () => readonly LatLng[]
  getCurrentLocation: () => CurrentLocation | undefined
  onMoveStart: () => void
  onChange: (change: Partial<MapViewState>) => void
}) {
  let map: RouteMap | undefined
  let redraw: (() => void) | undefined

  const remove = () => {
    map?.remove()
    map = undefined
    onChange(EMPTY_MAP_VIEW)
  }

  return {
    bind: (container: HTMLElement) => {
      // 読み込んでいる間に画面から消えたら地図を作らない
      let isCanceled = false
      void import('./routeMap').then(({ createRouteMap }) => {
        if (isCanceled) return
        redraw = () => {
          remove()
          const locations = getLocations()
          const currentLocation = getCurrentLocation()
          // 現在地がまだ決まっていなければ最初の写真を中心にする
          const center = currentLocation ?? locations[0]
          if (!center) return
          map = createRouteMap(container, {
            locations,
            center,
            onMoveStart,
            onVisiblePhotosChange: visiblePhotoIndexes => onChange({ visiblePhotoIndexes }),
          })
          onChange({ photoPointContainers: map.photoPointContainers })
          map.showCurrentLocation(currentLocation)
        }
        redraw()
      })
      return () => {
        isCanceled = true
        redraw = undefined
        remove()
      }
    },
    redraw: () => redraw?.(),
    showCurrentLocation: (currentLocation: CurrentLocation | undefined) =>
      map?.showCurrentLocation(currentLocation),
    panTo: (location: LatLng) => map?.panTo(location),
  }
}
