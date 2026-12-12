import L from 'leaflet'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

import { createRoute } from '../route/route'
import { createLeafletRouteMap } from './leafletRouteMap'

const photos = [35, 35.001, 35.002].map(lat => ({ lat, lng: 139 }))

describe('createLeafletRouteMap', () => {
  afterEach(() => {
    vi.restoreAllMocks()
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
