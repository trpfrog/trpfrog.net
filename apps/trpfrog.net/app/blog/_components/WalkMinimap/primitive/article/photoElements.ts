/** RichImage が本文の写真に付ける属性 撮影地点がなければ空文字になる */
const GEO_KEY_ATTRIBUTE = 'data-geo-key'

/** 本文中の画像 top と bottom はページ全体の座標 */
interface MeasuredPhoto {
  key: string
  top: number
  bottom: number
}

/** 前に見ていたページの本文は非表示のまま DOM に残るので 表示中のものだけ測る */
export function measurePhotos(): MeasuredPhoto[] {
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
export function scrollToCenter(
  { top, bottom }: Pick<MeasuredPhoto, 'top' | 'bottom'>,
  behavior: ScrollBehavior,
) {
  window.scrollTo({ top: (top + bottom - window.innerHeight) / 2, behavior })
}
