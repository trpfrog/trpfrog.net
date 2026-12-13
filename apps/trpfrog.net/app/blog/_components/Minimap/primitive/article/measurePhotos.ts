/** 本文の画像 top と bottom はページ全体の座標 */
export interface MeasuredPhoto {
  /** 撮影地点がなければ空文字 */
  key: string
  top: number
  bottom: number
}

/** RichImage が本文の写真に付ける属性 撮影地点がなければ空文字になる */
const GEO_KEY_ATTRIBUTE = 'data-geo-key'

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
