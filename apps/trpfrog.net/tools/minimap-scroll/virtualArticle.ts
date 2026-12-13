import { createRoute, type RoutePhoto } from '../../app/blog/_components/Minimap/lib/route/route'
import {
  createReadingPath,
  type ReadingPath,
} from '../../app/blog/_components/Minimap/lib/scroll/readingPath'
import {
  createScrollCurve,
  type CurveSample,
} from '../../app/blog/_components/Minimap/lib/scroll/scrollCurve'

const VIEWPORT_HEIGHT = 800
const PHOTO_HEIGHT = 400
const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180

interface PhotoSpec {
  name: string
  /** 一つ前の写真からの道のり（m） */
  walk?: number
  /** 一つ前の写真との基準点の間隔（px） 0 なら横並び */
  gap?: number
  height?: number
  route?: RoutePhoto['route']
  /** 閉じた折りたたみの中にある */
  isCollapsed?: boolean
}

/** 確かめたい並びを一つの記事につなげる 各場面の最初の gap が前の場面との間隔になる */
const scenes: { title: string; photos: PhotoSpec[] }[] = [
  { title: '単独 → 単独', photos: [{ name: 'A' }, { name: 'B', walk: 300, gap: 1000 }] },
  {
    title: '単独 → 横並び → 単独',
    photos: [
      { name: 'C', walk: 250, gap: 1000 },
      { name: 'D', walk: 200, gap: 900 },
      { name: 'E', walk: 60 },
      { name: 'F', walk: 240 },
      { name: 'G', walk: 250, gap: 900 },
    ],
  },
  {
    title: '横並び → 横並び',
    photos: [
      { name: 'H', walk: 200, gap: 900 },
      { name: 'I', walk: 150 },
      { name: 'J', walk: 200, gap: 600 },
      { name: 'K', walk: 150 },
    ],
  },
  {
    title: '高さの違う横並び',
    photos: [
      { name: 'L', walk: 200, gap: 1100, height: 1000 },
      { name: 'M', walk: 150, height: 600 },
    ],
  },
  {
    title: '密集',
    photos: [
      { name: 'N', walk: 100, gap: 1000 },
      { name: 'O', walk: 100, gap: 450 },
      { name: 'P', walk: 100, gap: 450 },
      { name: 'Q', walk: 100, gap: 450 },
    ],
  },
  {
    title: 'Disney の配置（同じ場所 → 1.11m）',
    photos: [
      { name: 'R', walk: 25, gap: 900 },
      { name: 'S', walk: 0, gap: 600 },
      { name: 'T', walk: 1.11 },
      { name: 'U', walk: 400, gap: 700 },
    ],
  },
  {
    title: '折りたたみの中の写真',
    photos: [
      { name: 'V', walk: 300, gap: 900, isCollapsed: true },
      { name: 'W', walk: 300, gap: 900 },
    ],
  },
  {
    title: 'route=exclude',
    photos: [
      { name: 'X（ルート外）', walk: 9000, gap: 900, route: 'exclude' },
      { name: 'Y', walk: 600, gap: 900 },
    ],
  },
  {
    title: 'route=break',
    photos: [
      { name: 'Z（分断）', walk: 20_000, gap: 1000, route: 'break' },
      { name: 'a', walk: 300, gap: 900 },
    ],
  },
  {
    title: '3km 超 → 10m → 600m',
    photos: [
      { name: 'b', walk: 3500, gap: 1000 },
      { name: 'c', walk: 50 },
      { name: 'd', walk: 10, gap: 900 },
      { name: 'e', walk: 50 },
      { name: 'f', walk: 600, gap: 900 },
    ],
  },
]

export interface ArticlePhoto extends PhotoSpec {
  index: number
  y: number
  top: number
  bottom: number
}

