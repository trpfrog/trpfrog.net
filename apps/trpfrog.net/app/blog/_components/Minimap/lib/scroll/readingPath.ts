import type { Route, RoutePosition } from '../route/route'
import { createLayout, type LayoutSection } from './layout'
import { centerOf } from './photoRows'
import type { LayoutPhoto, PageMetrics } from './rowPlacement'
import type { ExcludedRange } from './scrollAxis'
import { createScrollCurve, type ScrollPoint } from './scrollCurve'

/** スクロール位置に対応する現在地 */
export interface Reading {
  position: RoutePosition
  /** 進んでいる区間 ルート外の写真を見せている間とスクロールできないページでは undefined */
  section?: LayoutSection
  /** 仮想スクロール位置で微分した速度（m/px）と加速度（m/px²） */
  speed: number
  acceleration: number
}

export interface ReadingPath<Id extends string = string> {
  /** 撮影地点のある写真が一枚もなければ undefined */
  at: (scrollY: number) => Reading | undefined
  excludedRanges: readonly ExcludedRange<Id>[]
  sections: readonly LayoutSection[]
}

const atRest = (position: RoutePosition): Reading => ({ position, speed: 0, acceleration: 0 })

/** ルートと本文のレイアウトから スクロール位置を現在地に対応づける レイアウトが変わるまで使い回せる */
export function createReadingPath<Id extends string>({
  route,
  photos,
  page,
}: {
  route: Pick<Route, 'stopAt' | 'atPhoto' | 'between'>
  photos: readonly LayoutPhoto<Id>[]
  page: PageMetrics
}): ReadingPath<Id> {
  if (page.maxScrollY < MIN_SCROLLABLE_PX) {
    const index = findRepresentative(route, photos, page)
    const reading = index === undefined ? undefined : atRest(route.atPhoto(index))
    return { at: () => reading, excludedRanges: [], sections: [] }
  }

  const { axis, excludedRanges, sections } = createLayout(photos, route.stopAt, page)
  const curves = createSegmentCurves(sections, route.stopAt)
  const photoIndexes = new Map(photos.map(({ location }) => [location?.id, location?.index]))

  const at = (rawScrollY: number): Reading | undefined => {
    // 端で引っ張ったときに ページの外へ出るブラウザがある
    const scrollY = Math.min(Math.max(rawScrollY, 0), page.maxScrollY)
    const { virtualY, excludedPhotoId } = axis.at(scrollY)
    const excludedIndex = excludedPhotoId && photoIndexes.get(excludedPhotoId)
    if (excludedIndex !== undefined) return atRest(route.atPhoto(excludedIndex))

    const section = sections.findLast(({ start }) => start <= virtualY) ?? sections[0]
    const from = section && route.stopAt(section.fromPhotoIndex)
    const to = section && route.stopAt(section.toPhotoIndex)
    const curve = from && curves.get(from.segment)
    if (!from || !to || !curve) return undefined
    const { distanceMeters, speed, acceleration } = curve.at(virtualY)
    const width = section.end - section.start
    const progress = width > 0 ? Math.min(Math.max((virtualY - section.start) / width, 0), 1) : 0
    const position = route.between(from, to, { distanceMeters, progress })
    return { position, section, speed, acceleration }
  }

  return { at, excludedRanges, sections }
}

const MIN_SCROLLABLE_PX = 1

/** スクロールできないページで見せる 画面中央に一番近い写真 ルート上の写真を優先する */
function findRepresentative(
  route: Pick<Route, 'stopAt'>,
  photos: readonly LayoutPhoto[],
  { viewportHeight }: PageMetrics,
): number | undefined {
  const candidates = photos.flatMap(photo =>
    photo.location
      ? {
          index: photo.location.index,
          isExcluded: !route.stopAt(photo.location.index),
          distance: Math.abs(centerOf(photo) - viewportHeight / 2),
        }
      : [],
  )
  candidates.sort((a, b) => Number(a.isExcluded) - Number(b.isExcluded) || a.distance - b.distance)
  return candidates[0]?.index
}

/** つながった区間ごとに 行と行間の境界を通る移動曲線を作る */
function createSegmentCurves(sections: readonly LayoutSection[], stopAt: Route['stopAt']) {
  const pointsBySegment = new Map<number, ScrollPoint[]>()
  for (const { type, start, end, fromPhotoIndex, toPhotoIndex } of sections) {
    const from = stopAt(fromPhotoIndex)
    const to = stopAt(toPhotoIndex)
    // 切れた行間では 前の区間の曲線の終点に留まる
    if (!from || !to || type === 'gap') continue
    const points = pointsBySegment.get(from.segment) ?? []
    pointsBySegment.set(from.segment, points)
    const stop = type === 'stay'
    addPoint(points, { y: start, distanceMeters: from.distanceMeters, stop })
    addPoint(points, { y: end, distanceMeters: to.distanceMeters, stop })
  }
  return new Map([...pointsBySegment].map(([id, points]) => [id, createScrollCurve(points)]))
}

/** 隣の区間と共有する境界は一つの点にまとめる どちらかが止まるならそこで止まる */
function addPoint(points: ScrollPoint[], point: ScrollPoint) {
  const last = points.at(-1)
  if (last?.y === point.y) last.stop ||= point.stop
  else points.push(point)
}
