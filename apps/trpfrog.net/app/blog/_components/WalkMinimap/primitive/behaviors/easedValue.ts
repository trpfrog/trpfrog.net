import type { PrimitiveContext } from '@ui-sdk/core'

export interface Easing {
  durationMs: number
  /** 1 なら等速 大きいほど出だしと止まり際がゆっくりになる */
  strength: number
}

interface Animation<Value> extends Easing {
  from: Value
  to: Value
  start: number
}

export function easeInOut(t: number, strength: number): number {
  return t < 0.5 ? (2 * t) ** strength / 2 : 1 - (2 - 2 * t) ** strength / 2
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 値を ease-in-out で動かし 動くたびに onChange で知らせる */
export function createEasedValue<Value>(
  context: Pick<PrimitiveContext<unknown, object, string>, 'onDestroy'>,
  {
    interpolate,
    onChange,
  }: {
    interpolate: (from: Value, to: Value, ratio: number) => Value
    onChange: (value: Value) => void
  },
) {
  let current: Value | undefined
  let animation: Animation<Value> | undefined
  let frame = 0

  const set = (value: Value) => {
    current = value
    onChange(value)
  }

  const tick = (now: number) => {
    if (!animation) return
    const { from, to, start, durationMs, strength } = animation
    const t = Math.min((now - start) / durationMs, 1)
    if (t < 1) frame = requestAnimationFrame(tick)
    else animation = undefined
    set(interpolate(from, to, easeInOut(t, strength)))
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    animation = undefined
  }

  context.onDestroy(stop)

  const jumpTo = (value: Value) => {
    stop()
    set(value)
  }

  return {
    get: () => current,
    isMoving: () => animation !== undefined,
    jumpTo,
    /** 動いている途中なら 時間と緩急はそのままで行き先だけ変える */
    easeTo: (to: Value, easing: Easing) => {
      if (animation) {
        animation.to = to
        return
      }
      if (current === undefined || prefersReducedMotion()) return jumpTo(to)
      animation = { from: current, to, start: performance.now(), ...easing }
      frame = requestAnimationFrame(tick)
    },
    /** 次に動かすときに前の値から続けない */
    reset: () => {
      stop()
      current = undefined
    },
  }
}
