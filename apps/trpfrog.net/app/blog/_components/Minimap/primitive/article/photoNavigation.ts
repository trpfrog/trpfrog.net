import type { PostPhotoId } from '@trpfrog.net/posts'

import { clamp } from '@/lib/utils'

import { prefersReducedMotion } from '../behaviors/prefersReducedMotion'
import type { ArticlePhoto } from './matchPhotosToLocations'

/** スクロール位置の端数で写真から離れたとみなさないための余裕 */
const TOLERANCE_PX = 1

/** 選ばれた写真やリンクで指定された写真まで 本文をスクロールする */
export function createPhotoNavigation({ onLinkedPhotoReach }: { onLinkedPhotoReach: () => void }) {
  let articlePhotos: readonly ArticlePhoto[] = []
  let selectedPhotoId: PostPhotoId | undefined
  /** 本文に現れたら移る写真 scrollY は選ばれたときの位置 */
  let awaited:
    | { id: PostPhotoId; isLinked: true }
    | { id: PostPhotoId; isLinked: false; scrollY: number }
    | undefined
  /** 画面中央に保っている写真と 合わせたときのスクロール位置 */
  let centered: { id: PostPhotoId; scrollY: number } | undefined

  const findPhoto = (id: PostPhotoId) => articlePhotos.find(({ location }) => location?.id === id)

  return {
    /** 読者が最後に選んだ写真 スクロールで離れていることもある */
    getSelectedPhotoId: () => selectedPhotoId,

    /** 選んだ写真をできるだけ画面中央に寄せた位置にいれば その写真がルートの何番目かを返す */
    getCenteredPhotoIndex: () => {
      const photo = selectedPhotoId && findPhoto(selectedPhotoId)
      return photo && isCentered(photo) ? photo.location?.index : undefined
    },

    /** まだ本文になければ 現れてから移る */
    requestScrollTo: (id: PostPhotoId) => {
      selectedPhotoId = id
      centered = undefined
      const photo = findPhoto(id)
      awaited = photo ? undefined : { id, isLinked: false, scrollY: window.scrollY }
      if (photo) scrollToCenter(photo, prefersReducedMotion() ? 'instant' : 'smooth')
    },

    /** undefined を渡すと まだ着いていないリンクの写真を待つのをやめる */
    awaitLinkedPhoto: (id: PostPhotoId | undefined) => {
      if (id) awaited = { id, isLinked: true }
      else if (awaited?.isLinked) awaited = undefined
    },

    /** 前のページでの選択を持ち越さない */
    reset: () => {
      selectedPhotoId = undefined
      awaited = undefined
      centered = undefined
    },

    /** 待っていた写真へ移る 着いた後は画像の読み込みなどでずれても 読者がスクロールするまで中央に保つ */
    onLayout: (photos: readonly ArticlePhoto[]) => {
      articlePhotos = photos
      // 読み進めた読者を引き戻さない
      if (centered && hasScrolledFrom(centered)) centered = undefined
      // リンクで開いた直後はブラウザもスクロール位置を変えるので 読者の操作とみなさない
      if (awaited && !awaited.isLinked && hasScrolledFrom(awaited)) awaited = undefined

      const id = awaited?.id ?? centered?.id
      const photo = id && findPhoto(id)
      if (!photo) return
      scrollToCenter(photo, 'instant')
      selectedPhotoId = id
      centered = { id, scrollY: window.scrollY }

      const isLinkedPhotoReached = awaited?.isLinked
      awaited = undefined
      if (isLinkedPhotoReached) onLinkedPhotoReach()
    },
  }
}

const hasScrolledFrom = ({ scrollY }: { scrollY: number }) => window.scrollY !== scrollY

/** 写真が画面の中央に来るスクロール位置 ページ端を超えることもある */
const scrollYToCenter = ({ top, bottom }: ArticlePhoto) => (top + bottom - window.innerHeight) / 2

function scrollToCenter(photo: ArticlePhoto, behavior: ScrollBehavior) {
  window.scrollTo({ top: scrollYToCenter(photo), behavior })
}

/** ページ端の写真は中央まで寄せきれないので スクロールできる範囲で一番近い位置なら中央とみなす */
function isCentered(photo: ArticlePhoto) {
  const maxScrollY = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0)
  const toReachable = (scrollY: number) => clamp(scrollY, 0, maxScrollY)
  // 端で引っ張ったときに scrollY もページの外へ出るブラウザがある
  const distance = toReachable(window.scrollY) - toReachable(scrollYToCenter(photo))
  return Math.abs(distance) <= TOLERANCE_PX
}
