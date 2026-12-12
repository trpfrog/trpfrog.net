import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import type { CurrentLocation } from './locate'
import { createLocationEaser } from './locationEaser'

const route = [
  { lat: 35, lng: 139 },
  { lat: 35.001, lng: 139 },
]
const atPhoto = (index: number, direction?: number): CurrentLocation => ({
  ...route[index],
  direction,
  progress: index,
  estimated: false,
})

function setup() {
  const onChange = vi.fn<(current: CurrentLocation | undefined) => void>()
  return { easer: createLocationEaser(() => route, onChange), onChange }
}

describe('createLocationEaser', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('写真から写真へ跳ぶときは途中の位置を通って着く', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(1))

    vi.advanceTimersByTime(100)
    const midway = onChange.mock.lastCall?.[0]?.progress
    expect(midway).toBeGreaterThan(0)
    expect(midway).toBeLessThan(1)

    vi.advanceTimersByTime(1000)
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ lat: 35.001, progress: 1 })
  })

  it('スクロールで補完中の位置から写真に着いたらすぐその地点を表示する', () => {
    const { easer, onChange } = setup()
    easer.moveTo({ lat: 35.00099, lng: 139, progress: 0.99, estimated: true })
    easer.moveTo(atPhoto(1))
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      lat: 35.001,
      progress: 1,
      estimated: false,
    })
  })

  it('同じ写真の地点に留まった後もスクロールにすぐ追従する', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(0))
    easer.moveTo({ lat: 35.00001, lng: 139, progress: 0.01, estimated: true })
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ progress: 0.01, estimated: true })
  })

  it('向きのない写真に着いたら向きを渡さない', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0, 90))
    easer.moveTo(atPhoto(1))
    vi.advanceTimersByTime(1000)
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ progress: 1, direction: undefined })
  })

  it('向きのない写真を通った後は直前の向きから回し始める', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0, 90))
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(1, 180))
    vi.advanceTimersByTime(20)
    expect(onChange.mock.lastCall?.[0]?.direction).toBeGreaterThanOrEqual(90)
    expect(onChange.mock.lastCall?.[0]?.direction).toBeLessThan(100)
  })
})
