import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

import type { LatLng } from '../route/geo'
import { type CurrentLocation, splitRoute } from '../route/route'

import styles from './routeMap.module.css'

const INITIAL_ZOOM = 15
const PHOTO_POINT_SIZE = 14
const CURRENT_MARKER_SIZE = 56

const currentIcon = () =>
  L.divIcon({
    className: styles.current_marker,
    html: `<span class="${styles.current_direction}"></span><span class="${styles.current_icon}"></span>`,
    iconSize: [CURRENT_MARKER_SIZE, CURRENT_MARKER_SIZE],
  })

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

/** Leaflet の地図にルートと写真の点を置く 点の中身は photoPoints に描く */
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

  for (const segment of splitRoute(locations)) {
    L.polyline(
      segment.map((p): L.LatLngTuple => [p.lat, p.lng]),
      { className: styles.route, interactive: false },
    ).addTo(map)
  }

  const photoPoints = locations.flatMap(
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
    const bounds = map.getBounds().pad(-0.05)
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
    zIndexOffset: 1000,
  })

  /** 地図の端に近づいたときだけ動かす 毎フレーム動かすと酔うし 動いている途中でやり直すとカクつく */
  const follow = (current: LatLng) => {
    pendingLocation = isMoving ? current : undefined
    if (!isMoving && !map.getBounds().pad(-0.25).contains(current)) {
      map.panTo(current, { animate: true, duration: 0.3 })
    }
  }

  const showCurrent = (current: CurrentLocation | undefined) => {
    if (!current) {
      pendingLocation = undefined
      currentMarker.remove()
      return
    }
    currentMarker.setLatLng(current).addTo(map)
    const element = currentMarker.getElement()
    element?.toggleAttribute('data-no-direction', current.direction === undefined)
    element?.style.setProperty('--direction', `${current.direction ?? 0}deg`)
    follow(current)
  }

  return { photoPoints, showCurrent, remove: () => map.remove() }
}
