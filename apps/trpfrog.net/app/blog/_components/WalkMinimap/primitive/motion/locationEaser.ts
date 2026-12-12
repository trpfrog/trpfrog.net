import type { PrimitiveContext } from '@ui-sdk/core'

import { createEasedValue, type Easing } from '../behaviors/easedValue'
import { shortestTurn } from '../route/geo'
import type { DisplayedPosition, ReadingPosition, Route } from '../route/route'

/** 動かしている値 DisplayedPosition に 次の動かし方を決める情報を足したもの */
type Shown = {
  fractionalPhotoIndex: number
  /** 向きが分からない間は最後に分かった向き */
  direction: number
  hasDirection: boolean
  /** 目標位置の求め方 動いている途中でも変わらない */
  source: ReadingPosition['source']
}

const interpolate = (from: Shown, to: Shown, ratio: number): Shown => ({
  fractionalPhotoIndex:
    from.fractionalPhotoIndex + (to.fractionalPhotoIndex - from.fractionalPhotoIndex) * ratio,
  direction: from.direction + (to.direction - from.direction) * ratio,
  hasDirection: to.hasDirection,
  source: to.source,
})

/** 補完中のスクロールで少しだけ動いた */
const isSmallStep = (from: Shown, to: Shown) =>
  to.fractionalPhotoIndex === from.fractionalPhotoIndex ||
  ((from.source === 'between-photos' || to.source === 'between-photos') &&
    Math.abs(to.fractionalPhotoIndex - from.fractionalPhotoIndex) < 1)

/**
 * 本文から求めた目標位置を 地図に見せる位置へ変える
 * スクロールで少しずつ動くときはそのまま追い 写真から写真へ跳んだときだけ ease-in-out で動かして見せる
 * 歩いていない区間を挟むときは 途中を見せずに移る
 */
export function createLocationEaser(
  context: Pick<PrimitiveContext<unknown, object, string>, 'onDestroy'>,
  {
    getRoute,
    onChange,
  }: {
    getRoute: () => Route
    onChange: (position: DisplayedPosition | undefined) => void
  },
) {
  const shown = createEasedValue<Shown>(context, {
    interpolate,
    onChange: ({ fractionalPhotoIndex, direction, hasDirection }) =>
      onChange({ fractionalPhotoIndex, direction: hasDirection ? direction : undefined }),
  })

  const clear = () => {
    shown.reset()
    onChange(undefined)
  }

  const moveTo = (next: ReadingPosition | undefined) => {
    if (!next) return clear()
    const from = shown.get()
    const lastDirection = from?.direction ?? 0
    const to: Shown = {
      fractionalPhotoIndex: next.fractionalPhotoIndex,
      direction:
        next.direction === undefined ? lastDirection : nearestAngle(lastDirection, next.direction),
      hasDirection: next.direction !== undefined,
      source: next.source,
    }
    // 初めて表示するときと スクロールを追うだけのときは動かして見せない
    if (!from || (!shown.isMoving() && isSmallStep(from, to))) return shown.jumpTo(to)
    const section = getRoute().sectionBetween(from.fractionalPhotoIndex, to.fractionalPhotoIndex)
    if (!section.isConnected) return shown.jumpTo(to)
    shown.easeTo(to, easingFor(section.distanceMeters))
  }

  return { moveTo, clear }
}

/** 緩急の強さを決める距離の目安 これより短い移動はほぼ等速になる */
const EASING_DISTANCE_METERS = 1000
const MAX_EASING_STRENGTH = 3
const MIN_DURATION_MS = 350
/** 緩急の強さが 1 増えるごとに延ばす時間 */
const EXTRA_DURATION_MS = 150

/** 距離の対数で強くするので どれだけ遠くても急に強くなりすぎない */
function easingStrength(meters: number): number {
  return Math.min(1 + Math.log10(1 + meters / EASING_DISTANCE_METERS), MAX_EASING_STRENGTH)
}

/** 遠くへ動くときほど緩急を強くし 少しだけ時間をかける */
function easingFor(meters: number): Easing {
  const strength = easingStrength(meters)
  return { strength, durationMs: MIN_DURATION_MS + EXTRA_DURATION_MS * (strength - 1) }
}

/** from から短い向きに回って to に着く角度 戻り値は 360 度を超えたり負になったりする */
function nearestAngle(from: number, to: number): number {
  return from + shortestTurn(from, to)
}
