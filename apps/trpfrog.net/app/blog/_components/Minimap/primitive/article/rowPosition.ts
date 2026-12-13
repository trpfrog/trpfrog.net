import type { Viewport } from '../behaviors/pageScroll'
import type { Bounds, LocatedRow } from './photoRows'

/** スクロール位置の端数で行に着いたり離れたりしないための余裕 */
const TOLERANCE_PX = 1

/** 本文のどこを読んでいるかを 写真の行との位置関係で表したもの */
export type RowPosition =
  | { type: 'before-first' | 'at-row' | 'after-last'; row: LocatedRow }
  | BetweenRows

/** 前の行を出発して次の行に着くまでの scrollLengthPx のうち scrolledPx だけ進んだ */
export interface BetweenRows {
  type: 'between-rows'
  previous: LocatedRow
  next: LocatedRow
  scrolledPx: number
  scrollLengthPx: number
}

const centerOf = ({ top, bottom }: Bounds) => (top + bottom) / 2

/** 画面中央にある行か 前後の行の間を何 px 進んだかを求める */
export function rowPositionAt(
  rows: readonly LocatedRow[],
  viewport: Viewport,
): RowPosition | undefined {
  const center = centerOf(viewport)
  const halfHeight = (viewport.bottom - viewport.top) / 2
  const nextIndex = rows.findIndex(row => lowestCenter(row) >= center - TOLERANCE_PX)
  const previous = nextIndex < 0 ? rows.at(-1) : rows[nextIndex - 1]
  const next = nextIndex < 0 ? undefined : rows[nextIndex]

  const arrival = next ? arrivalRange(next, halfHeight).start : Infinity
  if (next && center >= arrival - TOLERANCE_PX) return { type: 'at-row', row: next }
  if (!previous) return next && { type: 'before-first', row: next }

  const departure = arrivalRange(previous, halfHeight).end
  if (center <= departure + TOLERANCE_PX) return { type: 'at-row', row: previous }
  if (!next) return { type: 'after-last', row: previous }

  return {
    type: 'between-rows',
    previous,
    next,
    scrolledPx: center - departure,
    scrollLengthPx: arrival - departure,
  }
}

const highestCenter = ({ photos }: LocatedRow) => Math.min(...photos.map(centerOf))
const lowestCenter = ({ photos }: LocatedRow) => Math.max(...photos.map(centerOf))

/** この行だけが画面に全部映っている間の画面中央の範囲 */
function arrivalRange(row: LocatedRow, halfHeight: number) {
  const start = Math.max(row.bottom - halfHeight, row.previousRowBottom + halfHeight)
  const end = Math.min(row.top + halfHeight, row.nextRowTop - halfHeight)
  // 地図の点を押して 行のどの写真を画面中央に寄せても この範囲に入るようにする
  const first = highestCenter(row)
  const last = lowestCenter(row)
  return start <= end
    ? { start: Math.min(start, first), end: Math.max(end, last) }
    : { start: first, end: last }
}
