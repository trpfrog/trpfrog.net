// @vitest-environment node
import { describe, expect, it } from 'vite-plus/test'

import { createScrollAxis } from './scrollAxis'
import { createScrollCurve } from './scrollCurve'

describe('createScrollAxis', () => {
  it('除外写真がなければスクロール位置を変えない', () => {
    expect(createScrollAxis([]).at(12.5)).toEqual({ virtualY: 12.5 })
  })

  it('隣り合う除外写真の境界で表示だけを切り替え、順方向でも逆方向でも同じ場所に戻る', () => {
    const axis = createScrollAxis([
      { start: 20, end: 50, photoId: 'a' },
      { start: 50, end: 70, photoId: 'b' },
      { start: 100, end: 101.5, photoId: 'c' },
    ])
    expect(axis.at(19.5)).toEqual({ virtualY: 19.5 })
    expect(axis.at(20)).toEqual({ virtualY: 20, excludedPhotoId: 'a' })
    expect(axis.at(50)).toEqual({ virtualY: 20, excludedPhotoId: 'b' })
    expect(axis.at(70)).toEqual({ virtualY: 20 })
    expect(axis.at(100)).toEqual({ virtualY: 50, excludedPhotoId: 'c' })
    expect(axis.at(102)).toEqual({ virtualY: 50.5 })
    expect(axis.at(49.5)).toEqual({ virtualY: 20, excludedPhotoId: 'a' })
  })

  it('加速中に除外写真を挟んでも元の位置・速度・加速度から再開する', () => {
    const axis = createScrollAxis([{ start: 200, end: 600, photoId: 'past' }])
    const curve = createScrollCurve([
      { y: axis.at(0).virtualY, distanceMeters: 0 },
      { y: axis.at(1200).virtualY, distanceMeters: 1000 },
    ])
    const at = (y: number) => curve.at(axis.at(y).virtualY)
    const leaving = at(200)
    expect(leaving.distanceMeters).toBeCloseTo(103.515625)
    expect(leaving.speed).toBeCloseTo(1.318359375)
    expect(leaving.acceleration).toBeCloseTo(0.0087890625, 9)
    expect(at(450)).toEqual(leaving)
    expect(at(600)).toEqual(leaving)
    expect(at(800).distanceMeters).toBeCloseTo(500)
    expect(at(199.9).speed).toBeCloseTo(at(600.1).speed, 2)
  })

  it('重なった除外区間は二重に引かないように拒否する', () => {
    expect(() =>
      createScrollAxis([
        { start: 1, end: 5, photoId: 'a' },
        { start: 4, end: 7, photoId: 'b' },
      ]),
    ).toThrow(RangeError)
  })
})
