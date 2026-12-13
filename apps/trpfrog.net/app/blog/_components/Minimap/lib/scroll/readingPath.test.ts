// @vitest-environment node
import { describe, expect, it } from 'vite-plus/test'

import { createRoute, type RoutePhoto } from '../route/route'
import { createReadingPath } from './readingPath'

const H = 800
const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180

interface Photo extends Pick<RoutePhoto, 'route' | 'direction'> {
  /** 画面中央と一致するスクロール位置 */
  y?: number
  height?: number
  /** 出発点からの距離 */
  meters?: number
}

/** y に撮影地点を並べた記事 y のない写真は本文に表示されていない */
function article(photos: Photo[], maxScrollY = 10_000) {
  const route = createRoute(
    photos.map(({ meters = 0, route, direction }) => ({
      lat: meters / METERS_PER_DEGREE,
      lng: 0,
      route,
      direction,
    })),
  )
  const layoutPhotos = photos.flatMap(({ y, height = 400, meters }, index) => {
    if (y === undefined) return []
    const top = y + H / 2 - height / 2
    const location = meters === undefined ? undefined : { id: `photo-${index}`, index }
    return { top, bottom: top + height, location }
  })
  const path = createReadingPath({
    route,
    photos: layoutPhotos,
    page: { viewportHeight: H, maxScrollY },
  })
  const at = (y: number) => {
    const reading = path.at(y)
    if (!reading) throw new Error('現在地がありません')
    const { position } = reading
    return {
      ...reading,
      photo: position.nearestPhotoIndex,
      meters: position.type === 'on-route' ? position.distanceMeters : undefined,
      segment: position.type === 'on-route' ? position.segment : undefined,
    }
  }
  return { ...path, at, maxScrollY }
}

/** 0 以上 1 未満の値を返す 同じ種からは同じ列になる */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31
    return state / 2 ** 31
  }
}

describe('単独写真', () => {
  it('画面中央に来たら撮影地点に静止し 間では全体を使って加減速する', () => {
    const { at } = article([
      { y: 1000, meters: 0 },
      { y: 1450, meters: 1000 },
    ])
    expect(at(1000)).toMatchObject({ photo: 0, meters: 0, speed: 0, acceleration: 0 })
    expect(at(1225).meters).toBeCloseTo(500)
    expect(at(1450)).toMatchObject({ photo: 1, speed: 0, acceleration: 0 })
    expect(at(1450).meters).toBeCloseTo(1000)
  })

  it('この写真だけが画面にある間は留まる', () => {
    const { at } = article([
      { y: 1000, meters: 0 },
      { y: 3000, meters: 500 },
    ])
    // 400px の写真が 800px の画面に収まっているのは前後 200px
    expect(at(1200)).toMatchObject({ meters: 0, speed: 0 })
    expect(at(1300).meters).toBeGreaterThan(0)
  })

  it('滞在したい幅が広くても 移動には間隔か画面の半分を残す', () => {
    const { sections } = article([
      { y: 1000, meters: 0, height: 10 },
      { y: 1450, meters: 2000, height: 10 },
      { y: 4000, meters: 4000, height: 10 },
    ])
    const moves = sections.filter(({ type }) => type === 'between')
    expect(moves[0].end - moves[0].start).toBeGreaterThanOrEqual(225)
    expect(moves[1].end - moves[1].start).toBeGreaterThanOrEqual(H / 2)
  })

  it('途中の写真が表示されていなければ ルートに沿ってその地点を通り過ぎる', () => {
    const { at } = article([{ y: 1000, meters: 0 }, { meters: 300 }, { y: 1450, meters: 0 }])
    expect(at(1225).meters).toBeCloseTo(300)
    expect(at(1225).photo).toBe(1)
    expect(at(1450)).toMatchObject({ photo: 2 })
    expect(at(1450).meters).toBeCloseTo(600)
  })
})