const placePhotos = (): { photos: ArticlePhoto[]; scenes: { title: string; y: number }[] } => {
  let y = 400
  const photos: ArticlePhoto[] = []
  const starts = scenes.map(scene => {
    for (const spec of scene.photos) {
      y += spec.gap ?? 0
      const height = spec.height ?? PHOTO_HEIGHT
      const top = y + (VIEWPORT_HEIGHT - height) / 2
      photos.push({ ...spec, index: photos.length, y, top, bottom: top + height })
    }
    return { title: scene.title, y: photos[photos.length - scene.photos.length].y }
  })
  return { photos, scenes: starts }
}

export const article = placePhotos()
export const maxScrollY = (article.photos.at(-1)?.y ?? 0) + 400

/** 道のりの順に赤道の上へ並べる ルート外の写真は後ろの写真の道のりに数えない */
function toRoutePhotos(): RoutePhoto[] {
  let meters = 0
  return article.photos.map(({ walk = 0, route }) => {
    const here = meters + walk
    if (route !== 'exclude') meters = here
    return { lat: 0, lng: here / METERS_PER_DEGREE, route }
  })
}

const route = createRoute(toRoutePhotos())

/** 記事の始めからの道のり 分断したところは 0m として足す */
const segmentStarts = route.segments.map(() => 0)
for (const { index } of article.photos) {
  const stop = route.stopAt(index)
  if (stop && stop.segment + 1 < segmentStarts.length) {
    segmentStarts[stop.segment + 1] = segmentStarts[stop.segment] + stop.distanceMeters
  }
}

export interface TraceSample extends CurveSample {
  scrollY: number
  /** 線をつないでよい範囲 変わったところで表示が飛ぶ */
  group: string
  isExcluded: boolean
  photoName: string
}

export interface Trace {
  path: ReadingPath
  at: (scrollY: number) => TraceSample
}

/** 折りたたみの開閉で写真の位置は変えず 曲線だけを見比べられるようにする */
function createTrace(isDetailsOpen: boolean): Trace {
  const path = createReadingPath({
    route,
    photos: article.photos
      .filter(photo => isDetailsOpen || !photo.isCollapsed)
      .map(({ name, index, top, bottom }) => ({ top, bottom, location: { id: name, index } })),
    page: { viewportHeight: VIEWPORT_HEIGHT, maxScrollY },
  })
  let lastMeters = 0
  const at = (scrollY: number): TraceSample => {
    const reading = path.at(scrollY)
    if (!reading) throw new Error('仮想記事に撮影地点がありません')
    const { position, speed, acceleration } = reading
    const isExcluded = position.type === 'off-route'
    if (!isExcluded) lastMeters = segmentStarts[position.segment] + position.distanceMeters
    return {
      scrollY,
      speed,
      acceleration,
      distanceMeters: lastMeters,
      isExcluded,
      group: isExcluded ? `photo-${position.nearestPhotoIndex}` : `route-${position.segment}`,
      photoName: article.photos[position.nearestPhotoIndex].name,
    }
  }
  return { path, at }
}

export const closed = createTrace(false)
export const opened = createTrace(true)

/** ルート外の写真で止まってから歩き直す 以前の案 */
function createStoppingCurve() {
  const [{ start, end }] = closed.path.excludedRanges
  const move = closed.path.sections.find(
    ({ type, start: from, end: to }) => type === 'between' && from <= start && start < to,
  )
  if (!move) throw new Error('ルート外の写真を挟む行間がありません')
  const moveEnd = move.end + (end - start)
  const point = (y: number, stop = false) => ({
    y,
    distanceMeters: closed.at(y).distanceMeters,
    stop,
  })
  const middle = closed.at(start - 0.001).distanceMeters
  const curve = createScrollCurve([
    point(move.start, true),
    { y: start, distanceMeters: middle, stop: true },
    { y: end, distanceMeters: middle, stop: true },
    point(moveEnd, true),
  ])
  return { start: move.start, end: moveEnd, at: curve.at }
}

export const stopping = createStoppingCurve()
