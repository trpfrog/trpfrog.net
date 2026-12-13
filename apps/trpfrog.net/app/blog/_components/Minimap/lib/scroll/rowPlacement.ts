import { type Bounds, centerOf, groupIntoRows } from './photoRows'
import type { ExcludedRange } from './scrollAxis'

/** 本文に表示されている写真 */
export interface LayoutPhoto<Id extends string = string> extends Bounds {
  /** 撮影地点がなければ undefined */
  location?: { id: Id; index: number }
}

type LocatedPhoto<Id extends string> = LayoutPhoto<Id> & Required<Pick<LayoutPhoto<Id>, 'location'>>

/** 画面の高さと スクロールできる量（px） */
export interface PageMetrics {
  viewportHeight: number
  maxScrollY: number
}

/** スクロール位置の範囲（px） */
export interface ScrollRange {
  start: number
  end: number
}

/** 撮影地点のある行を スクロール位置に置いたもの */
export interface PlacedRow<Id extends string> {
  photos: readonly LocatedPhoto<Id>[]
  bounds: Bounds
  /** この行を読んでいるとみなす基準点 */
  y: number
  /** 留まりたい範囲 基準点を含む */
  dwell: ScrollRange
}

/** 画面中央に届かない行を並べ直す間隔の上限 離しすぎると写真が画面から消えてから着く */
const MAX_EDGE_STEP_VIEWPORTS = 1 / 4
/** 小さな写真でもルート外の場所に気づけるように 基準点の両側でこれだけは見せる */
const EXCLUDED_SIDE_VIEWPORTS = 1 / 8

const isLocated = <Id extends string>(photo: LayoutPhoto<Id>): photo is LocatedPhoto<Id> =>
  photo.location !== undefined

export function placeRows<Id extends string>(
  photos: readonly LayoutPhoto<Id>[],
  page: PageMetrics,
): PlacedRow<Id>[] {
  // 撮影地点のない行も 前後の行が画面に入る境目を決めるので先に測る
  const rows = groupIntoRows(photos)
    .map((row, i, all) => ({
      photos: row.photos.filter(isLocated),
      bounds: { top: row.top, bottom: row.bottom },
      center: centerOf(row) - page.viewportHeight / 2,
      alone: aloneRange(row, all[i - 1], all[i + 1], page.viewportHeight),
    }))
    .filter(row => row.photos.length > 0)
  const ys = spreadAtPageEdges(
    rows.map(({ center }) => center),
    page,
  )
  return rows.map(({ photos, bounds, center, alone }, i) => {
    const y = ys[i]
    const isReachable = y === center
    const dwell =
      alone && isReachable
        ? { start: Math.min(alone.start, y), end: Math.max(alone.end, y) }
        : { start: y, end: y }
    return { photos, bounds, y, dwell }
  })
}

/** この行だけが画面に全部映っているスクロール範囲 */
function aloneRange(
  row: Bounds,
  previous: Bounds | undefined,
  next: Bounds | undefined,
  viewportHeight: number,
): ScrollRange | undefined {
  const start = Math.max(row.bottom - viewportHeight, previous?.bottom ?? -Infinity)
  const end = Math.min(row.top, (next?.top ?? Infinity) - viewportHeight)
  return start <= end ? { start, end } : undefined
}

/** 画面中央に届かない行を ページ端から 隣の届く行までの間に等間隔で並べ直す */
function spreadAtPageEdges(
  centers: readonly number[],
  { viewportHeight, maxScrollY }: PageMetrics,
): number[] {
  const topCount = centers.filter(y => y <= 0).length
  const bottomCount = centers.filter(y => y >= maxScrollY).length
  const reachable = centers.slice(topCount, centers.length - bottomCount)
  const stepIn = (room: number, count: number) =>
    Math.min(room / count, viewportHeight * MAX_EDGE_STEP_VIEWPORTS)
  // 届く行がなければ 上端と下端の行でページ全体を分け合う
  const sharedStep = stepIn(maxScrollY, topCount + bottomCount)
  const [first] = reachable
  const last = reachable.at(-1)
  const topStep = first === undefined ? sharedStep : stepIn(first, topCount)
  const bottomStep = last === undefined ? sharedStep : stepIn(maxScrollY - last, bottomCount)
  return [
    ...Array.from({ length: topCount }, (_, i) => i * topStep),
    ...reachable,
    ...Array.from(
      { length: bottomCount },
      (_, i) => maxScrollY - (bottomCount - 1 - i) * bottomStep,
    ),
  ]
}

/** ルート外の写真を含む行に 見せる範囲を割り当てる 含まない行は undefined にする */
export function allotExcludedRows<Id extends string>(
  rows: readonly PlacedRow<Id>[],
  isExcluded: (photo: LocatedPhoto<Id>) => boolean,
  { viewportHeight, maxScrollY }: PageMetrics,
): (ScrollRange | undefined)[] {
  // 通常の写真が一枚もなければ どこを読んでいても近いほうのルート外の写真を見せる
  const isRouteless = rows.every(row => row.photos.every(isExcluded))
  const halfHeight = viewportHeight / 2
  const side = viewportHeight * EXCLUDED_SIDE_VIEWPORTS
  /** 隣の行に食い込まない境目 */
  const middles = [0, ...rows.slice(1).map((row, i) => (rows[i].y + row.y) / 2), maxScrollY]

  const ranges = rows.map(({ photos, bounds, y, dwell }, i) => {
    if (!photos.some(isExcluded)) return undefined
    const [min, max] = [middles[i], middles[i + 1]]
    if (isRouteless) return { start: min, end: max }
    // 画面中央に写真があるか この行だけが画面にある間
    return {
      start: Math.max(min, Math.min(bounds.top - halfHeight, dwell.start, y - side)),
      end: Math.min(max, Math.max(bounds.bottom - halfHeight, dwell.end, y + side)),
    }
  })

  // ルート外の写真が続くときは 間の本文で通常のルートに戻らずに受け渡す
  for (let i = 1; i < rows.length; i++) {
    const [previous, next] = [ranges[i - 1], ranges[i]]
    const lastPhoto = rows[i - 1].photos.at(-1)
    if (!previous || !next || !lastPhoto) continue
    const isContinued = isExcluded(lastPhoto) && isExcluded(rows[i].photos[0])
    if (isContinued && next.start - previous.end < viewportHeight) {
      previous.end = next.start = middles[i]
    }
  }
  return ranges
}

/** 行に割り当てた範囲を撮影地点のある写真で等分し ルート外の写真の分を取り出す */
export function toExcludedRanges<Id extends string>(
  row: PlacedRow<Id>,
  { start, end }: ScrollRange,
  isExcluded: (photo: LocatedPhoto<Id>) => boolean,
): ExcludedRange<Id>[] {
  const edge = (order: number) => start + ((end - start) * order) / row.photos.length
  return row.photos.flatMap((photo, order) =>
    isExcluded(photo)
      ? { start: edge(order), end: edge(order + 1), photoId: photo.location.id }
      : [],
  )
}
