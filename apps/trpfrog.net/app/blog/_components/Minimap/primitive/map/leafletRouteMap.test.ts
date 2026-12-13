import L from 'leaflet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createRoute } from '../../lib/route/route'
import { createLeafletRouteMap } from './leafletRouteMap'

const photos = [35, 35.001, 35.002].map(lat => ({ lat, lng: 139 }))

/** 地図の入れ物の大きさを変えて知らせる */
let resize: (el: HTMLElement, size: { width: number; height: number }) => void

describe('createLeafletRouteMap', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(notify: () => void) {
          resize = (el, { width, height }) => {
            Object.defineProperties(el, {
              clientWidth: { value: width, configurable: true },
              clientHeight: { value: height, configurable: true },
            })
            notify()
          }
        }
        observe() {}
        disconnect() {}
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([
    { name: '見えていた現在地は 地図を縮めても隠れない', lat: 35.01, isVisible: true },
    { name: '見えていなかった現在地は 縮めても引き寄せない', lat: 36, isVisible: false },
  ])('$name', ({ lat, isVisible }) => {
    const container = document.createElement('div')
    const { isInside, setCurrentLocation, remove } = createLeafletRouteMap(container, {
      route: createRoute(photos),
      center: photos[0],
      onMoveStart: () => {},
      onMoveEnd: () => {},
      onVisiblePhotosChange: () => {},
    })
    resize(container, { width: 800, height: 800 })
    const current = { lat, lng: 139, fractionalPhotoIndex: 0, direction: undefined }
    setCurrentLocation(current)
    resize(container, { width: 200, height: 200 })
    expect(isInside(current, 0)).toBe(isVisible)
    expect(isInside(photos[0], 0)).toBe(!isVisible)
    remove()
  })

  it('一部のマーカーを作れなくても 残りの点と写真の対応がずれない', () => {
    vi.spyOn(L.Marker.prototype, 'getElement').mockImplementation(function (this: L.Marker) {
      return this.getLatLng().lat === photos[1].lat ? undefined : document.createElement('div')
    })
    const { photoMarkers, remove } = createLeafletRouteMap(document.createElement('div'), {
      route: createRoute(photos),
      center: photos[0],
      onMoveStart: () => {},
      onMoveEnd: () => {},
      onVisiblePhotosChange: () => {},
    })
    expect(photoMarkers.map(({ index }) => index)).toEqual([0, 2])
    remove()
  })
})
