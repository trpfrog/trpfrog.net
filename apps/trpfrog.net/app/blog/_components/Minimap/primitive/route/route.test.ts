import { describe, expect, it } from 'vite-plus/test'

import { createRoute } from './route'

// 緯度 0.001 度はおよそ 111m
const at = (lat: number) => ({ lat, lng: 139 })
/** 最後の 1 枚だけ歩いては行けない距離にある */
const brokenRoute = createRoute([at(35), at(35.001), at(35.5)])

describe('createRoute', () => {
  it('離れすぎた地点の間で線を分ける', () => {
    expect(brokenRoute.segments).toEqual([[at(35), at(35.001)], [at(35.5)]])
  })

  describe('sectionBetween', () => {
    it('行って戻る道のりも ルートの線に沿って測る', () => {
      const route = createRoute([at(35), at(35.001), at(35)])
      expect(route.sectionBetween(0, 2).distanceMeters).toBeCloseTo(222, 0)
    })

    it('写真の途中からでも 進む向きによらず同じ長さを返す', () => {
      const route = createRoute([at(35), at(35.001), at(35.003)])
      expect(route.sectionBetween(0.5, 1.5).distanceMeters).toBeCloseTo(167, 0)
      expect(route.sectionBetween(1.5, 0.5).distanceMeters).toBeCloseTo(167, 0)
    })

    it.each([
      { from: 0, to: 1, isConnected: true },
      { from: 1, to: 2, isConnected: false },
      { from: 2, to: 0.5, isConnected: false },
      { from: 2, to: 2, isConnected: true },
    ])('$from から $to まで歩いてつながっているかを返す', ({ from, to, isConnected }) => {
      expect(brokenRoute.sectionBetween(from, to).isConnected).toBe(isConnected)
    })
  })

  describe('resolve', () => {
    const photos = [
      { lat: 35, lng: 139 },
      { lat: 36, lng: 140 },
    ]
    const route = createRoute(photos)

    it('写真の間は直線で結び 向きは渡されたものを残す', () => {
      expect(route.resolve({ fractionalPhotoIndex: 0.25, direction: 90 })?.location).toEqual({
        lat: 35.25,
        lng: 139.25,
        fractionalPhotoIndex: 0.25,
        direction: 90,
      })
    })

    it.each([
      { fractionalPhotoIndex: 0.4, nearest: 0 },
      { fractionalPhotoIndex: 0.6, nearest: 1 },
    ])('$fractionalPhotoIndex に一番近い写真は $nearest', ({ fractionalPhotoIndex, nearest }) => {
      expect(route.resolve({ fractionalPhotoIndex })?.nearestPhoto).toBe(photos[nearest])
    })

    it('写真がなければ場所もない', () => {
      expect(createRoute([]).resolve({ fractionalPhotoIndex: 0 })).toBeUndefined()
    })
  })
})
