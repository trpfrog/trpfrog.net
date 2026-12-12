import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import type { RouteProgress } from '../route'
import { createLocationEaser, easingFor, nearestAngle } from './locationEaser'

const route = [
  { lat: 35, lng: 139 },
  { lat: 35.001, lng: 139 },
]
const atPhoto = (index: number, direction?: number): RouteProgress => ({
  direction,
  fractionalPhotoIndex: index,
  isInterpolated: false,
})

function setup() {
  const onChange = vi.fn<(current: RouteProgress | undefined) => void>()
  return {
    easer: createLocationEaser({ onDestroy: () => {} }, { getRoute: () => route, onChange }),
    onChange,
  }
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
    const midway = onChange.mock.lastCall?.[0]?.fractionalPhotoIndex
    expect(midway).toBeGreaterThan(0)
    expect(midway).toBeLessThan(1)

    vi.advanceTimersByTime(1000)
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ fractionalPhotoIndex: 1 })
  })

  it('スクロールで補完中の位置から写真に着いたらすぐその地点を表示する', () => {
    const { easer, onChange } = setup()
    easer.moveTo({ fractionalPhotoIndex: 0.99, isInterpolated: true })
    easer.moveTo(atPhoto(1))
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      fractionalPhotoIndex: 1,
      isInterpolated: false,
    })
  })

  it('同じ写真の地点に留まった後もスクロールにすぐ追従する', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(0))
    easer.moveTo({ fractionalPhotoIndex: 0.01, isInterpolated: true })
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      fractionalPhotoIndex: 0.01,
      isInterpolated: true,
    })
  })

  it('向きのない写真に着いたら向きを渡さない', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0, 90))
    easer.moveTo(atPhoto(1))
    vi.advanceTimersByTime(1000)
    expect(onChange.mock.lastCall?.[0]).toMatchObject({
      fractionalPhotoIndex: 1,
      direction: undefined,
    })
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

describe('easingFor', () => {
  it('遠いほど緩急が強く時間も長いが 上限で止まる', () => {
    const near = easingFor(10)
    const far = easingFor(1000)
    expect(near.strength).toBeLessThan(far.strength)
    expect(near.durationMs).toBeLessThan(far.durationMs)
    expect(easingFor(100_000)).toEqual({ strength: 3, durationMs: 650 })
  })
})

describe('nearestAngle', () => {
  it('0 度をまたぐときは短い向きに回る', () => {
    expect(nearestAngle(350, 10)).toBe(370)
    expect(nearestAngle(10, 350)).toBe(-10)
  })

  it('何周かした角度からでも短い向きに回る', () => {
    expect(nearestAngle(730, 20)).toBe(740)
  })
})
