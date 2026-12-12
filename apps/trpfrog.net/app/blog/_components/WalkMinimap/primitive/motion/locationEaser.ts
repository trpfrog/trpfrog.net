import { distanceMeters, type LatLng, latLngAt, type RouteProgress } from '../route'
import { easeInOut, easingFor, nearestAngle } from './ease'

/** いま地図に表示している現在地 */
type Shown = {
  position: number
  /** 向きが分からない間は最後に分かった向き */
  direction: number
  hasDirection: boolean
  estimated: boolean
}

type Animation = {
  from: Shown
  to: Shown
  start: number
  durationMs: number
  strength: number
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 現在地が写真から写真へ跳んだときに ルート上を ease-in-out で動かして見せる
 * 補完中のスクロールで少しずつ動くときはそのまま追う
 */
export function createLocationEaser(
  getRoute: () => readonly LatLng[],
  onChange: (current: RouteProgress | undefined) => void,
) {
  // animation がある間は shown を毎フレーム to に近づける
  let shown: Shown | undefined
  let animation: Animation | undefined
  let frame = 0

  const show = (next: Shown) => {
    shown = next
    onChange({
      position: next.position,
      direction: next.hasDirection ? next.direction : undefined,
      estimated: next.estimated,
    })
  }

  const tick = (now: number) => {
    if (!animation) return
    const { from, to, start, durationMs, strength } = animation
    const t = Math.min((now - start) / durationMs, 1)
    const e = easeInOut(t, strength)
    if (t < 1) frame = requestAnimationFrame(tick)
    else animation = undefined
    show({
      position: from.position + (to.position - from.position) * e,
      direction: from.direction + (to.direction - from.direction) * e,
      hasDirection: to.hasDirection,
      estimated: to.estimated,
    })
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    animation = undefined
  }

  const clear = () => {
    stop()
    shown = undefined
    onChange(undefined)
  }

  const moveTo = (next: RouteProgress | undefined) => {
    if (!next) return clear()
    const lastDirection = shown?.direction ?? 0
    const to: Shown = {
      position: next.position,
      direction:
        next.direction === undefined ? lastDirection : nearestAngle(lastDirection, next.direction),
      hasDirection: next.direction !== undefined,
      estimated: next.estimated,
    }
    // 初めて表示するときは動かさずに置く
    if (!shown) return show(to)
    if (animation) {
      // 動いている途中で次の目標が来たら 時間はそのままで行き先だけ変える
      animation.to = to
      return
    }

    // 補完中の小さな動きはスクロールに遅れないようにそのまま表示する
    const isSmallStep =
      to.position === shown.position ||
      ((shown.estimated || to.estimated) && Math.abs(to.position - shown.position) < 1)
    if (isSmallStep || prefersReducedMotion()) return show(to)

    // 移動距離に応じて緩急と時間を決める
    const from = latLngAt(getRoute(), shown.position)
    const destination = latLngAt(getRoute(), to.position)
    const distance = from && destination ? distanceMeters(from, destination) : 0
    animation = { from: shown, to, start: performance.now(), ...easingFor(distance) }
    frame = requestAnimationFrame(tick)
  }

  return { moveTo, clear, stop }
}
