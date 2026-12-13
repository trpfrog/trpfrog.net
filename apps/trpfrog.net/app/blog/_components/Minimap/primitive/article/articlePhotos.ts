import type { PostPhotoId } from '@trpfrog.net/posts'

import type { RoutePosition } from '../../lib/route/route'
import { createReadingPath, type ReadingPath } from '../../lib/scroll/readingPath'
import { createPageScroll, type Viewport } from '../behaviors/pageScroll'
import { bindReaderScroll } from '../behaviors/readerScroll'
import type { Article } from './article'
import { matchPhotosToLocations } from './matchPhotosToLocations'
import { measurePhotos } from './measurePhotos'
import { createPhotoNavigation, getMaxScrollY } from './photoNavigation'

/** 現在地の変わり方 scroll は読み進めた分だけ動いた leap は写真の選択などで離れた場所へ移った */
export type ReadingChange = 'scroll' | 'leap'

/** 1 フレームでこれより大きく動いたら 読み進めたのではなく離れた場所へ移ったとみなす */
const MAX_STEP_VIEWPORTS = 1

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
  onReadingPositionChange: (position: RoutePosition | undefined, change: ReadingChange) => void
  onLinkedPhotoReach: () => void
}) {
  /** 次にレイアウトが変わるまで スクロールのたびに使う */
  let path: ReadingPath | undefined
  /** 前回 スクロールに合わせて現在地を決めたときの位置 */
  let followedScrollY: number | undefined

  /** 選ばれた写真があれば優先し なければ読んでいる場所をルートに対応づける */
  const read = ({ top, bottom }: Viewport) => {
    const selectedIndex = navigation.getSelectedPhotoIndex()
    const isFollowing = selectedIndex === undefined
    const isStep =
      isFollowing &&
      followedScrollY !== undefined &&
      Math.abs(top - followedScrollY) < (bottom - top) * MAX_STEP_VIEWPORTS
    followedScrollY = isFollowing ? top : undefined
    onReadingPositionChange(
      isFollowing ? path?.at(top)?.position : getArticle().route.atPhoto(selectedIndex),
      isStep ? 'scroll' : 'leap',
    )
  }

  const navigation = createPhotoNavigation({ onLinkedPhotoReach })
  const pageScroll = createPageScroll({
    // 本文が後から流れてきたり画像が読み込まれたりすると位置がずれるので測り直す
    onLayout: () => {
      const { route, page } = getArticle()
      const photos = matchPhotosToLocations(route.photos, page, measurePhotos())
      path = createReadingPath({
        route,
        photos: photos.flatMap(({ bounds, location }) => (bounds ? { ...bounds, location } : [])),
        page: { viewportHeight: window.innerHeight, maxScrollY: getMaxScrollY() },
      })
      followedScrollY = undefined
      navigation.onLayout(photos)
    },
    onViewportChange: viewport => {
      navigation.onViewportChange()
      read(viewport)
    },
  })

  return {
    bind: () => {
      const unbindPageScroll = pageScroll.bind()
      const unbindReaderScroll = bindReaderScroll(navigation.onReaderScroll)
      return () => {
        unbindPageScroll()
        unbindReaderScroll()
      }
    },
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
