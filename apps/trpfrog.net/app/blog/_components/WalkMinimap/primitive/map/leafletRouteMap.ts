import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

import { prefersReducedMotion } from '../behaviors/prefersReducedMotion'
import type { LatLng } from '../route/geo'
import type { CurrentLocation, Route } from '../route/route'

import styles from './leafletRouteMap.module.css'

const INITIAL_ZOOM = 15
const PHOTO_POINT_SIZE = 14
const CURRENT_MARKER_SIZE = 56
const PAN_DURATION_SECONDS = 0.3
/** 地図の端からこの割合までにある点は 欠けているので見えていないとみなす */
const HIDDEN_EDGE_RATIO = 0.05

/** 現在地のアイコン 向きの扇形の上に絵を重ねる */
const currentIcon = () =>
  L.divIcon({
    className: styles.current_marker,
    html: `<span class="${styles.current_direction}"></span><span class="${styles.current_icon}"></span>`,
    iconSize: [CURRENT_MARKER_SIZE, CURRENT_MARKER_SIZE],
  })

/** 写真の点を描くための空の入れ物 */
const photoIcon = () =>
  L.divIcon({
    className: '',
    html: '',
    iconSize: [PHOTO_POINT_SIZE, PHOTO_POINT_SIZE],
  })

/** 写真の点を描くマーカー */
export interface PhotoMarker {
  /** 何枚目の写真か */
  index: number
  container: HTMLElement
}

interface LeafletRouteMapOptions {
  route: Route
  center: LatLng
  onMoveStart: () => void
  onMoveEnd: () => void
  onVisiblePhotosChange: (indexes: number[]) => void
}

export type LeafletRouteMap = ReturnType<typeof createLeafletRouteMap>

/** Leaflet の地図にルートと写真の点を置く 点の中身は photoMarkers の container に描く */
export function createLeafletRouteMap(
  container: HTMLElement,
  { route, center, onMoveStart, onMoveEnd, onVisiblePhotosChange }: LeafletRouteMapOptions,
) {
  const map = L.map(container, { zoomControl: false }).setView(
    [center.lat, center.lng],
    INITIAL_ZOOM,
  )
  map.attributionControl.setPrefix(false)
  L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
    attribution:
      '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">地理院タイル</a>',
    minZoom: 5,
    maxZoom: 18,
  }).addTo(map)

  // 電車などで離れた区間は線でつながない
  for (const segment of route.segments) {
    L.polyline(
      segment.map((p): L.LatLngTuple => [p.lat, p.lng]),
      { className: styles.route, interactive: false },
    ).addTo(map)
  }

  const photoMarkers = route.photos.flatMap((photo, index): PhotoMarker[] => {
    const container = L.marker([photo.lat, photo.lng], {
      icon: photoIcon(),
      interactive: false,
      keyboard: false,
    })
      .addTo(map)
      .getElement()
    return container ? [{ index, container }] : []
  })

  let isMoving = false
  const reportVisiblePhotos = () =>
    onVisiblePhotosChange(
      route.photos.flatMap((photo, index) => (isInside(photo, HIDDEN_EDGE_RATIO) ? index : [])),
    )
  /** 地図の端から edgeRatio の割合を除いた内側にあるか */
  const isInside = ({ lat, lng }: LatLng, edgeRatio: number) =>
    map.getBounds().pad(-edgeRatio).contains([lat, lng])

  map.on('movestart', () => {
    isMoving = true
    onMoveStart()
  })
  map.on('moveend', () => {
    isMoving = false
    reportVisiblePhotos()
    onMoveEnd()
  })
  reportVisiblePhotos()

  const currentMarker = L.marker([center.lat, center.lng], {
    icon: currentIcon(),
    interactive: false,
    keyboard: false,
    // 写真の点より手前に出す
    zIndexOffset: 1000,
  })

  /** 中心を保って大きさを合わせる 見えていた現在地は縮めても隠さない */
  const fitToContainer = () => {
    const isCurrentVisible =
      map.hasLayer(currentMarker) && map.getBounds().contains(currentMarker.getLatLng())
    map.invalidateSize({ animate: false })
    if (!isCurrentVisible) return
    map.panInside(currentMarker.getLatLng(), {
      padding: [CURRENT_MARKER_SIZE / 2, CURRENT_MARKER_SIZE / 2],
      animate: false,
    })
  }
  const resizeObserver = new ResizeObserver(fitToContainer)
  resizeObserver.observe(container)

  return {
    photoMarkers,
    isMoving: () => isMoving,
    isInside,
    setCurrentLocation: (currentLocation: CurrentLocation | undefined) => {
      if (!currentLocation) {
        currentMarker.remove()
        return
      }
      currentMarker.setLatLng(currentLocation).addTo(map)
      const element = currentMarker.getElement()
      element?.toggleAttribute('data-no-direction', currentLocation.direction === undefined)
      element?.style.setProperty('--direction', `${currentLocation.direction ?? 0}deg`)
    },
    /** animate を渡さなければ 1 画面に収まらない距離だけ一度に移る */
    panTo: ({ lat, lng }: LatLng, { animate }: { animate?: boolean } = {}) =>
      void map.panTo([lat, lng], {
        duration: PAN_DURATION_SECONDS,
        animate: prefersReducedMotion() ? false : animate,
      }),
    remove: () => {
      resizeObserver.disconnect()
      map.remove()
    },
  }
}
