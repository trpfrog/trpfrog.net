import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

import type { RouteProgress } from '../route/route'
import { locate } from './locate'
import { type ImageAnchor, matchAnchors } from './photoAnchors'
import { clearFragment, photoFragment } from './photoFragment'
import { scrollToCenter, trackPhotos } from './photoTracker'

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
  let tracking: ReturnType<typeof trackPhotos> | undefined
  let linkedPhoto: { index: number; scrollY: number } | undefined

  const findAnchor = (index: number | undefined) => anchors.find(anchor => anchor.index === index)

  /** リンクで指定された写真へ移り 読者がスクロールするまで位置を保つ */
  const followPhotoLink = () => {
    if (window.scrollY !== linkedPhoto?.scrollY) linkedPhoto = undefined
    const { hash } = window.location
    const linkedIndex = getArticle().locations.findIndex(photo => photoFragment(photo) === hash)
    const target = findAnchor(linkedIndex < 0 ? linkedPhoto?.index : linkedIndex)
    if (!target) return
    if (linkedIndex >= 0) clearFragment()
    scrollToCenter(target, 'instant')
    linkedPhoto = { index: target.index, scrollY: window.scrollY }
  }

  return {
    track: () => {
      tracking = trackPhotos({
        onMeasure: photos => {
          const { locations, page } = getArticle()
          anchors = matchAnchors(locations, page, photos)
          followPhotoLink()
        },
        onScroll: viewport => onRead(locate(getArticle().locations, anchors, viewport)),
      })
      return () => {
        tracking?.stop()
        tracking = undefined
      }
    },
    remeasure: () => tracking?.remeasure(),
    scrollTo: (index: number) => {
      const anchor = findAnchor(index)
      if (anchor) scrollToCenter(anchor, 'smooth')
    },
  }
}
