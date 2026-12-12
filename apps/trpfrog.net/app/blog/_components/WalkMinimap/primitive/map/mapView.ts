import type { CurrentLocation, LatLng } from '../route'
import type { RouteMap } from './routeMap'

export interface MapViewState {
  /** 地図の上で写真の点を描く場所 locations と同じ順 */
  photoPoints: readonly HTMLElement[]
  visiblePhotos: readonly number[]
}

export const EMPTY_MAP_VIEW: MapViewState = { photoPoints: [], visiblePhotos: [] }

/** Leaflet を後から読み込み ルートが変わったら地図を作り直す */
export function createMapView({
  getLocations,
  getCurrent,
  onMoveStart,
  onChange,
}: {
  getLocations: () => readonly LatLng[]
  getCurrent: () => CurrentLocation | undefined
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
    mount: (container: HTMLElement) => {
      // 読み込んでいる間に画面から消えたら地図を作らない
      let isCanceled = false
      void import('./routeMap').then(({ createRouteMap }) => {
        if (isCanceled) return
        redraw = () => {
          remove()
          const locations = getLocations()
          const current = getCurrent()
          // 現在地がまだ決まっていなければ最初の写真を中心にする
          const center = current ?? locations[0]
          if (!center) return
          map = createRouteMap(container, {
            locations,
            center,
            onMoveStart,
            onVisiblePhotosChange: visiblePhotos => onChange({ visiblePhotos }),
          })
          onChange({ photoPoints: map.photoPoints })
          map.showCurrent(current)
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
    showCurrent: (current: CurrentLocation | undefined) => map?.showCurrent(current),
    panTo: (location: LatLng) => map?.panTo(location),
  }
}