describe('横並び', () => {
  const row = [
    { y: 2000, meters: 500 },
    { y: 2000, meters: 600 },
    { y: 2000, meters: 1000 },
  ]
  const around = [{ y: 1000, meters: 0 }, ...row, { y: 3000, meters: 1500 }]

  it('先頭から末尾まで進み 途中の写真では止まらない', () => {
    const { at, sections } = article(around)
    const section = sections.find(({ type }) => type === 'row')
    if (!section) throw new Error('横並びの区間がありません')
    expect(at(section.start).meters).toBeCloseTo(500)
    expect(at(section.end).meters).toBeCloseTo(1000)
    const speeds = Array.from(
      { length: 21 },
      (_, i) => at(section.start + ((section.end - section.start) * i) / 20).speed,
    )
    expect(Math.min(...speeds)).toBeGreaterThan(0)
  })

  it('幅の違う行と行間の境目でも 位置と速度と加速度がつながる', () => {
    const { at, sections } = article([...around, { y: 3300, meters: 9000 }])
    for (const { start } of sections.slice(1)) {
      const [left, right] = [at(start - 1e-6), at(start + 1e-6)]
      expect(right.meters).toBeCloseTo(left.meters ?? NaN, 4)
      expect(right.speed).toBeCloseTo(left.speed, 6)
      expect(right.acceleration).toBeCloseTo(left.acceleration, 6)
    }
  })

  it('途中の写真を足しても 距離の進み方は変わらない', () => {
    const withMiddle = article(around)
    const withoutMiddle = article(around.filter(({ meters }) => meters !== 600))
    for (let y = 900; y <= 3100; y += 37) {
      expect(withMiddle.at(y).meters).toBeCloseTo(withoutMiddle.at(y).meters ?? NaN, 6)
    }
  })

  it('密集していて滞在したい幅がなくても 行の中と行間の両方に幅を残す', () => {
    const { sections } = article([
      { y: 1000, height: 440, meters: 0 },
      { y: 1000, height: 440, meters: 50 },
      { y: 1450, height: 440, meters: 100 },
      { y: 1450, height: 440, meters: 150 },
    ])
    expect(sections.map(({ type }) => type)).toEqual(['row', 'between', 'row'])
    for (const { start, end } of sections) expect(end - start).toBeGreaterThanOrEqual(225)
  })

  it('同じ場所の写真が並んでいれば 動かずに向きだけを順に変える', () => {
    const { at, sections } = article([
      { y: 2000, meters: 0, direction: 0 },
      { y: 2000, meters: 0, direction: 90 },
    ])
    const [{ start, end }] = sections
    expect(at(start).position).toMatchObject({ direction: 0, distanceMeters: 0 })
    expect(at((start + end) / 2).position.direction).toBeCloseTo(45)
    expect(at(end).photo).toBe(1)
  })

  it('撮影地点のない写真も行の高さに含める', () => {
    const { at } = article([
      { y: 1000, meters: 0 },
      { y: 2000, meters: 500, height: 400 },
      { y: 2300, height: 1000 },
    ])
    // 行は 1800 から 2800 までなので 中央は 2300
    expect(at(2000).meters).toBeLessThan(499)
    expect(at(2300).meters).toBeCloseTo(500)
  })
})

describe('route=break', () => {
  const photos: Photo[] = [
    { y: 1000, meters: 0 },
    { y: 2000, meters: 500 },
    { y: 3000, meters: 20_000, route: 'break' },
    { y: 4000, meters: 20_500 },
  ]

  it('行間では前の写真に留まり 次の写真に着いたところで移る', () => {
    const { at, sections } = article(photos)
    const gap = sections.find(({ type }) => type === 'gap')
    if (!gap) throw new Error('切れた区間がありません')
    expect(at(gap.end - 0.01)).toMatchObject({ photo: 1, segment: 0, speed: 0 })
    expect(at(gap.end)).toMatchObject({ photo: 2, segment: 1, meters: 0, speed: 0 })
    expect(at(3500).meters).toBeCloseTo(250)
  })

  it('横並びの途中で切れていれば 幅を分けて順に見せる', () => {
    const { at, sections } = article([
      { y: 2000, meters: 0 },
      { y: 2000, meters: 100 },
      { y: 2000, meters: 5000, route: 'break' },
    ])
    expect(sections.map(({ type }) => type)).toEqual(['row', 'stay'])
    const border = sections[1].start
    expect(at(border - 0.01)).toMatchObject({ photo: 1, segment: 0 })
    expect(at(border)).toMatchObject({ photo: 2, segment: 1 })
  })
})

