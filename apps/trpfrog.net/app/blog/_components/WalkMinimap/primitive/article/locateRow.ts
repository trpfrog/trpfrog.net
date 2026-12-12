import type { MatchedPhoto } from './matchPhotosToLocations'
import type { Bounds, PhotoRow } from './photoRows'

/** スクロール位置の端数で行に着いたり離れたりしないための余裕 */
const TOLERANCE_PX = 1

const centerOf = ({ top, bottom }: Bounds) => (top + bottom) / 2

/** 画面中央にある行か 前後の行の間を何 px 進んだかを求める */
export function locateRow(rows: readonly PhotoRow<MatchedPhoto>[], viewport: Bounds) {
  const center = centerOf(viewport)
  const halfHeight = (viewport.bottom - viewport.top) / 2
  const nextIndex = rows.findIndex(row => lowestCenter(row) >= center - TOLERANCE_PX)
  const previous = nextIndex < 0 ? rows.at(-1) : rows[nextIndex - 1]
  const next = nextIndex < 0 ? undefined : rows[nextIndex]

  const arrival = next ? arrivalRange(next, halfHeight).start : Infinity
  if (next && center >= arrival - TOLERANCE_PX) return { row: next }
  if (!previous) return next && { before: next }

  const departure = arrivalRange(previous, halfHeight).end
  if (center <= departure + TOLERANCE_PX) return { row: previous }
  if (!next) return { after: previous }

  return {
    previous,
    next,
    scrolledPx: center - departure,
    scrollLengthPx: arrival - departure,
  }
}

const highestCenter = ({ photos }: PhotoRow<MatchedPhoto>) => Math.min(...photos.map(centerOf))
const lowestCenter = ({ photos }: PhotoRow<MatchedPhoto>) => Math.max(...photos.map(centerOf))

/** この行だけが画面に全部映っている間の画面中央の範囲 */
function arrivalRange(row: PhotoRow<MatchedPhoto>, halfHeight: number) {
  const start = Math.max(row.bottom - halfHeight, row.previousRowBottom + halfHeight)
  const end = Math.min(row.top + halfHeight, row.nextRowTop - halfHeight)
  // 地図の点を押して 行のどの写真を画面中央に寄せても この範囲に入るようにする
  const first = highestCenter(row)
  const last = lowestCenter(row)
  return start <= end
    ? { start: Math.min(start, first), end: Math.max(end, last) }
    : { start: first, end: last }
}
