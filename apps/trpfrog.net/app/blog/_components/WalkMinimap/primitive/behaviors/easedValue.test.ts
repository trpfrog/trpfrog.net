import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createEasedValue, easeInOut } from './easedValue'

describe('easeInOut', () => {
  it('強さ 1 では等速になる', () => {
    expect(easeInOut(0.25, 1)).toBe(0.25)
  })

  it('強いほど出だしがゆっくりで 真ん中では半分に達する', () => {
    expect(easeInOut(0.1, 3)).toBeLessThan(easeInOut(0.1, 2))
    expect(easeInOut(0.5, 3)).toBe(0.5)
    expect(easeInOut(1, 3)).toBe(1)
  })
})

describe('createEasedValue', () => {
  const linear = { durationMs: 100, strength: 1 }
  const setup = () => {
    const onChange = vi.fn<(value: number) => void>()
    let destroy = () => {}
    const context = { onDestroy: (cleanup: () => void) => void (destroy = cleanup) }
    const value = createEasedValue<number>(context, {
      interpolate: (from, to, ratio) => from + (to - from) * ratio,
      onChange,
    })
    value.jumpTo(0)
    return { value, onChange, destroy }
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('途中の値を通って行き先に着く', () => {
    const { value, onChange } = setup()
    value.easeTo(10, linear)
    vi.advanceTimersByTime(60)
    expect(value.get()).toBeGreaterThan(0)
    expect(value.get()).toBeLessThan(10)
    vi.advanceTimersByTime(100)
    expect(onChange).toHaveBeenLastCalledWith(10)
    expect(value.isMoving()).toBe(false)
  })

  it('途中で行き先を変えても最初の時間で着く', () => {
    const { value } = setup()
    value.easeTo(10, linear)
    vi.advanceTimersByTime(60)
    value.easeTo(20, { durationMs: 10_000, strength: 3 })
    vi.advanceTimersByTime(60)
    expect(value.get()).toBe(20)
  })

  it('動きを減らす設定ならすぐに行き先へ移す', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const { value } = setup()
    value.easeTo(10, linear)
    expect(value.get()).toBe(10)
  })

  it('primitive が破棄されたら止まる', () => {
    const { value, destroy } = setup()
    value.easeTo(10, linear)
    vi.advanceTimersByTime(60)
    destroy()
    const stopped = value.get()
    vi.advanceTimersByTime(100)
    expect(value.get()).toBe(stopped)
  })
})
