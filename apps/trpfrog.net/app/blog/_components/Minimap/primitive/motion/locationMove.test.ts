import { describe, expect, it } from 'vite-plus/test'

import type { ReadingPosition } from '../article/readingPosition'
import { createRoute } from '../route/route'
import { decideLocationMove } from './locationMove'
import { toShownPosition } from './shownPosition'

const at = (lat: number) => ({ lat, lng: 139 })
/** 2 枚目と 3 枚目の間だけ歩いては行けない距離にある */
const route = createRoute([at(35), at(35.001), at(35.5)])

const shownAt = (fractionalPhotoIndex: number, source: ReadingPosition['source'] = 'photo') =>
  toShownPosition({ fractionalPhotoIndex, source }, undefined)

describe('decideLocationMove', () => {
  it.each([
    {
      name: '初めて見せるときは一度に移す',
      from: undefined,
      to: shownAt(1),
      isMoving: false,
      expected: 'jump',
    },
    {
      name: '写真から写真へ跳んだときは途中を見せる',
      from: shownAt(0),
      to: shownAt(1),
      isMoving: false,
      expected: 'ease',
    },
    {
      name: '写真の間を読み進めたときはそのまま追う',
      from: shownAt(0),
      to: shownAt(0.1, 'between-photos'),
      isMoving: false,
      expected: 'jump',
    },
    {
      name: '動いている途中に読み進めたときは動きを続ける',
      from: shownAt(0.5),
      to: shownAt(0.9, 'between-photos'),
      isMoving: true,
      expected: 'ease',
    },
    {
      name: '写真の間からでも 1 枚分以上跳んだら途中を見せる',
      from: shownAt(1, 'between-photos'),
      to: shownAt(0, 'between-photos'),
      isMoving: false,
      expected: 'ease',
    },
    {
      name: '歩いていない区間を挟むときは一度に移す',
      from: shownAt(1),
      to: shownAt(2),
      isMoving: false,
      expected: 'jump',
    },
    {
      name: '動いている途中でも 歩いていない区間の先へは一度に移す',
      from: shownAt(0.5),
      to: shownAt(2),
      isMoving: true,
      expected: 'jump',
    },
  ])('$name', ({ from, to, isMoving, expected }) => {
    expect(decideLocationMove(route, { from, to, isMoving }).type).toBe(expected)
  })
})
