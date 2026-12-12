import L from 'leaflet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createRouteMap } from './routeMap'

const start = { lat: 35, lng: 139 }
const locationAt = (lng: number) => ({
  lat: 35,
  lng,
  isInterpolated: false,
  fractionalPhotoIndex: 0,
})

describe('createRouteMap', () => {
  let map: L.Map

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
    vi.restoreAllMocks()
    onMoveStart.mockClear()
  })

  const onMoveStart = vi.fn<() => void>()
  const create = () =>
    createRouteMap(document.createElement('div'), {
      locations: [start],
      center: start,
      onMoveStart,
      onVisiblePhotosChange: () => {},
    })
  const moveEnd = () => new Promise(resolve => map.once('moveend', resolve))

  it('地図が動いている間に現在地が変わったら動き終わってから追う', async () => {
    const { showCurrentLocation, remove } = create()
    showCurrentLocation(locationAt(139.005))
    showCurrentLocation(locationAt(139.012))
    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.005, 3)

    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.012, 3)
    remove()
  })

  it('読者が地図を動かしても現在地が変わるまで戻さない', async () => {
    const { showCurrentLocation, remove } = create()
    showCurrentLocation(locationAt(139))
    map.panBy([170, 0], { animate: false })
    expect(onMoveStart).toHaveBeenCalledOnce()
    expect(map.getCenter().lng).toBeGreaterThan(139.005)

    showCurrentLocation(locationAt(139.0001))
    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.0001, 3)
    remove()
  })
})
