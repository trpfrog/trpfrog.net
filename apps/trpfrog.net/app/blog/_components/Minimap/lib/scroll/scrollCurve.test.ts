// @vitest-environment node
import { describe, expect, it } from 'vite-plus/test'

import { createScrollCurve } from './scrollCurve'

const point = (y: number, distanceMeters: number, stop = false) => ({ y, distanceMeters, stop })

describe('createScrollCurve', () => {
  it('2枚の写真の間で加速・減速し、範囲外は最寄りの端点で静止する', () => {
    const { at } = createScrollCurve([point(100, 25), point(900, 1025)])
    expect(at(0)).toEqual({ distanceMeters: 25, speed: 0, acceleration: 0 })
    expect(at(300).distanceMeters).toBeCloseTo(128.515625)
    expect(at(500)).toEqual({ distanceMeters: 525, speed: 2.34375, acceleration: 0 })
    expect(at(1000)).toEqual({ distanceMeters: 1025, speed: 0, acceleration: 0 })
  })

  it('前後のペースが一致する横並びでは距離の比で途中の写真を通過する', () => {
    const { at } = createScrollCurve([
      point(0, 0),
      point(100, 125),
      point(500, 625),
      point(700, 875),
    ])
    expect(at(180).distanceMeters).toBeCloseTo(225)
    expect(at(300).distanceMeters).toBeCloseTo(375)
    for (const y of [100, 180, 300, 399.25, 500]) {
      expect(at(y).speed).toBeCloseTo(1.25)
      expect(at(y).acceleration).toBeCloseTo(0)
    }
  })

  it('直前と同じ地点から始まる横並びは静止から出発する（Disney）', () => {
    const { at } = createScrollCurve([
      point(0, 0),
      point(100, 0),
      point(500, 1.11),
      point(600, 101.11),
    ])
    expect(at(75)).toEqual({ distanceMeters: 0, speed: 0, acceleration: 0 })
    expect(at(100)).toEqual(at(75))
    expect(at(300).distanceMeters).toBeCloseTo(0.338203125, 8)
    expect(at(500).speed).toBeCloseTo(0.00346875, 8)
  })

  it('滞在幅がない単独写真でも停止できる', () => {
    const { at } = createScrollCurve([point(0, 0), point(400, 300, true), point(500, 900)])
    expect(at(400)).toEqual({ distanceMeters: 300, speed: 0, acceleration: 0 })
    expect(at(100).distanceMeters).toBeCloseTo(31.0546875)
  })

  it('長距離の間の短距離区間では前の行から減速しておく', () => {
    const { at } = createScrollCurve([
      point(0, 0),
      point(300, 900),
      point(1100, 910),
      point(1400, 1510),
    ])
    expect(at(300).speed).toBeCloseTo(0.015625, 8)
    expect(at(700)).toEqual({ distanceMeters: 905, speed: 0.009765625, acceleration: 0 })
    expect(at(1100).speed).toBeCloseTo(0.015625, 8)
  })

  it('幅の異なる区間の左右で位置の片側差分が同じ速度・加速度に収束する', () => {
    const { at } = createScrollCurve([point(0, 0), point(150, 120), point(650, 720)])
    const s = (y: number) => at(y).distanceMeters
    const h = 0.01
    for (const d of [-h, h]) {
      expect((s(150 + d) - s(150)) / d).toBeCloseTo(0.96, 6)
      expect((s(150 + 2 * d) - 2 * s(150 + d) + s(150)) / d ** 2).toBeCloseTo(0, 4)
    }
  })

  it('短い幅や大きな距離差でも逆走せず、各区間に収まる', () => {
    const points = [
      point(0, 0),
      point(0.01, 73000),
      point(300, 73000.01),
      point(320, 73000.01),
      point(321, 73010),
    ]
    const { at } = createScrollCurve(points)
    for (const [i, start] of points.slice(0, -1).entries()) {
      const end = points[i + 1]
      let prev = start.distanceMeters
      for (let j = 0; j <= 100; j++) {
        const sample = at(start.y + ((end.y - start.y) * j) / 100)
        expect(sample.distanceMeters).toBeGreaterThanOrEqual(prev - 1e-9)
        expect(sample.distanceMeters).toBeLessThanOrEqual(end.distanceMeters + 1e-9)
        expect(sample.speed).toBeGreaterThanOrEqual(0)
        expect(Number.isFinite(sample.acceleration)).toBe(true)
        prev = sample.distanceMeters
      }
    }
  })

  it('1地点だけなら静止する', () => {
    expect(createScrollCurve([point(0, 12)]).at(200)).toEqual({
      distanceMeters: 12,
      speed: 0,
      acceleration: 0,
    })
  })

  it('距離を進める幅がない場合や点の順序が不正な場合は拒否する', () => {
    expect(() => createScrollCurve([point(0, 0), point(0, 1)])).toThrow(RangeError)
    expect(() => createScrollCurve([point(0, 1), point(1, 0)])).toThrow(RangeError)
    expect(() => createScrollCurve([])).toThrow(RangeError)
  })
})
