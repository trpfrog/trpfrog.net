import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { clearFragment, photoFragment } from '../../photoFragment'
import { bindPageScroll } from '../behaviors/pageScroll'
import type { RouteProgress } from '../route'
import { locate } from './locate'
import { type ImageAnchor, matchAnchors } from './photoAnchors'
import { measurePhotos, scrollToCenter } from './photoElements'

export interface Article {
  locations: readonly PostImageLocation[]
  /** いま読んでいるページ */
  page: BlogPageNumber
}

/** 本文の写真を撮影地点と結びつけ どこまで読んだかを知らせる */
export function createArticlePhotos(
  getArticle: () => Article,
  onRead: (progress: RouteProgress | undefined) => void,
) {
  let anchors: ImageAnchor[] = []
  let pageScroll: ReturnType<typeof bindPageScroll> | undefined
  /** リンクで移ってきた写真と そのとき合わせたスクロール位置 */
  let linkedPhoto: { id: PostPhotoId; scrollY: number } | undefined

  /** リンクで指定された写真へ移り 読者がスクロールするまで位置を保つ */
  const followPhotoLink = () => {
    // 合わせた位置から動いていれば読者がスクロールしたとみなす
    if (window.scrollY !== linkedPhoto?.scrollY) linkedPhoto = undefined
    const { hash } = window.location
    const { locations } = getArticle()
    const hashPhoto = locations.find(photo => photoFragment(photo.id) === hash)
    const id = hashPhoto?.id ?? linkedPhoto?.id
    const target = anchors.find(({ index }) => locations[index]?.id === id)
    if (!id || !target) return
    // 残しておくと読者がスクロールした後も引き戻してしまう
    if (hashPhoto) clearFragment()
    scrollToCenter(target, 'instant')
    linkedPhoto = { id, scrollY: window.scrollY }
  }

  return {
    track: () => {
      pageScroll = bindPageScroll({
        // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
        onLayout: () => {
          const { locations, page } = getArticle()
          anchors = matchAnchors(locations, page, measurePhotos())
          followPhotoLink()
        },
        onScroll: viewport => onRead(locate(getArticle().locations, anchors, viewport)),
      })
      return () => {
        pageScroll?.stop()
        pageScroll = undefined
      }
    },
    remeasure: () => pageScroll?.refresh(),
    scrollTo: (index: number) => {
      const anchor = anchors.find(a => a.index === index)
      if (anchor) scrollToCenter(anchor, 'smooth')
    },
  }
}
