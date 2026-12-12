import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

import { type CurrentLocation, type LatLng, splitRoute } from '../route'

import styles from './routeMap.module.css'

const INITIAL_ZOOM = 15
const PHOTO_POINT_SIZE = 14
const CURRENT_MARKER_SIZE = 56
const PAN_DURATION_SECONDS = 0.3
/** 地図の端からこの割合までにある点は 欠けているので見えていないとみなす */
const HIDDEN_EDGE_RATIO = 0.05
/** 現在地が地図の端からこの割合まで近づいたら地図を動かす */
const FOLLOW_EDGE_RATIO = 0.25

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

interface RouteMapOptions {
  locations: readonly LatLng[]
  center: LatLng
  onMoveStart: () => void
  onVisiblePhotosChange: (indexes: number[]) => void
}

export type RouteMap = ReturnType<typeof createRouteMap>

/** Leaflet の地図にルートと写真の点を置く 点の中身は photoPointContainers に描く */
export function createRouteMap(
  container: HTMLElement,
  { locations, center, onMoveStart, onVisiblePhotosChange }: RouteMapOptions,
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
  for (const segment of splitRoute(locations)) {
    L.polyline(
      segment.map((p): L.LatLngTuple => [p.lat, p.lng]),
      { className: styles.route, interactive: false },
    ).addTo(map)
  }

  const photoPointContainers = locations.flatMap(
    location =>
      L.marker([location.lat, location.lng], {
        icon: photoIcon(),
        interactive: false,
        keyboard: false,
      })
        .addTo(map)
        .getElement() ?? [],
  )

  let isMoving = false
  /** 動き終わったら追う現在地 */
  let pendingLocation: LatLng | undefined
  const reportVisiblePhotos = () => {
    const bounds = map.getBounds().pad(-HIDDEN_EDGE_RATIO)
    onVisiblePhotosChange(locations.flatMap((l, index) => (bounds.contains(l) ? index : [])))
  }
  map.on('movestart', () => {
    isMoving = true
    onMoveStart()
  })
  map.on('moveend', () => {
    isMoving = false
    reportVisiblePhotos()
    if (pendingLocation) follow(pendingLocation)
  })
  reportVisiblePhotos()

  const currentMarker = L.marker([center.lat, center.lng], {
    icon: currentIcon(),
    interactive: false,
    keyboard: false,
    // 写真の点より手前に出す
    zIndexOffset: 1000,
  })

  /** 現在地が端に近づいたときだけ地図を動かす 毎フレーム動かすと酔うし 動いている途中でやり直すとカクつく */
  const follow = (currentLocation: LatLng) => {
    pendingLocation = isMoving ? currentLocation : undefined
    if (!isMoving && !map.getBounds().pad(-FOLLOW_EDGE_RATIO).contains(currentLocation)) {
      map.panTo(currentLocation, { animate: true, duration: PAN_DURATION_SECONDS })
    }
  }

  const showCurrentLocation = (currentLocation: CurrentLocation | undefined) => {
    if (!currentLocation) {
      pendingLocation = undefined
      currentMarker.remove()
      return
    }
    currentMarker.setLatLng(currentLocation).addTo(map)
    const element = currentMarker.getElement()
    element?.toggleAttribute('data-no-direction', currentLocation.direction === undefined)
    element?.style.setProperty('--direction', `${currentLocation.direction ?? 0}deg`)
    follow(currentLocation)
  }

  return {
    photoPointContainers,
    showCurrentLocation,
    /** 1 画面に収まらない距離ならアニメーションせずに移る */
    panTo: (location: LatLng) => void map.panTo(location, { duration: PAN_DURATION_SECONDS }),
    remove: () => map.remove(),
  }
}
