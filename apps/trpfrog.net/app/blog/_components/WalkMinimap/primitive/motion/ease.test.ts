import { describe, expect, it } from 'vite-plus/test'

import { easingFor, nearestAngle } from './ease'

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
