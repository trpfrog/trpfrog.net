import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { createPageScroll } from '../behaviors/pageScroll'
import type { RouteProgress } from '../route'
import { locate } from './locate'
import { type MatchedPhoto, matchPhotosToLocations } from './matchPhotosToLocations'

export interface Article {
  locations: readonly PostImageLocation[]
  /** いま読んでいるページ */
  page: BlogPageNumber
}

/** 本文の写真を撮影地点と結びつけ どこまで読んだかを知らせる */
export function createArticlePhotos({
  getArticle,
  onReadingProgress,
  onLinkedPhotoReach,
}: {
  getArticle: () => Article
  onReadingProgress: (progress: RouteProgress | undefined) => void
  onLinkedPhotoReach: () => void
}) {
  let matchedPhotos: MatchedPhoto[] = []
  /** リンクで指定されたが まだ中央に出していない写真 */
  let pendingPhotoId: PostPhotoId | undefined
  /** 最後に画面中央へ合わせた写真と そのときのスクロール位置 */
  let centeredPhoto: { id: PostPhotoId; scrollY: number } | undefined

  /** 中央へ合わせた位置から動いていれば読者がスクロールしたとみなす */
  const hasReaderScrolled = () =>
    centeredPhoto !== undefined && window.scrollY !== centeredPhoto.scrollY

  /** リンクで指定された写真を 画像の読み込みなどでずれても読者がスクロールするまで中央に保つ */
  const keepLinkedPhotoCentered = () => {
    if (hasReaderScrolled()) centeredPhoto = undefined
    const { locations } = getArticle()
    const id = pendingPhotoId ?? centeredPhoto?.id
    const target = matchedPhotos.find(({ locationIndex }) => locations[locationIndex]?.id === id)
    if (!id || !target) return
    scrollToCenter(target, 'instant')
    centeredPhoto = { id, scrollY: window.scrollY }
    if (!pendingPhotoId) return
    pendingPhotoId = undefined
    onLinkedPhotoReach()
  }

  const pageScroll = createPageScroll({
    // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
    onLayout: () => {
      const { locations, page } = getArticle()
      matchedPhotos = matchPhotosToLocations(locations, page, measurePhotos())
      keepLinkedPhotoCentered()
    },
    onScroll: viewport =>
      onReadingProgress(locate(getArticle().locations, matchedPhotos, viewport)),
  })

  return {
    bind: pageScroll.bind,
    remeasure: pageScroll.refresh,
    setLinkedPhoto: (id: PostPhotoId | undefined) => void (pendingPhotoId = id),
    scrollTo: (locationIndex: number) => {
      const photo = matchedPhotos.find(matched => matched.locationIndex === locationIndex)
      if (photo) scrollToCenter(photo, 'smooth')
    },
  }
}

/** RichImage が本文の写真に付ける属性 撮影地点がなければ空文字になる */
const GEO_KEY_ATTRIBUTE = 'data-geo-key'

/** 本文中の画像 top と bottom はページ全体の座標 */
interface MeasuredPhoto {
  key: string
  top: number
  bottom: number
}

/** 前に見ていたページの本文は非表示のまま DOM に残るので 表示中のものだけ測る */
function measurePhotos(): MeasuredPhoto[] {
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
function scrollToCenter(
  { top, bottom }: Pick<MeasuredPhoto, 'top' | 'bottom'>,
  behavior: ScrollBehavior,
) {
  window.scrollTo({ top: (top + bottom - window.innerHeight) / 2, behavior })
}
