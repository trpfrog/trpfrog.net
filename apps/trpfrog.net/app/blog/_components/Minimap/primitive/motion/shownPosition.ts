import type { ReadingPosition } from '../article/readingPosition'
import { shortestTurn } from '../route/geo'
import type { RoutePosition } from '../route/route'

/** 地図に見せている位置 次の動かし方を決める情報も持つ */
export interface ShownPosition {
  fractionalPhotoIndex: number
  /** 向きが分からない間は最後に分かった向き 回り続けると 360 度を超えたり負になったりする */
  direction: number
  hasDirection: boolean
  /** 目標位置の求め方 動いている途中でも変わらない */
  source: ReadingPosition['source']
}

/** 読書位置を 直前の向きから近い方へ回って着く位置にする */
export function toShownPosition(
  reading: ReadingPosition,
  previous: ShownPosition | undefined,
): ShownPosition {
  const lastDirection = previous?.direction ?? 0
  return {
    fractionalPhotoIndex: reading.fractionalPhotoIndex,
    direction:
      reading.direction === undefined
        ? lastDirection
        : lastDirection + shortestTurn(lastDirection, reading.direction),
    hasDirection: reading.direction !== undefined,
    source: reading.source,
  }
}

export const interpolateShownPosition = (
  from: ShownPosition,
  to: ShownPosition,
  ratio: number,
): ShownPosition => ({
  fractionalPhotoIndex:
    from.fractionalPhotoIndex + (to.fractionalPhotoIndex - from.fractionalPhotoIndex) * ratio,
  direction: from.direction + (to.direction - from.direction) * ratio,
  hasDirection: to.hasDirection,
  source: to.source,
})

/** 動かし方の情報を落とし 分からない向きは分からないまま渡す */
export const toRoutePosition = ({
  fractionalPhotoIndex,
  direction,
  hasDirection,
}: ShownPosition): RoutePosition => ({
  fractionalPhotoIndex,
  direction: hasDirection ? direction : undefined,
})
