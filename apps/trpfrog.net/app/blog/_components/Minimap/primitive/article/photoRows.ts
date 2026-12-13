export interface Bounds {
  top: number
  bottom: number
}

/** 本文で同じ高さに並ぶ写真 */
export interface PhotoRow<Photo extends Bounds> extends Bounds {
  photos: readonly Photo[]
  previousRowBottom: number
  nextRowTop: number
}

export function groupIntoRows<Photo extends Bounds>(photos: readonly Photo[]): PhotoRow<Photo>[] {
  const groups: Photo[][] = []
  for (const photo of photos) {
    const group = groups.at(-1)
    if (group && isSideBySide(group[0], photo)) group.push(photo)
    else groups.push([photo])
  }
  const rows = groups.map(group => ({
    photos: group,
    top: Math.min(...group.map(photo => photo.top)),
    bottom: Math.max(...group.map(photo => photo.bottom)),
  }))
  return rows.map((row, i) => ({
    ...row,
    previousRowBottom: rows[i - 1]?.bottom ?? -Infinity,
    nextRowTop: rows[i + 1]?.top ?? Infinity,
  }))
}

/** 端が少し重なるだけの写真は横並びとみなさない */
function isSideBySide(a: Bounds, b: Bounds) {
  const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return overlap > 0 && overlap * 2 >= Math.min(a.bottom - a.top, b.bottom - b.top)
}
