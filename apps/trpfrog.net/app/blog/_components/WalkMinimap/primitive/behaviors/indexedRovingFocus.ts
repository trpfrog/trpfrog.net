import { createRovingFocus, type RovingFocusOptions } from '@ui-sdk/core'
import type { Except } from 'type-fest'

/** slot のキーは 0 からの連番にし 並びの何番目かを value で受け取る */
type IndexedItemProps = { value: number }

/** 矢印キーなら前後 Home と End なら両端の番号 */
function indexAfterKey(event: KeyboardEvent, index: number, count: number) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return undefined
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return Math.min(index + 1, count - 1)
    case 'ArrowLeft':
    case 'ArrowUp':
      return Math.max(index - 1, 0)
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return undefined
  }
}

/**
 * Tab 1 回で入り 矢印キーで並び順に移る createRovingFocus
 * focusable でない項目へは reveal で見えるようにしてから移る
 */
export function createIndexedRovingFocus<State extends object>(
  context: Parameters<typeof createRovingFocus<State>>[0],
  {
    count,
    reveal,
    ...options
  }: Except<
    RovingFocusOptions<State, IndexedItemProps>,
    'orientation' | 'loop' | 'move' | 'reveal'
  > & {
    count: () => number
    reveal: (index: number) => void
  },
) {
  const roving = createRovingFocus<State, IndexedItemProps>(context, {
    ...options,
    reveal: key => reveal(Number(key)),
  })
  return {
    ...roving,
    /** 移動先と移動元のキーを createRovingFocus と同じ形で返す */
    keydown: (event: KeyboardEvent, index: number): ReturnType<typeof roving.keydown> => {
      const next = indexAfterKey(event, index, count())
      if (next === undefined) return undefined
      event.preventDefault()
      roving.focus(String(next))
      return { key: String(next), from: String(index), shift: event.shiftKey }
    },
  }
}
