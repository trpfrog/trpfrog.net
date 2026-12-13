import type { Bounds } from '../../lib/scroll/photoRows'

/** 本文の画像 */
export interface MeasuredPhoto {
  /** 撮影地点がなければ空文字 */
  key: string
  /** 折りたたみを開くときに手がかりにする要素 */
  element: HTMLElement
  /** ページ全体の座標 閉じた折りたたみの中にあれば undefined */
  bounds?: Bounds
}

/** RichImage が本文の写真に付ける属性 撮影地点がなければ空文字になる */
const GEO_KEY_ATTRIBUTE = 'data-geo-key'
/** 開くまで中身を描画しない折りたたみに付く属性 中にある写真の key を空白で区切って持つ */
const LAZY_GEO_KEYS_ATTRIBUTE = 'data-lazy-geo-keys'
const PHOTO_SELECTOR = `[${GEO_KEY_ATTRIBUTE}], [${LAZY_GEO_KEYS_ATTRIBUTE}]`

/** 読んでいるページの写真を本文順に返す 閉じた折りたたみの中の写真も含む */
export function measurePhotos(): MeasuredPhoto[] {
  return [...document.querySelectorAll<HTMLElement>('article')]
    .filter(isRendered) // 前に見ていたページの本文は非表示のまま DOM に残る
    .flatMap(article => [...article.querySelectorAll<HTMLElement>(PHOTO_SELECTOR)])
    .flatMap(element => {
      const key = element.getAttribute(GEO_KEY_ATTRIBUTE)
      return key === null ? lazyPhotos(element) : { key, element, bounds: measure(element) }
    })
}

/** 中身が描画されていれば それぞれの写真を直接測る */
const lazyPhotos = (details: HTMLElement): MeasuredPhoto[] =>
  details.querySelector(PHOTO_SELECTOR)
    ? []
    : (details.getAttribute(LAZY_GEO_KEYS_ATTRIBUTE) ?? '')
        .split(' ')
        .map(key => ({ key, element: details }))

const isRendered = (element: HTMLElement) => element.getClientRects().length > 0

function measure(element: HTMLElement): Bounds | undefined {
  // hidden="until-found" の中身は見えていなくても大きさを持つことがある
  if (element.closest('[hidden]') || !isRendered(element)) return undefined
  const rect = element.getBoundingClientRect()
  return { top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY }
}