describe('route=exclude', () => {
  const past = (y: number): Photo => ({ y, meters: 90_000, route: 'exclude' })

  it('表示中はその写真に切り替え 前後のルートは写真がないときと同じ曲線でたどる', () => {
    const { at, excludedRanges } = article([
      { y: 1000, meters: 0 },
      past(2000),
      { y: 3000, meters: 1000 },
    ])
    const [{ start, end }] = excludedRanges
    expect(at(start)).toMatchObject({ photo: 1, position: { type: 'off-route' } })
    expect(at(end - 0.01).photo).toBe(1)
    const [leaving, returning] = [at(start - 1e-6), at(end)]
    expect(returning.meters).toBeCloseTo(leaving.meters ?? NaN, 3)
    expect(returning.speed).toBeCloseTo(leaving.speed, 6)
    expect(returning.acceleration).toBeCloseTo(leaving.acceleration, 6)
    expect(returning.speed).toBeGreaterThan(0.5)
  })

  it('続いていれば間で通常のルートに戻らず 逆向きでも同じ写真を見せる', () => {
    const { at } = article([
      { y: 1000, meters: 0 },
      past(2000),
      past(2600),
      { y: 3600, meters: 1000 },
    ])
    const seen = (from: number, to: number) =>
      Array.from({ length: 601 }, (_, i) => at(from + ((to - from) * i) / 600).photo)
    const isRepeated = (photo: number, i: number, all: number[]) => photo === all[i - 1]
    expect(seen(2000, 2600).filter((...args) => !isRepeated(...args))).toEqual([1, 2])
    expect(seen(2600, 2000)).toEqual(seen(2000, 2600).reverse())
  })

  it.each([
    { name: '先頭', order: 0, min: 0, max: 25 },
    { name: '途中', order: 1, min: 30, max: 50 },
    { name: '末尾', order: 2, min: 55, max: 80 },
  ])('横並びに混ざっていれば その順番が来たところで見せる ($name)', ({ order, min, max }) => {
    const row: Photo[] = [
      { y: 2000, meters: 0 },
      { y: 2000, meters: 80 },
    ]
    const { at, excludedRanges } = article([
      { y: 1000, meters: -500 },
      ...row.toSpliced(order, 0, past(2000)),
      { y: 3000, meters: 580 },
    ])
    const [{ start, end }] = excludedRanges
    expect(at((start + end) / 2).photo).toBe(1 + order)
    // 出発点から 500m で横並びの先頭に着く
    const meters = (at(end).meters ?? NaN) - 500
    expect(meters).toBeGreaterThanOrEqual(min)
    expect(meters).toBeLessThanOrEqual(max)
  })

  it('除外写真のすぐ後でルートが切れていても 切れ目は通らない', () => {
    const { at } = article([
      { y: 1000, meters: 0 },
      past(2000),
      { y: 3000, meters: 20_000, route: 'break' },
    ])
    expect(at(1600)).toMatchObject({ photo: 0, meters: 0 })
    expect(at(2000).photo).toBe(1)
    expect(at(2500)).toMatchObject({ photo: 0, meters: 0 })
    expect(at(3000)).toMatchObject({ photo: 2, meters: 0 })
  })

  it('ルート外の写真しかないページでは いつも近いほうの写真を見せる', () => {
    const { at, maxScrollY } = article([past(1000), past(3000)])
    expect([0, 1000, 1999, 2001, 3000, maxScrollY].map(y => at(y).photo)).toEqual([
      0, 0, 0, 1, 1, 1,
    ])
  })
})

