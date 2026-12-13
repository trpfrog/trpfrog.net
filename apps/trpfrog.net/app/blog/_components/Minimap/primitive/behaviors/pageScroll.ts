/** 画面に映っている範囲 ページ全体の座標で持つ */
export interface Viewport {
  top: number
  bottom: number
}

/**
 * ページのスクロールと 高さや画面の大きさの変化を 1 フレームに 1 回にまとめて知らせる
 * 高さや画面の大きさが変わったときは onLayout の後に onViewportChange を呼ぶ
 */
export function createPageScroll(handlers: {
  onLayout: () => void
  onViewportChange: (viewport: Viewport) => void
}) {
  let isBound = false
  let frame = 0
  let isLayoutChanged = false
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      if (isLayoutChanged) {
        isLayoutChanged = false
        handlers.onLayout()
      }
      handlers.onViewportChange({
        top: window.scrollY,
        bottom: window.scrollY + window.innerHeight,
      })
    })
  }
  const refresh = () => {
    if (!isBound) return
    isLayoutChanged = true
    schedule()
  }

  return {
    /** slot の bind から呼ぶと その部品が表示されている間だけ知らせる */
    bind: () => {
      const observer = new ResizeObserver(refresh)
      observer.observe(document.body)
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', refresh)
      isBound = true
      refresh()
      return () => {
        isBound = false
        observer.disconnect()
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', refresh)
        cancelAnimationFrame(frame)
        frame = 0
      }
    },
    /** 高さが変わらなくても onLayout から呼び直す */
    refresh,
  }
}
