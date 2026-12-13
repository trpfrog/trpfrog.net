import type { PostPhotoId } from '@trpfrog.net/posts'

import { createPageScroll } from '../behaviors/pageScroll'
import type { Article } from './article'
import { matchPhotosToLocations } from './matchPhotosToLocations'
import { measurePhotos } from './measurePhotos'
import { createPhotoNavigation } from './photoNavigation'
import { type LocatedRow, toLocatedRows } from './photoRows'
import { atPhoto, type ReadingPosition, readingPositionAt } from './readingPosition'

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
  /** 次にレイアウトが変わるまで スクロールのたびに使う */
  let rows: LocatedRow[] = []

  const navigation = createPhotoNavigation({ onLinkedPhotoReach })
  const pageScroll = createPageScroll({
    // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
    onLayout: () => {
      const { route, page } = getArticle()
      const photos = matchPhotosToLocations(route.photos, page, measurePhotos())
      rows = toLocatedRows(photos)
      navigation.onLayout(photos)
    },
    onViewportChange: viewport => {
      const { route } = getArticle()
      const centeredPhotoIndex = navigation.getCenteredPhotoIndex()
      onReadingPositionChange(
        centeredPhotoIndex === undefined
          ? readingPositionAt(route, rows, viewport, {
              preferredPhotoId: navigation.getSelectedPhotoId(),
            })
          : atPhoto(route, centeredPhotoIndex),
      )
    },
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
