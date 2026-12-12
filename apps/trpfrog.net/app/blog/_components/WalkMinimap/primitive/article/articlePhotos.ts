import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { clearFragment, photoFragment } from '../../photoFragment'
import type { RouteProgress } from '../route'
import { locate } from './locate'
import { type ImageAnchor, matchAnchors } from './photoAnchors'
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
  let linkedPhoto: { id: PostPhotoId; scrollY: number } | undefined

  /** リンクで指定された写真へ移り 読者がスクロールするまで位置を保つ */
  const followPhotoLink = () => {
    if (window.scrollY !== linkedPhoto?.scrollY) linkedPhoto = undefined
    const { hash } = window.location
    const { locations } = getArticle()
    const hashPhoto = locations.find(photo => photoFragment(photo.id) === hash)
    const id = hashPhoto?.id ?? linkedPhoto?.id
    const target = anchors.find(({ index }) => locations[index]?.id === id)
    if (!id || !target) return
    if (hashPhoto) clearFragment()
    scrollToCenter(target, 'instant')
    linkedPhoto = { id, scrollY: window.scrollY }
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
      const anchor = anchors.find(a => a.index === index)
      if (anchor) scrollToCenter(anchor, 'smooth')
    },
  }
}
