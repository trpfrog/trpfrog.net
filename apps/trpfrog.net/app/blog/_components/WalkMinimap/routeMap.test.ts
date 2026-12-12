import L from 'leaflet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createRouteMap } from './routeMap'

const start = { lat: 35, lng: 139 }
const locationAt = (lng: number) => ({ lat: 35, lng, estimated: false, progress: 0 })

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
  })

  const create = () =>
    createRouteMap(document.createElement('div'), {
      locations: [start],
      center: start,
      onMoveStart: () => {},
      onVisiblePhotosChange: () => {},
    })
  const moveEnd = () => new Promise(resolve => map.once('moveend', resolve))

  it('地図が動いている間に現在地が変わったら動き終わってから追う', async () => {
    const { showCurrent, remove } = create()
    showCurrent(locationAt(139.005))
    showCurrent(locationAt(139.012))
    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.005, 3)

    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.012, 3)
    remove()
  })

  it('読者が地図を動かしても現在地が変わるまで戻さない', async () => {
    const { showCurrent, remove } = create()
    showCurrent(locationAt(139))
    map.panBy([170, 0], { animate: false })
    const moved = map.getCenter().lng
    expect(moved).toBeGreaterThan(139.005)

    await new Promise(resolve => setTimeout(resolve, 400))
    expect(map.getCenter().lng).toBe(moved)

    showCurrent(locationAt(139.0001))
    await moveEnd()
    expect(map.getCenter().lng).toBeCloseTo(139.0001, 3)
    remove()
  })
})
