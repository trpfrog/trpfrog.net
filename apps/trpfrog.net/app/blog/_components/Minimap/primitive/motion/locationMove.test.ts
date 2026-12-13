import { describe, expect, it } from 'vite-plus/test'

import type { RoutePosition } from '../../lib/route/route'
import { decideLocationMove } from './locationMove'

const onRoute = (distanceMeters: number, segment = 0): RoutePosition => ({
  type: 'on-route',
  segment,
  distanceMeters,
  nearestPhotoIndex: 0,
})
const offRoute: RoutePosition = { type: 'off-route', nearestPhotoIndex: 1 }

describe('decideLocationMove', () => {
  it.each([
    { name: '初めて見せるときは一度に移す', from: undefined, to: onRoute(10), expected: 'jump' },
    {
      name: '離れた写真を選んだときは途中を見せる',
      from: onRoute(0),
      to: onRoute(100),
      expected: 'ease',
    },
    {
      name: '読み進めたときは どれだけ進んでもそのまま追う',
      from: onRoute(0),
      to: onRoute(800),
      change: 'scroll',
      expected: 'jump',
    },
    {
      name: '動いている途中に読み進めたときは動きを続ける',
      from: onRoute(50),
      to: onRoute(90),
      change: 'scroll',
      isMoving: true,
      expected: 'ease',
    },
    {
      name: '同じ場所に留まるなら動きを始めない',
      from: onRoute(50),
      to: onRoute(50),
      expected: 'jump',
    },
    {
      name: 'ルートが切れた先へは一度に移す',
      from: onRoute(50),
      to: onRoute(0, 1),
      isMoving: true,
      expected: 'jump',
    },
    { name: 'ルート外の写真へは一度に移す', from: onRoute(50), to: offRoute, expected: 'jump' },
    {
      name: 'ルート外の写真からも一度に戻る',
      from: offRoute,
      to: onRoute(50),
      expected: 'jump',
    },
  ] as const)('$name', ({ from, to, expected, ...rest }) => {
    const { change = 'leap', isMoving = false } = {
      change: undefined,
      isMoving: undefined,
      ...rest,
    }
    expect(decideLocationMove({ from, to, change, isMoving }).type).toBe(expected)
  })
})
