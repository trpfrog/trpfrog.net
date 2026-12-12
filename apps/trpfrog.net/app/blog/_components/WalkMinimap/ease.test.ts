import { describe, expect, it } from 'vite-plus/test'

import { easeInOut, easingFor, nearestAngle, positionAt } from './ease'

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

describe('positionAt', () => {
  const route = [
    { lat: 35, lng: 139 },
    { lat: 36, lng: 140 },
  ]

  it('地点の間を直線で補間する', () => {
    expect(positionAt(route, 0.5)).toEqual({ lat: 35.5, lng: 139.5 })
  })

  it('範囲の外は端の地点に留める', () => {
    expect(positionAt(route, 5)).toEqual(route[1])
    expect(positionAt(route, -1)).toEqual(route[0])
  })
})
