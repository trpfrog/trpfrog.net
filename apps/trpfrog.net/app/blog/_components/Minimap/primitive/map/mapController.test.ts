import L from 'leaflet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createRoute, type RouteLocation } from '../../lib/route/route'
import { photoLocation } from '../photoLocation.fixture'
import { createMapController } from './mapController'

const start = photoLocation({ id: 'a', lat: 35, lng: 139 })
/** ルートがつながっていない */
const farAway = photoLocation({ id: 'b', lat: 35, lng: 139.5, route: 'break' })
const route = createRoute([start, farAway])
const locationAt = (lng: number, segment = 0): RouteLocation => ({
  type: 'on-route',
  lat: 35,
  lng,
  segment,
  distanceMeters: 0,
  nearestPhotoIndex: segment,
})

describe('createMapController', () => {
  let map: L.Map
  let unbind = () => {}
  const onMoveStart = vi.fn<() => void>()

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
    const createMap = L.map.bind(L)
    vi.spyOn(L, 'map').mockImplementation((element, options) => {
      map = createMap(element, options)
      return map
    })
  })
  afterEach(() => {
    unbind()
    vi.restoreAllMocks()
  })

  const create = async () => {
    const onPhotoMarkersChange = vi.fn<(markers: readonly unknown[]) => void>()
    const controller = createMapController({
      getRoute: () => route,
      getCurrentLocation: () => undefined,
      onMoveStart,
      onPhotoMarkersChange,
      onVisiblePhotosChange: () => {},
    })
    unbind = controller.bind(document.createElement('div'))
    await vi.waitFor(() =>
      expect(onPhotoMarkersChange).toHaveBeenCalledWith([expect.anything(), expect.anything()]),
    )
    return controller
  }
  const moveEnd = () => new Promise(resolve => map.once('moveend', resolve))
  const centerLng = () => map.getCenter().lng

  it('地図が動いている間に現在地が変わったら動き終わってから追う', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139.005))
    showCurrentLocation(locationAt(139.012))
    await moveEnd()
    expect(centerLng()).toBeCloseTo(139.005, 3)

    await moveEnd()
    expect(centerLng()).toBeCloseTo(139.012, 3)
  })

  it('読者が地図を動かしても現在地が変わるまで戻さない', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139))
    map.panBy([170, 0], { animate: false })
    expect(onMoveStart).toHaveBeenCalledOnce()
    expect(centerLng()).toBeGreaterThan(139.005)

    showCurrentLocation(locationAt(139.0001))
    await moveEnd()
    expect(centerLng()).toBeCloseTo(139.0001, 3)
  })

  it('同じ現在地がもう一度届いても 読者が動かした地図を戻さない', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139))
    map.panBy([170, 0], { animate: false })
    const movedTo = centerLng()
    onMoveStart.mockClear()

    showCurrentLocation({ ...locationAt(139), direction: 90 })
    expect(onMoveStart).not.toHaveBeenCalled()
    expect(centerLng()).toBe(movedTo)
  })

  it('つながっていない区間を挟むときは 地図も一度に移る', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139))
    showCurrentLocation(locationAt(farAway.lng, 1))
    expect(centerLng()).toBeCloseTo(farAway.lng, 3)
  })

  it('ページを移る間に現在地が消えても つながっていない区間の上は通らない', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139))
    showCurrentLocation(undefined)
    showCurrentLocation(locationAt(farAway.lng, 1))
    expect(centerLng()).toBeCloseTo(farAway.lng, 3)
  })

  it('地図が動いている間は つながっていない区間を挟んでも割り込まない', async () => {
    const { showCurrentLocation } = await create()
    showCurrentLocation(locationAt(139.005))
    showCurrentLocation(locationAt(farAway.lng, 1))
    expect(centerLng()).toBeLessThan(139.01)

    await moveEnd()
    expect(centerLng()).toBeCloseTo(farAway.lng, 3)
  })

  it('動きを減らす設定なら 現在地にも写真にも一度に移る', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const { showCurrentLocation, revealPhoto } = await create()
    showCurrentLocation(locationAt(139.005))
    expect(centerLng()).toBeCloseTo(139.005, 3)
    revealPhoto({ lat: 35, lng: 139.001 })
    expect(centerLng()).toBeCloseTo(139.001, 3)
  })
})
