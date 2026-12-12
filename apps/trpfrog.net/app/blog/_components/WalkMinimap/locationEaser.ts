import { easeInOut, easingFor, nearestAngle, positionAt } from './ease'
import { distanceMeters, type LatLng } from './geo'
import type { CurrentLocation } from './locate'

type Shown = {
  progress: number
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
  onChange: (current: CurrentLocation | undefined) => void,
) {
  let shown: Shown | undefined
  let animation: Animation | undefined
  let frame = 0

  const show = (next: Shown) => {
    shown = next
    const position = positionAt(getRoute(), next.progress)
    onChange(
      position && {
        ...position,
        direction: next.hasDirection ? next.direction : undefined,
        estimated: next.estimated,
        progress: next.progress,
      },
    )
  }

  const tick = (now: number) => {
    if (!animation) return
    const { from, to, start, durationMs, strength } = animation
    const t = Math.min((now - start) / durationMs, 1)
    const e = easeInOut(t, strength)
    if (t < 1) frame = requestAnimationFrame(tick)
    else animation = undefined
    show({
      progress: from.progress + (to.progress - from.progress) * e,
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

  const moveTo = (next: CurrentLocation | undefined) => {
    if (!next) return clear()
    const lastDirection = shown?.direction ?? 0
    const to: Shown = {
      progress: next.progress,
      direction:
        next.direction === undefined ? lastDirection : nearestAngle(lastDirection, next.direction),
      hasDirection: next.direction !== undefined,
      estimated: next.estimated,
    }
    if (!shown) return show(to)
    if (animation) {
      // 動いている途中で次の目標が来たら 時間はそのままで行き先だけ変える
      animation.to = to
      return
    }

    const isSmallStep =
      to.progress === shown.progress ||
      ((shown.estimated || to.estimated) && Math.abs(to.progress - shown.progress) < 1)
    if (isSmallStep || prefersReducedMotion()) return show(to)

    const from = positionAt(getRoute(), shown.progress)
    const destination = positionAt(getRoute(), to.progress)
    const distance = from && destination ? distanceMeters(from, destination) : 0
    animation = { from: shown, to, start: performance.now(), ...easingFor(distance) }
    frame = requestAnimationFrame(tick)
  }

  return { moveTo, clear, stop }
}
