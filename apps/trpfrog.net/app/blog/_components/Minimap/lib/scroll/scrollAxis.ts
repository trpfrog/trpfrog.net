/** ルート外の写真を表示する実スクロール範囲 [start, end)（px） */
export interface ExcludedRange<Id extends string> {
  start: number
  end: number
  photoId: Id
}

/**
 * 除外写真の表示中だけ仮想座標を止める。前後のルートを同じ曲線でたどれるよう、
 * レイアウトの基準点と現在の scrollY の両方をこの軸に写す。
 */
export function createScrollAxis<Id extends string>(ranges: readonly ExcludedRange<Id>[]) {
  let removed = 0
  let previousEnd = -Infinity
  const spans = ranges.map(({ start, end, photoId }) => {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < previousEnd || end <= start) {
      throw new RangeError('除外範囲は重ならない正の幅で本文順に指定してください')
    }
    const virtualStart = start - removed
    previousEnd = end
    removed += end - start
    return { start, end, photoId, virtualStart }
  })

  return {
    at: (scrollY: number): { virtualY: number; excludedPhotoId?: Id } => {
      const span = spans.findLast(({ start }) => start <= scrollY)
      if (!span) return { virtualY: scrollY }
      if (scrollY < span.end) {
        return { virtualY: span.virtualStart, excludedPhotoId: span.photoId }
      }
      return { virtualY: span.virtualStart + (scrollY - span.end) }
    },
  }
}
