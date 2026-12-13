import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import type { OnRoutePosition, RoutePosition } from '../../lib/route/route'
import { createLocationEaser } from './locationEaser'

const at = (distanceMeters: number, direction?: number): OnRoutePosition => ({
  type: 'on-route',
  segment: 0,
  distanceMeters,
  nearestPhotoIndex: 0,
  direction,
})

function setup() {
  const onChange = vi.fn<(current: RoutePosition | undefined) => void>()
  const meters = () => {
    const position = onChange.mock.lastCall?.[0]
    return position?.type === 'on-route' ? position.distanceMeters : undefined
  }
  return { easer: createLocationEaser({ onDestroy: () => {} }, { onChange }), onChange, meters }
}

describe('createLocationEaser', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('離れた写真へ移るときは 道のりの途中を通って着く', () => {
    const { easer, meters } = setup()
    easer.moveTo(at(0), 'leap')
    easer.moveTo(at(100), 'leap')

    vi.advanceTimersByTime(100)
    expect(meters()).toBeGreaterThan(0)
    expect(meters()).toBeLessThan(100)

    vi.advanceTimersByTime(1000)
    expect(meters()).toBe(100)
  })

  it('スクロールにはすぐ追従する', () => {
    const { easer, meters } = setup()
    easer.moveTo(at(0), 'leap')
    easer.moveTo(at(0), 'leap')
    easer.moveTo(at(30), 'scroll')
    expect(meters()).toBe(30)
  })

  it('離れた場所へ動いている途中に読み進めたら 行き先だけを変えて同じ時間で着く', () => {
    const { easer, meters } = setup()
    easer.moveTo(at(0), 'leap')
    easer.moveTo(at(100), 'leap')
    vi.advanceTimersByTime(200)
    easer.moveTo(at(120), 'scroll')
    expect(meters()).toBeLessThan(100)
    vi.advanceTimersByTime(200)
    expect(meters()).toBe(120)
  })

  it('向きのない写真に着いたら向きを渡さない', () => {
    const { easer, onChange } = setup()
    easer.moveTo(at(0, 90), 'leap')
    easer.moveTo(at(100), 'leap')
    vi.advanceTimersByTime(1000)
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ distanceMeters: 100, direction: undefined })
  })

  it('向きのない写真を通った後は直前の向きから回し始める', () => {
    const { easer, onChange } = setup()
    easer.moveTo(at(0, 90), 'leap')
    easer.moveTo(at(0), 'scroll')
    easer.moveTo(at(100, 180), 'leap')
    vi.advanceTimersByTime(20)
    expect(onChange.mock.lastCall?.[0]?.direction).toBeGreaterThanOrEqual(90)
    expect(onChange.mock.lastCall?.[0]?.direction).toBeLessThan(100)
  })

  it('遠いほど出だしがゆっくりで時間もかかる', () => {
    const near = { ...setup(), total: 10 }
    const far = { ...setup(), total: 1000 }
    for (const { easer, total } of [near, far]) {
      easer.moveTo(at(0), 'leap')
      easer.moveTo(at(total), 'leap')
    }
    const progressOf = ({ meters, total }: typeof near) => (meters() ?? NaN) / total

    vi.advanceTimersByTime(50)
    expect(progressOf(far)).toBeLessThan(progressOf(near))
    vi.advanceTimersByTime(320)
    expect(progressOf(near)).toBe(1)
    expect(progressOf(far)).toBeLessThan(1)
  })

  it('どれだけ遠くまで歩いても 650 ミリ秒ほどで着く', () => {
    const { easer, meters } = setup()
    easer.moveTo(at(0), 'leap')
    easer.moveTo(at(220_000), 'leap')
    vi.advanceTimersByTime(630)
    expect(meters()).toBeLessThan(220_000)
    vi.advanceTimersByTime(40)
    expect(meters()).toBe(220_000)
  })

  it('ルート外の写真へは 途中の位置を見せずに移る', () => {
    const { easer, onChange } = setup()
    easer.moveTo(at(0), 'leap')
    onChange.mockClear()

    const offRoute = { type: 'off-route', nearestPhotoIndex: 3 } as const
    easer.moveTo(offRoute, 'leap')
    vi.advanceTimersByTime(1000)
    expect(onChange.mock.calls).toEqual([[offRoute]])
  })

  it.each([
    { directions: [350, 10], turned: 20 },
    { directions: [10, 350], turned: -20 },
    // 2 周してからでも遠回りしない
    { directions: [10, 130, 250, 10, 130, 250, 10, 20], turned: 730 },
  ])('$directions の順に向くときは短い向きに回る', ({ directions, turned }) => {
    const { easer, onChange } = setup()
    for (const [i, direction] of directions.entries()) {
      easer.moveTo(at((i % 2) * 100, direction), 'leap')
      vi.advanceTimersByTime(1000)
    }
    const first = onChange.mock.calls[0]?.[0]?.direction ?? 0
    const last = onChange.mock.lastCall?.[0]?.direction ?? 0
    expect(last - first).toBeCloseTo(turned)
  })
})
