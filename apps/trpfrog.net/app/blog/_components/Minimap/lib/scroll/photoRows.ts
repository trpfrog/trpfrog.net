/** ページ全体の座標での上下端（px） */
export interface Bounds {
  top: number
  bottom: number
}

export const centerOf = ({ top, bottom }: Bounds) => (top + bottom) / 2

/** 本文で同じ高さに並ぶ写真 */
export interface PhotoRow<Photo extends Bounds> extends Bounds {
  photos: readonly Photo[]
}

/** これより中心が近い行は スクロールで区別できないのでまとめる */
const MIN_ROW_INTERVAL_PX = 1

/** 本文順の写真を行にまとめる 行の中心は必ず上から順に並ぶ */
export function groupIntoRows<Photo extends Bounds>(photos: readonly Photo[]): PhotoRow<Photo>[] {
  const rows: PhotoRow<Photo>[] = []
  for (const photo of photos) {
    let row: PhotoRow<Photo> = { photos: [photo], top: photo.top, bottom: photo.bottom }
    for (let previous = rows.at(-1); previous && isSameRow(previous, row); previous = rows.at(-1)) {
      rows.pop()
      row = mergeRows(previous, row)
    }
    rows.push(row)
  }
  return rows
}

const mergeRows = <Photo extends Bounds>(
  a: PhotoRow<Photo>,
  b: PhotoRow<Photo>,
): PhotoRow<Photo> => ({
  photos: [...a.photos, ...b.photos],
  top: Math.min(a.top, b.top),
  bottom: Math.max(a.bottom, b.bottom),
})

const isSameRow = <Photo extends Bounds>(previous: PhotoRow<Photo>, row: PhotoRow<Photo>) =>
  isSideBySide(previous.photos[0], row.photos[0]) ||
  centerOf(row) - centerOf(previous) < MIN_ROW_INTERVAL_PX

/** 端が少し重なるだけの写真は横並びとみなさない */
function isSideBySide(a: Bounds, b: Bounds) {
  const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  const height = Math.min(a.bottom - a.top, b.bottom - b.top)
  return overlap > 0 && overlap >= height / 2
}
