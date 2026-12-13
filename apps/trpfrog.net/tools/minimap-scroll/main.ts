import type { LayoutSection } from '../../app/blog/_components/Minimap/lib/scroll/layout'
import {
  article,
  closed,
  maxScrollY,
  opened,
  stopping,
  type Trace,
  type TraceSample,
} from './virtualArticle'

const PX_PER_SCROLL = 0.14
const SAMPLE_STEP_PX = 2
const HEADER_HEIGHT = 44
const LABEL_WIDTH = 270
const BAND_WIDTH = 64
const PANEL_GAP = 28

type BandName = LayoutSection['type'] | 'excluded'
const bands: Record<BandName, { label: string; color: string }> = {
  stay: { label: '滞在', color: 'var(--stay)' },
  row: { label: '横並び', color: 'var(--row)' },
  between: { label: '行間', color: 'var(--between)' },
  gap: { label: '分断', color: 'var(--gap)' },
  excluded: { label: 'ルート外', color: 'var(--excluded)' },
}

type LineName = 'closed' | 'opened' | 'stopping'
const lines: Record<LineName, { label: string; color: string; dash: string }> = {
  closed: { label: '折りたたみを閉じたとき', color: 'var(--ink)', dash: '' },
  opened: { label: '折りたたみを開いたとき', color: 'var(--opened)', dash: '' },
  stopping: { label: 'ルート外の写真で止まる以前の案', color: 'var(--ink-2)', dash: '4 3' },
}

const svgElement = (name: string, attributes: Record<string, string | number>, text?: string) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value))
  if (text !== undefined) element.textContent = text
  return element
}

const query = <T extends Element>(selector: string) => {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`${selector} がありません`)
  return element
}

const toY = (scrollY: number) => HEADER_HEIGHT + scrollY * PX_PER_SCROLL
/** 境界のすぐ隣を測ったときの ごく小さなずれは 0 とみなす */
const NEGLIGIBLE = 1e-6
const formatNumber = (value: number) => {
  if (Math.abs(value) < NEGLIGIBLE) return '0'
  return Math.abs(value) >= 1 ? value.toFixed(2) : value.toPrecision(3)
}

const sampleRange = <T>(start: number, end: number, at: (y: number) => T): T[] =>
  Array.from({ length: Math.floor((end - start) / SAMPLE_STEP_PX) + 1 }, (_, i) =>
    at(start + i * SAMPLE_STEP_PX),
  )

const traces = {
  closed: sampleRange(0, maxScrollY, closed.at),
  opened: sampleRange(0, maxScrollY, opened.at),
  stopping: sampleRange(stopping.start, stopping.end, (scrollY): TraceSample => ({
    ...stopping.at(scrollY),
    scrollY,
    group: 'stopping',
    isExcluded: false,
    photoName: '',
  })),
}

type Measure = 'distanceMeters' | 'speed' | 'acceleration'

/** 10m の区間と 3km の区間を見比べられるように 0 の近くだけを引き伸ばす */
const symlog = (unit: number) => (value: number) =>
  Math.sign(value) * Math.log10(1 + Math.abs(value) / unit)

const panels: {
  measure: Measure
  title: string
  width: number
  scale: (value: number) => number
  ticks: number[]
}[] = [
  {
    measure: 'distanceMeters',
    title: '累積移動距離 s（m）',
    width: 420,
    scale: value => value,
    ticks: [0, 2000, 4000, 6000, 8000],
  },
  {
    measure: 'speed',
    title: '速度 ds/dy（m/px・対数目盛）',
    width: 240,
    scale: symlog(0.01),
    ticks: [0, 0.01, 0.1, 1, 10],
  },
  {
    measure: 'acceleration',
    title: '加速度 d²s/dy²（m/px²・対数目盛）',
    width: 260,
    scale: symlog(0.0001),
    ticks: [-0.1, -0.001, 0, 0.001, 0.1],
  },
]

function drawChart() {
  const panelsWidth = panels.reduce((total, { width }) => total + width + PANEL_GAP, 0)
  const width = LABEL_WIDTH + BAND_WIDTH + PANEL_GAP + panelsWidth
  const height = toY(maxScrollY) + 12
  const svg = svgElement('svg', {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'スクロール位置ごとの累積移動距離と速度と加速度',
  })

  drawArticle(svg, width)
  const bandX = LABEL_WIDTH
  svg.append(svgElement('text', { x: bandX, y: 16, class: 'title' }, '区間'))
  drawBands(svg, bandX)

  let left = LABEL_WIDTH + BAND_WIDTH + PANEL_GAP
  for (const panel of panels) {
    drawPanel(svg, panel, left)
    left += panel.width + PANEL_GAP
  }

  const crosshair = svgElement('line', { x1: 0, x2: width, stroke: 'var(--ink)' })
  svg.append(crosshair)
  query('#chart').append(svg)
  return { svg, crosshair }
}

