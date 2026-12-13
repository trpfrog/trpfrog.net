import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

import type { LatLng } from '../../lib/route/geo'
import type { Route } from '../../lib/route/route'
import { prefersReducedMotion } from '../behaviors/prefersReducedMotion'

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

/** 現在地のマーカーを描くのに要るもの */
interface MarkerLocation extends LatLng {
  direction?: number
}

interface LeafletRouteMapOptions {
  route: Pick<Route, 'photos' | 'segments'>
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
  addTiles(map)
  addRouteLines(map, route.segments)
  const photoMarkers = addPhotoMarkers(map, route.photos)

  /** 地図の端から edgeRatio の割合を除いた内側にあるか */
  const isInside = ({ lat, lng }: LatLng, edgeRatio: number) =>
    map.getBounds().pad(-edgeRatio).contains([lat, lng])
  const reportVisiblePhotos = () =>
    onVisiblePhotosChange(
      route.photos.flatMap((photo, index) => (isInside(photo, HIDDEN_EDGE_RATIO) ? index : [])),
    )

  let isMoving = false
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

  const currentMarker = createCurrentMarker(map)

  /** 中心を保って大きさを合わせる 見えていた現在地は縮めても隠さない */
  const resizeObserver = new ResizeObserver(() => {
    const wasCurrentVisible = currentMarker.isVisible()
    map.invalidateSize({ animate: false })
    if (wasCurrentVisible) currentMarker.panIntoView()
  })
  resizeObserver.observe(container)

  return {
    photoMarkers,
    isMoving: () => isMoving,
    isInside,
    setCurrentLocation: currentMarker.setLocation,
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

function addTiles(map: L.Map) {
  map.attributionControl.setPrefix(false)
  L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
    attribution:
      '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">地理院タイル</a>',
    minZoom: 5,
    maxZoom: 18,
  }).addTo(map)
}

/** つながっていない区間には線を引かない */
function addRouteLines(map: L.Map, segments: Route['segments']) {
  for (const segment of segments) {
    L.polyline(
      segment.map((p): L.LatLngTuple => [p.lat, p.lng]),
      { className: styles.route, interactive: false },
    ).addTo(map)
  }
}

function addPhotoMarkers(map: L.Map, photos: Route['photos']) {
  return photos.flatMap((photo, index): PhotoMarker[] => {
    const container = L.marker([photo.lat, photo.lng], {
      icon: photoIcon(),
      interactive: false,
      keyboard: false,
    })
      .addTo(map)
      .getElement()
    return container ? [{ index, container }] : []
  })
}

/** 現在地と向きを示すマーカー 場所を渡すまでは地図に出さない */
function createCurrentMarker(map: L.Map) {
  const marker = L.marker([0, 0], {
    icon: currentIcon(),
    interactive: false,
    keyboard: false,
    // 写真の点より手前に出す
    zIndexOffset: 1000,
  })
  return {
    setLocation: (location: MarkerLocation | undefined) => {
      if (!location) {
        marker.remove()
        return
      }
      marker.setLatLng(location).addTo(map)
      const element = marker.getElement()
      element?.toggleAttribute('data-no-direction', location.direction === undefined)
      element?.style.setProperty('--direction', `${location.direction ?? 0}deg`)
    },
    isVisible: () => map.hasLayer(marker) && map.getBounds().contains(marker.getLatLng()),
    panIntoView: () =>
      void map.panInside(marker.getLatLng(), {
        padding: [CURRENT_MARKER_SIZE / 2, CURRENT_MARKER_SIZE / 2],
        animate: false,
      }),
  }
}
