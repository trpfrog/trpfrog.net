import type { Viewport } from './locate'

/** RichImage が本文の写真に付ける属性 撮影地点がなければ空文字になる */
const GEO_KEY_ATTRIBUTE = 'data-geo-key'

/** 本文中の画像 top と bottom はページ全体の座標 */
interface TrackedPhoto {
  key: string
  top: number
  bottom: number
}

/** 前に見ていたページの本文は非表示のまま DOM に残るので 表示中のものだけ測る */
function measurePhotos(): TrackedPhoto[] {
  return [...document.querySelectorAll<HTMLElement>(`article [${GEO_KEY_ATTRIBUTE}]`)]
    .filter(element => element.getClientRects().length > 0)
    .map(element => {
      const rect = element.getBoundingClientRect()
      return {
        key: element.getAttribute(GEO_KEY_ATTRIBUTE) ?? '',
        top: rect.top + window.scrollY,
        bottom: rect.bottom + window.scrollY,
      }
    })
}

/** 写真が画面の中央に来るようにスクロールする */
export function scrollToCenter({ top, bottom }: Viewport, behavior: ScrollBehavior) {
  window.scrollTo({ top: (top + bottom - window.innerHeight) / 2, behavior })
}

/** 本文の画像の並びとスクロール位置を見張る 止めるには返り値の stop を呼ぶ */
export function trackPhotos(handlers: {
  onMeasure: (photos: TrackedPhoto[]) => void
  onScroll: (viewport: Viewport) => void
}) {
  let frame = 0
  let needsMeasure = false
  // 1 フレームに何度呼ばれても処理は 1 回にまとめる
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      if (needsMeasure) {
        needsMeasure = false
        handlers.onMeasure(measurePhotos())
      }
      handlers.onScroll({ top: window.scrollY, bottom: window.scrollY + window.innerHeight })
    })
  }
  const remeasure = () => {
    needsMeasure = true
    schedule()
  }

  // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
  const observer = new ResizeObserver(remeasure)
  observer.observe(document.body)
  window.addEventListener('scroll', schedule, { passive: true })
  remeasure()

  return {
    remeasure,
    stop: () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    },
  }
}