/** 場面の名前と 画面中央に来るスクロール位置に置いた写真 */
function drawArticle(svg: Element, width: number) {
  svg.append(svgElement('text', { x: 0, y: 16, class: 'title' }, 'スクロール位置 y（px）↓'))
  for (const { title, y } of article.scenes) {
    const sceneY = toY(y) - 30
    svg.append(
      svgElement('line', { x1: 0, x2: width, y1: sceneY, y2: sceneY, stroke: 'var(--grid)' }),
      svgElement('text', { x: 0, y: sceneY + 14, class: 'title' }, title),
    )
  }
  const rows = Map.groupBy(article.photos, photo => photo.y)
  for (const [y, photos] of rows) {
    const names = photos.map(({ name, isCollapsed }) =>
      isCollapsed ? `${name}（折りたたみ）` : name,
    )
    svg.append(
      svgElement('text', { x: 0, y: toY(y) + 4 }, String(y)),
      svgElement(
        'text',
        { x: LABEL_WIDTH - 12, y: toY(y) + 4, 'text-anchor': 'end' },
        names.join('・'),
      ),
    )
  }
}

/** 実際のスクロール位置で区間が変わるところを 標本から拾う */
function drawBands(svg: Element, x: number) {
  const typeAt = (y: number): BandName => closed.path.at(y)?.section?.type ?? 'excluded'
  let start = 0
  for (let y = SAMPLE_STEP_PX; y <= maxScrollY; y += SAMPLE_STEP_PX) {
    const type = typeAt(start)
    if (typeAt(y) === type && y + SAMPLE_STEP_PX <= maxScrollY) continue
    const { label, color } = bands[type]
    const height = (y - start) * PX_PER_SCROLL
    svg.append(
      svgElement('rect', {
        x,
        y: toY(start),
        width: 12,
        height: Math.max(height - 1, 1),
        rx: 2,
        fill: color,
      }),
    )
    if (height >= 10) {
      svg.append(svgElement('text', { x: x + 16, y: toY(start) + height / 2 + 4 }, label))
    }
    start = y
  }
}

function drawPanel(
  svg: Element,
  { measure, title, width, scale, ticks }: (typeof panels)[number],
  left: number,
) {
  const values = [...traces.closed, ...traces.opened, ...traces.stopping].map(sample =>
    scale(sample[measure]),
  )
  const min = Math.min(...values)
  const max = Math.max(...values)
  const toX = (value: number) => left + ((scale(value) - min) / (max - min)) * width

  svg.append(svgElement('text', { x: left, y: 16, class: 'title' }, title))
  for (const tick of ticks.filter(tick => scale(tick) >= min && scale(tick) <= max)) {
    const x = toX(tick)
    svg.append(
      svgElement('line', {
        x1: x,
        x2: x,
        y1: HEADER_HEIGHT,
        y2: toY(maxScrollY),
        stroke: tick === 0 ? 'var(--axis)' : 'var(--grid)',
      }),
      svgElement('text', { x, y: 34, 'text-anchor': 'middle' }, String(tick)),
    )
  }

  for (const name of ['stopping', 'opened', 'closed'] as const) {
    const { color, dash } = lines[name]
    // 表示が飛ぶところでは線を切り ルート外の写真を見せている間は描かない
    for (const samples of Map.groupBy(traces[name], ({ group }) => group).values()) {
      const runs = samples.reduce<TraceSample[][]>((all, sample, i) => {
        if (sample.scrollY - (samples[i - 1]?.scrollY ?? -Infinity) > SAMPLE_STEP_PX) all.push([])
        all.at(-1)?.push(sample)
        return all
      }, [])
      for (const run of runs.filter(([first]) => !first.isExcluded)) {
        svg.append(
          svgElement('polyline', {
            points: run.map(s => `${toX(s[measure])},${toY(s.scrollY)}`).join(' '),
            fill: 'none',
            stroke: color,
            'stroke-width': 2,
            'stroke-dasharray': dash,
          }),
        )
      }
    }
  }

  if (measure !== 'distanceMeters') return
  for (const [i, sample] of traces.closed.entries()) {
    const previous = traces.closed[i - 1]
    if (!previous || previous.group === sample.group) continue
    const x = toX(sample.distanceMeters)
    const y = toY(sample.scrollY)
    svg.append(
      svgElement('circle', { cx: x, cy: y, r: 4, fill: 'var(--surface)', stroke: 'var(--ink)' }),
      svgElement('text', { x: x - 8, y: y + 4, 'text-anchor': 'end' }, '表示が切り替わる'),
    )
  }
}

