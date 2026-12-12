import type { BlogPageNumber, PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { createPageScroll } from '../behaviors/pageScroll'
import type { ReadingPosition, Route } from '../route/route'
import { locate } from './locate'
import { type MatchedPhoto, matchPhotosToLocations } from './matchPhotosToLocations'
import { measurePhotos } from './measurePhotos'
import { createPhotoNavigation } from './photoNavigation'
import { groupIntoRows, type PhotoRow } from './photoRows'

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
  let rows: PhotoRow<MatchedPhoto>[] = []

  const navigation = createPhotoNavigation({ onLinkedPhotoReach })
  const pageScroll = createPageScroll({
    // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
    onLayout: () => {
      const { route, page } = getArticle()
      rows = matchPhotosToLocations(route.photos, page, groupIntoRows(measurePhotos()))
      navigation.onLayout(rows.flatMap(row => row.photos))
    },
    onViewportChange: viewport =>
      onReadingPositionChange(
        locate(getArticle().route, rows, viewport, {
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
