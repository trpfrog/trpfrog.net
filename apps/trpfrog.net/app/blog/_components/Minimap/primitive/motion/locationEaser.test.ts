import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import type { ReadingPosition } from '../article/readingPosition'
import { createRoute, type RoutePosition } from '../route/route'
import { createLocationEaser } from './locationEaser'

const route = createRoute([
  { lat: 35, lng: 139 },
  { lat: 35.001, lng: 139 },
])
const atPhoto = (index: number, direction?: number): ReadingPosition => ({
  direction,
  fractionalPhotoIndex: index,
  source: 'photo',
})

/** 2 地点が北へ meters だけ離れたルート */
const routeOf = (meters: number) =>
  createRoute([
    { lat: 0, lng: 139 },
    { lat: meters / 111_195, lng: 139 },
  ])

function setup(getRoute = () => route) {
  const onChange = vi.fn<(current: RoutePosition | undefined) => void>()
  return {
    easer: createLocationEaser({ onDestroy: () => {} }, { getRoute, onChange }),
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
    easer.moveTo({ fractionalPhotoIndex: 0.99, source: 'between-photos' })
    easer.moveTo(atPhoto(1))
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ fractionalPhotoIndex: 1 })
  })

  it('同じ写真の地点に留まった後もスクロールにすぐ追従する', () => {
    const { easer, onChange } = setup()
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(0))
    easer.moveTo({ fractionalPhotoIndex: 0.01, source: 'between-photos' })
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ fractionalPhotoIndex: 0.01 })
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

  it('遠いほど出だしがゆっくりで時間もかかる', () => {
    const near = setup(() => routeOf(10))
    const far = setup(() => routeOf(1000))
    for (const { easer } of [near, far]) {
      easer.moveTo(atPhoto(0))
      easer.moveTo(atPhoto(1))
    }
    const progressOf = ({ onChange }: typeof near) =>
      onChange.mock.lastCall?.[0]?.fractionalPhotoIndex ?? 0

    vi.advanceTimersByTime(50)
    expect(progressOf(far)).toBeLessThan(progressOf(near))
    vi.advanceTimersByTime(320)
    expect(progressOf(near)).toBe(1)
    expect(progressOf(far)).toBeLessThan(1)
  })

  it('どれだけ遠くまで歩いても 650 ミリ秒ほどで着く', () => {
    const photoCount = 100
    const longWalk = createRoute(
      Array.from({ length: photoCount }, (_, i) => ({ lat: i * 0.02, lng: 139 })),
    )
    const { easer, onChange } = setup(() => longWalk)
    easer.moveTo(atPhoto(0))
    easer.moveTo(atPhoto(photoCount - 1))
    vi.advanceTimersByTime(630)
    expect(onChange.mock.lastCall?.[0]?.fractionalPhotoIndex).toBeLessThan(photoCount - 1)
    vi.advanceTimersByTime(40)
    expect(onChange.mock.lastCall?.[0]?.fractionalPhotoIndex).toBe(photoCount - 1)
  })

  it('歩いていない区間を挟むときは 途中の位置を見せずに移る', () => {
    const far = { lat: 35.5, lng: 139 }
    const { easer, onChange } = setup(() =>
      createRoute([...route.photos, far, { ...far, lat: 35.501 }]),
    )
    easer.moveTo(atPhoto(0))
    onChange.mockClear()

    easer.moveTo(atPhoto(3))
    vi.advanceTimersByTime(1000)
    expect(onChange.mock.calls.map(([position]) => position?.fractionalPhotoIndex)).toEqual([3])
  })

  it.each([
    { directions: [350, 10], turned: 20 },
    { directions: [10, 350], turned: -20 },
    // 2 周してからでも遠回りしない
    { directions: [10, 130, 250, 10, 130, 250, 10, 20], turned: 730 },
  ])('$directions の順に向くときは短い向きに回る', ({ directions, turned }) => {
    const { easer, onChange } = setup()
    for (const [i, direction] of directions.entries()) {
      easer.moveTo(atPhoto(i % 2, direction))
      vi.advanceTimersByTime(1000)
    }
    const first = onChange.mock.calls[0]?.[0]?.direction ?? 0
    const last = onChange.mock.lastCall?.[0]?.direction ?? 0
    expect(last - first).toBeCloseTo(turned)
  })
})