function drawLegend() {
  const item = (label: string, style: string) => {
    const root = document.createElement('span')
    const mark = document.createElement('i')
    mark.style.cssText = style
    root.append(mark, label)
    return root
  }
  const lineItems = (['closed', 'opened', 'stopping'] as const).map(name => {
    const { label, color, dash } = lines[name]
    return item(label, `border-top: 2px ${dash ? 'dashed' : 'solid'} ${color}`)
  })
  const bandItems = (['stay', 'row', 'between', 'gap', 'excluded'] as const).map(name =>
    item(bands[name].label, `height: 10px; border-radius: 2px; background: ${bands[name].color}`),
  )
  query('#legend').append(...lineItems, ...bandItems)
}

/** 曲線の端点のすぐ左右を比べる 分断とルート外への切り替えは除く */
function drawBoundaryTable() {
  const table = document.createElement('table')
  const addRow = (cells: string[], tag: 'th' | 'td') => {
    const row = table.insertRow()
    for (const cell of cells)
      row.append(Object.assign(document.createElement(tag), { textContent: cell }))
  }
  addRow(
    ['境界', 'y（px）', '距離 左', '距離 右', '速度 左', '速度 右', '加速度 左', '加速度 右'],
    'th',
  )
  const describe = ({ type, fromPhotoIndex, toPhotoIndex }: LayoutSection) => {
    const names = [fromPhotoIndex, toPhotoIndex].map(i => article.photos[i].name)
    return `${bands[type].label} ${[...new Set(names)].join('→')}`
  }
  for (const { section, scrollY } of findBoundaries(closed)) {
    const epsilon = 1e-4
    const [left, right] = [closed.at(scrollY - epsilon), closed.at(scrollY + epsilon)]
    addRow(
      [
        `${describe(section.previous)} ｜ ${describe(section.next)}`,
        scrollY.toFixed(1),
        ...(['distanceMeters', 'speed', 'acceleration'] as const).flatMap(measure => [
          formatNumber(left[measure]),
          formatNumber(right[measure]),
        ]),
      ],
      'td',
    )
  }
  query('#boundaries').append(table)
}

/** 仮想スクロール位置の境界を 除外写真の幅を足して実際のスクロール位置に戻す */
function findBoundaries({ path: { sections, excludedRanges } }: Trace) {
  return sections.slice(1).flatMap((next, i) => {
    const previous = sections[i]
    if (previous.type === 'gap' || next.type === 'gap') return []
    let scrollY = next.start
    for (const { start, end } of excludedRanges) if (start <= scrollY) scrollY += end - start
    return [{ section: { previous, next }, scrollY }]
  })
}

drawLegend()
drawBoundaryTable()
const { svg, crosshair } = drawChart()

const slider = query<HTMLInputElement>('#scroll')
slider.max = String(maxScrollY)

function show(scrollY: number) {
  const y = Math.min(Math.max(Math.round(scrollY), 0), maxScrollY)
  slider.value = String(y)
  crosshair.setAttribute('y1', String(toY(y)))
  crosshair.setAttribute('y2', String(toY(y)))
  const describe = (label: string, { isExcluded, photoName, ...sample }: TraceSample) =>
    isExcluded
      ? `${label}: ${photoName} を表示中（ルートは ${formatNumber(sample.distanceMeters)} m で保留）`
      : `${label}: ${formatNumber(sample.distanceMeters)} m  速度 ${formatNumber(sample.speed)}  加速度 ${formatNumber(sample.acceleration)}  最寄り ${photoName}`
  query('#readout').textContent = [
    `y = ${y} px`,
    describe('閉', closed.at(y)),
    describe('開', opened.at(y)),
  ].join('\n')
}

slider.addEventListener('input', () => show(slider.valueAsNumber))
svg.addEventListener('pointermove', event => {
  const { top } = svg.getBoundingClientRect()
  show(((event as PointerEvent).clientY - top - HEADER_HEIGHT) / PX_PER_SCROLL)
})
show(0)
