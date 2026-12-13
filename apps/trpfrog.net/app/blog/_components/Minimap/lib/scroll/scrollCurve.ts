/** ひと続きのルート上で通過する点。y は除外区間を取り除いた仮想スクロール位置（px） */
export interface ScrollPoint {
  y: number
  distanceMeters: number
  /** 滞在幅が 0px の単独写真など、前後が移動区間でもここで止める */
  stop?: boolean
}

export interface CurveSample {
  distanceMeters: number
  /** 仮想スクロール位置で微分した速度（m/px）と加速度（m/px²） */
  speed: number
  acceleration: number
}

const atRest = (distanceMeters: number): CurveSample => ({
  distanceMeters,
  speed: 0,
  acceleration: 0,
})

/** 隣接する平均速度の調和平均。両側の速度制御値を非負に保つために上限を設ける */
function boundarySpeed(before: number, after: number): number {
  const lo = Math.min(before, after)
  const hi = Math.max(before, after)
  if (lo === 0) return 0
  return Math.min((2 * lo) / (1 + lo / hi), 1.25 * lo)
}

/** 5次ベジエの端点で位置と速度を合わせ、加速度は両端とも 0 にする */
function createSection(from: ScrollPoint, to: ScrollPoint, a: number, b: number) {
  const width = to.y - from.y
  const distance = to.distanceMeters - from.distanceMeters
  // 位置の制御値を区間の始点からの距離で表す
  const p = (width * a) / 5
  const q = (width * b) / 5
  // 速度の制御値は [a, a, middle, b, b]。a,b ≤ 5/4 × 平均速度なので負にならない
  const middle = Math.max(0, 5 * (distance / width) - 2 * (a + b))

  return (y: number): CurveSample => {
    const t = (y - from.y) / width
    const u = 1 - t
    const offset =
      5 * p * t * u ** 4 +
      10 * (2 * p) * t ** 2 * u ** 3 +
      10 * (distance - 2 * q) * t ** 3 * u ** 2 +
      5 * (distance - q) * t ** 4 * u +
      distance * t ** 5
    return {
      distanceMeters: from.distanceMeters + offset,
      speed: a * u ** 3 * (u + 4 * t) + 6 * middle * t ** 2 * u ** 2 + b * t ** 3 * (t + 4 * u),
      acceleration: (12 * t * u * ((middle - a) * u + (b - middle) * t)) / width,
    }
  }
}

/** 行と行間の境界をまとめて補間する。break をまたぐ場合はルートごとに作る */
export function createScrollCurve(points: readonly ScrollPoint[]) {
  const first = points[0]
  const last = points.at(-1)
  if (!first || !last) throw new RangeError('ルート上の点が必要です')

  const means: number[] = []
  for (const [i, point] of points.entries()) {
    if (!Number.isFinite(point.y) || !Number.isFinite(point.distanceMeters)) {
      throw new RangeError('スクロール位置と距離には有限の値を指定してください')
    }
    if (i === 0) continue
    const previous = points[i - 1]
    const width = point.y - previous.y
    const distance = point.distanceMeters - previous.distanceMeters
    if (
      width <= 0 ||
      distance < 0 ||
      !Number.isFinite(width) ||
      !Number.isFinite(distance / width)
    ) {
      throw new RangeError('スクロール位置は昇順、累積距離は単調非減少にしてください')
    }
    means.push(distance / width)
  }

  const speeds = points.map(({ stop }, i) =>
    stop ? 0 : boundarySpeed(means[i - 1] ?? 0, means[i] ?? 0),
  )
  const sections = means.map((_, i) =>
    createSection(points[i], points[i + 1], speeds[i], speeds[i + 1]),
  )

  return {
    at: (y: number): CurveSample => {
      if (y <= first.y) return atRest(first.distanceMeters)
      if (y >= last.y) return atRest(last.distanceMeters)
      // y を挟む隣り合った 2 点を探す
      let left = 0
      let right = points.length - 1
      while (right - left > 1) {
        const mid = Math.floor((left + right) / 2)
        if (points[mid].y <= y) left = mid
        else right = mid
      }
      return sections[left](y)
    },
  }
}
