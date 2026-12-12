import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { createPageScroll } from '../behaviors/pageScroll'
import type { ReadingPosition, Route } from '../route/route'
import { locate } from './locate'
import { type MatchedPhoto, matchPhotosToLocations } from './matchPhotosToLocations'
import { measurePhotos } from './measurePhotos'
import { createPhotoNavigation } from './photoNavigation'

export interface Article {
  route: Route<PostImageLocation>
  /** いま読んでいるページ */
  page: BlogPageNumber
}

/**
 * 本文の写真を撮影地点と結びつける
 * 本文を読むと onReadingPositionChange で地図へ伝わり 地図で写真を選ぶと photoNavigation が本文を動かす
 */
export function createArticlePhotos({
  getArticle,
  onReadingPositionChange,
  onLinkedPhotoReach,
}: {
  getArticle: () => Article
  onReadingPositionChange: (position: ReadingPosition | undefined) => void
  onLinkedPhotoReach: () => void
}) {
  let matchedPhotos: MatchedPhoto[] = []

  const navigation = createPhotoNavigation({ onLinkedPhotoReach })
  const pageScroll = createPageScroll({
    // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
    onLayout: () => {
      const { route, page } = getArticle()
      matchedPhotos = matchPhotosToLocations(route.photos, page, measurePhotos())
      navigation.onLayout(matchedPhotos)
    },
    onViewportChange: viewport =>
      onReadingPositionChange(
        locate(getArticle().route, matchedPhotos, viewport, {
          preferredPhotoId: navigation.getSelectedPhotoId(),
        }),
      ),
  })

  return {
    bind: pageScroll.bind,
    remeasure: pageScroll.refresh,
    requestScrollTo: (id: PostPhotoId) => {
      navigation.requestScrollTo(id)
      // 横並びの写真を選び直すとスクロールが起きないので 現在地を求め直す
      pageScroll.refresh()
    },
    awaitLinkedPhoto: navigation.awaitLinkedPhoto,
    resetNavigation: navigation.reset,
  }
}
