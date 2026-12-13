const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])

/** 読者がページをスクロールしようとしたら知らせる プログラムによるスクロールでは呼ばない */
export function bindReaderScroll(onReaderScroll: () => void): () => void {
  const controller = new AbortController()
  const options = { passive: true, signal: controller.signal }
  // 地図の操作などに使われた入力ではページは動かない
  const notify = (event: Event) => {
    if (!event.defaultPrevented) onReaderScroll()
  }
  window.addEventListener('wheel', notify, options)
  window.addEventListener('touchmove', notify, options)
  window.addEventListener('keydown', event => SCROLL_KEYS.has(event.key) && notify(event), options)
  return () => controller.abort()
}