describe('ページ端', () => {
  it('中央に届かない写真も 端から順に見せる', () => {
    const maxScrollY = 2000
    const { at } = article(
      [
        { y: -300, meters: 0 },
        { y: -50, meters: 100 },
        { y: 1000, meters: 500 },
        { y: 2050, meters: 900 },
        { y: 2300, meters: 1000 },
      ],
      maxScrollY,
    )
    expect(at(0)).toMatchObject({ photo: 0, meters: 0 })
    expect(at(H / 4).meters).toBeCloseTo(100)
    expect(at(1000).meters).toBeCloseTo(500)
    expect(at(maxScrollY - H / 4).meters).toBeCloseTo(900)
    expect(at(maxScrollY).meters).toBeCloseTo(1000)
  })

  it('端で引っ張ってページの外に出ても 端の位置に留まる', () => {
    const { at, maxScrollY } = article([
      { y: 0, meters: 0 },
      { y: 10_000, meters: 90_000, route: 'exclude' },
    ])
    expect(at(-80)).toEqual(at(0))
    expect(at(maxScrollY + 80)).toEqual(at(maxScrollY))
    expect(at(maxScrollY).photo).toBe(1)
  })

  it('スクロールできないページでは 画面中央に近い通常の写真に留まる', () => {
    const photos: Photo[] = [
      { y: -250, height: 100, meters: 0 },
      { y: 100, height: 100, meters: 100 },
      { y: 0, height: 50, meters: 9000, route: 'exclude' },
    ]
    expect(article(photos, 0).at(0)).toMatchObject({ photo: 1, speed: 0 })
    expect(article(photos.slice(2), 0).at(0).photo).toBe(0)
  })

  it('撮影地点のある写真がなければ現在地はない', () => {
    expect(() => article([{ y: 1000 }]).at(1000)).toThrow('現在地がありません')
    expect(() => article([], 0).at(0)).toThrow('現在地がありません')
  })
})

describe('どんなレイアウトでも守る性質', () => {
  /** 密集や重なりや同じ場所や画面外を混ぜた記事 */
  function randomArticle(seed: number) {
    const random = createRandom(seed)
    const pick = <T>(values: readonly T[]) => values[Math.floor(random() * values.length)]
    let y = pick([-600, -100, 0, 500])
    let meters = 0
    const photos = Array.from({ length: 2 + Math.floor(random() * 12) }, (): Photo => {
      y += pick([0, 0, 0.4, 3, 120, 450, 900, 2500]) * (0.5 + random())
      meters += pick([0, 0, 0.01, 1.11, 80, 600, 5000])
      const route = pick([undefined, undefined, undefined, 'exclude', 'break'] as const)
      const isShown = random() > 0.15
      return {
        y: isShown ? y : undefined,
        height: pick([0, 30, 300, 600, 1500]),
        meters: random() > 0.1 ? meters : undefined,
        route,
      }
    })
    return article(photos, pick([2, 300, 3000, Math.max(y + pick([-200, 0, 900]), 5)]))
  }

  const seeds = Array.from({ length: 400 }, (_, i) => i + 1)

  it('区間がすき間なく並び 距離の進む区間には必ず幅がある', () => {
    for (const seed of seeds) {
      const { sections } = randomArticle(seed)
      const widths = sections.map(({ start, end }) => end - start)
      expect(Math.min(0, ...widths)).toBe(0)
      expect(sections.slice(1).map(({ start }) => start)).toEqual(
        sections.slice(0, -1).map(({ end }) => end),
      )
      const rowWidths = widths.filter((_, i) => sections[i].type === 'row')
      expect(rowWidths.filter(width => width <= 0)).toEqual([])
    }
  })

  it('下へ読み進めると 距離も区間も前には戻らない', () => {
    for (const seed of seeds) {
      const { at, sections, maxScrollY } = randomArticle(seed)
      if (sections.length === 0) continue
      const readings = Array.from({ length: 501 }, (_, i) => at((maxScrollY * i) / 500))
      for (const { speed, acceleration } of readings) {
        expect(speed).toBeGreaterThanOrEqual(0)
        expect(Number.isFinite(speed) && Number.isFinite(acceleration)).toBe(true)
      }
      const onRoute = readings.filter(({ segment }) => segment !== undefined)
      const isBackward = onRoute.filter(({ segment = 0, meters = 0 }, i) => {
        const { segment: previousSegment = 0, meters: previousMeters = 0 } = onRoute[i - 1] ?? {}
        return (
          segment < previousSegment ||
          (segment === previousSegment && meters < previousMeters - 1e-6)
        )
      })
      expect(isBackward).toEqual([])
    }
  })
})
