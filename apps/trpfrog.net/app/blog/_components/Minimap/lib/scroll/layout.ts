import {
  allotExcludedRows,
  type LayoutPhoto,
  type PageMetrics,
  placeRows,
  type ScrollRange,
  toExcludedRanges,
} from './rowPlacement'
import { createScrollAxis } from './scrollAxis'

/** 写真がルートのどこにあるか ルートに含めない写真は undefined */
type FindStop = (photoIndex: number) => { segment: number; distanceMeters: number } | undefined

/**
 * 仮想スクロール位置 [start, end) と そこで進むルートの範囲
 * stay は 1 枚の写真に留まり row は横並びの中を between は行の間を進む
 * gap はルートが切れた行間で 前の写真に留まる
 */
export interface LayoutSection extends ScrollRange {
  type: 'stay' | 'row' | 'between' | 'gap'
  fromPhotoIndex: number
  toPhotoIndex: number
}

/** 行の中で ルートがつながっている写真のまとまり */
interface Run {
  from: number
  to: number
}

/** 仮想スクロール位置に置いた行 範囲は最初は希望で 配分すると実際に使う幅になる */
interface RouteRow extends ScrollRange {
  runs: readonly Run[]
  y: number
}

/** 行間の移動に必ず残す幅は 基準点の間隔の半分か画面の半分の小さいほう */
const MOVE_RATIO = 1 / 2
/** 横並びの中の移動に先に確保する幅の割合 基準点の片側ごとに数える */
const ROW_SIDE_RATIO = 1 / 4

/** 本文のレイアウトから スクロール位置ごとに進むルートの範囲を決める */
export function createLayout<Id extends string>(
  photos: readonly LayoutPhoto<Id>[],
  findStop: FindStop,
  page: PageMetrics,
) {
  const rows = placeRows(photos, page)
  const isExcluded = ({ location }: { location: { index: number } }) => !findStop(location.index)
  const excludedRows = allotExcludedRows(rows, isExcluded, page)
  const excludedRanges = rows
    .flatMap((row, i) => {
      const range = excludedRows[i]
      return range ? toExcludedRanges(row, range, isExcluded) : []
    })
    // ページの一番下で通常のルートに戻らないようにする
    .map(range => (range.end >= page.maxScrollY ? { ...range, end: page.maxScrollY + 1 } : range))
  const axis = createScrollAxis(excludedRanges)
  const toVirtual = (scrollY: number) => axis.at(scrollY).virtualY

  const routeRows = rows.flatMap((row, i): RouteRow[] => {
    const indexes = row.photos.filter(photo => !isExcluded(photo)).map(p => p.location.index)
    if (indexes.length === 0) return []
    const { start, end } = excludedRows[i] ?? row.dwell
    const range = { start: toVirtual(start), end: toVirtual(end) }
    // ルート外の写真に幅を譲った行は 残った幅の真ん中を基準にする
    const y = excludedRows[i] ? (range.start + range.end) / 2 : toVirtual(row.y)
    return [{ runs: splitAtBreaks(indexes, findStop), y, ...range }]
  })
  const pageRange = { start: toVirtual(0), end: toVirtual(page.maxScrollY) }
  const allocated = allocateWidths(routeRows, findStop, pageRange, page.viewportHeight)
  return { axis, excludedRanges, sections: toSections(allocated, findStop) }
}

/** 横並びの中でルートが切れていれば分ける */
function splitAtBreaks(photoIndexes: readonly number[], findStop: FindStop): Run[] {
  const runs: Run[] = []
  for (const index of photoIndexes) {
    const run = runs.at(-1)
    if (run && isSameSegment(run.to, index, findStop)) run.to = index
    else runs.push({ from: index, to: index })
  }
  return runs
}

const isSameSegment = (a: number, b: number, findStop: FindStop) =>
  findStop(a)?.segment === findStop(b)?.segment

const firstPhotoIndex = ({ runs }: RouteRow) => runs[0].from
const lastPhotoIndex = ({ runs }: RouteRow) => runs[runs.length - 1].to

/** 行に留まる幅を 移動に要る幅を残せるところまで縮める */
function allocateWidths(
  rows: readonly RouteRow[],
  findStop: FindStop,
  page: ScrollRange,
  viewportHeight: number,
): RouteRow[] {
  /** 複数の写真を順に見せる行には 希望がなくても幅が要る */
  const requiredSide = ({ runs }: RouteRow, room: number) =>
    runs.length > 1 || runs[0].from !== runs[0].to
      ? Math.min(room, viewportHeight) * ROW_SIDE_RATIO
      : 0
  const isMoving = (from: number, to: number) =>
    isSameSegment(from, to, findStop) &&
    findStop(from)?.distanceMeters !== findStop(to)?.distanceMeters

  const allocated = rows.map(row => ({
    ...row,
    // ページ端の側には分け合う相手がいない
    start: Math.max(page.start, Math.min(row.start, row.y - requiredSide(row, row.y - page.start))),
    end: Math.min(page.end, Math.max(row.end, row.y + requiredSide(row, page.end - row.y))),
  }))
  for (let i = 1; i < rows.length; i++) {
    const [previous, next] = [rows[i - 1], rows[i]]
    const room = next.y - previous.y
    const moveWidth = isMoving(lastPhotoIndex(previous), firstPhotoIndex(next))
      ? Math.min(room, viewportHeight) * MOVE_RATIO
      : 0
    const required = [requiredSide(previous, room), requiredSide(next, room)]
    const wanted = [
      Math.max(previous.end - previous.y - required[0], 0),
      Math.max(next.y - next.start - required[1], 0),
    ]
    const spare = room - moveWidth - required[0] - required[1]
    const scale = Math.min(spare / (wanted[0] + wanted[1] || 1), 1)
    allocated[i - 1].end = previous.y + required[0] + wanted[0] * scale
    // 幅を使い切ったときに 端数で前の行と重ならないようにする
    allocated[i].start = Math.max(next.y - required[1] - wanted[1] * scale, allocated[i - 1].end)
  }
  return allocated
}

/** 行と行間を すき間なく順に並べる */
function toSections(rows: readonly RouteRow[], findStop: FindStop): LayoutSection[] {
  return rows.flatMap((row, i) => {
    const edge = (order: number) =>
      order === row.runs.length
        ? row.end
        : row.start + ((row.end - row.start) * order) / row.runs.length
    const sections = row.runs.map(({ from, to }, order): LayoutSection => ({
      type: from === to ? 'stay' : 'row',
      start: edge(order),
      end: edge(order + 1),
      fromPhotoIndex: from,
      toPhotoIndex: to,
    }))
    const next = rows[i + 1]
    if (!next) return sections
    const from = lastPhotoIndex(row)
    const to = firstPhotoIndex(next)
    const interval = { start: row.end, end: next.start, fromPhotoIndex: from }
    return isSameSegment(from, to, findStop)
      ? [...sections, { type: 'between', ...interval, toPhotoIndex: to }]
      : [...sections, { type: 'gap', ...interval, toPhotoIndex: from }]
  })
}
