import type { PostPhotoId } from '@trpfrog.net/posts'

import { clamp } from '@/lib/utils'

import type { Bounds } from '../../lib/scroll/photoRows'
import { prefersReducedMotion } from '../behaviors/prefersReducedMotion'
import type { ArticlePhoto } from './matchPhotosToLocations'
import { openDetailsAround } from './openDetails'

/** スクロール位置の端数で写真から離れたとみなさないための余裕 */
const TOLERANCE_PX = 1

/** 選ばれた写真 読者がスクロールを再開したら忘れる */
type Selection = { id: PostPhotoId } & (
  | {
      /** 本文に現れるのを待っている */
      phase: 'waiting'
      isLinked: boolean
      /** 選ばれたときのスクロール位置 */
      scrollY: number
      /** 折りたたみを開くと 読者が動かさなくてもスクロール位置が変わることがある */
      isOpeningDetails: boolean
    }
  | {
      /** 写真へスクロールしている */
      phase: 'moving'
      targetY: number
      /** これまでに一番近づいたときの残りの距離 */
      remainingPx: number
    }
  | {
      /** できるだけ画面中央に寄せて止まっている */
      phase: 'holding'
      scrollY: number
    }
)

/** 選ばれた写真やリンクで指定された写真まで 本文をスクロールする */
export function createPhotoNavigation({ onLinkedPhotoReach }: { onLinkedPhotoReach: () => void }) {
  let articlePhotos: readonly ArticlePhoto[] = []
  let selection: Selection | undefined

  const findPhoto = (id: PostPhotoId) => articlePhotos.find(({ location }) => location?.id === id)

  const waitFor = (id: PostPhotoId, { isLinked }: { isLinked: boolean }) => {
    const photo = findPhoto(id)
    selection = {
      id,
      phase: 'waiting',
      isLinked,
      scrollY: window.scrollY,
      isOpeningDetails: photo !== undefined,
    }
    if (photo) openDetailsAround(photo.element)
  }

  const moveTo = (id: PostPhotoId, bounds: Bounds) => {
    selection = { id, phase: 'moving', targetY: scrollYToCenter(bounds), remainingPx: Infinity }
    scrollToCenter(bounds, prefersReducedMotion() ? 'instant' : 'smooth')
  }

  const holdAt = (id: PostPhotoId, bounds: Bounds) => {
    scrollToCenter(bounds, 'instant')
    selection = { id, phase: 'holding', scrollY: window.scrollY }
  }

  return {
    /** 現在地として見せる 選ばれた写真が記事の何番目か まだ本文に現れていなければ undefined */
    getSelectedPhotoIndex: () =>
      selection && selection.phase !== 'waiting'
        ? findPhoto(selection.id)?.location?.index
        : undefined,

    /** まだ本文に見えていなければ 現れてから移る */
    requestScrollTo: (id: PostPhotoId) => {
      const bounds = findPhoto(id)?.bounds
      if (bounds) moveTo(id, bounds)
      else waitFor(id, { isLinked: false })
    },

    /** undefined を渡すと まだ着いていないリンクの写真を待つのをやめる */
    awaitLinkedPhoto: (id: PostPhotoId | undefined) => {
      if (id) waitFor(id, { isLinked: true })
      else if (selection?.phase === 'waiting' && selection.isLinked) selection = undefined
    },

    /** 前のページでの選択を持ち越さない */
    reset: () => {
      selection = undefined
    },

    /** 読者が自分で読み進めようとした 着いた後は実際に動くまで選択を残す */
    onReaderScroll: () => {
      const isInterrupted =
        selection?.phase === 'moving' || (selection?.phase === 'waiting' && !selection.isLinked)
      if (isInterrupted) selection = undefined
    },

    onViewportChange: () => {
      if (!selection || selection.phase === 'waiting') return
      const bounds = findPhoto(selection.id)?.bounds
      if (!bounds || (selection.phase === 'holding' && hasScrolledFrom(selection.scrollY))) {
        selection = undefined
        return
      }
      if (selection.phase !== 'moving') return
      const remainingPx = distanceToCenter(bounds)
      if (remainingPx <= TOLERANCE_PX) {
        selection = { id: selection.id, phase: 'holding', scrollY: window.scrollY }
      } else if (remainingPx > selection.remainingPx + TOLERANCE_PX) {
        // スクロールバーなどで 写真から遠ざかった
        selection = undefined
      } else {
        selection.remainingPx = remainingPx
      }
    },

    /** 待っていた写真へ移る 着いた後は画像の読み込みなどでずれても 読者がスクロールするまで中央に保つ */
    onLayout: (photos: readonly ArticlePhoto[]) => {
      articlePhotos = photos
      if (!selection) return
      const { id } = selection
      const photo = findPhoto(id)

      if (selection.phase === 'waiting') {
        // リンクで開いた直後はブラウザもスクロール位置を変えるので 読者の操作とみなさない
        const canMoveByItself = selection.isLinked || selection.isOpeningDetails
        if (!canMoveByItself && hasScrolledFrom(selection.scrollY)) {
          selection = undefined
        } else if (photo?.bounds) {
          const { isLinked } = selection
          holdAt(id, photo.bounds)
          if (isLinked) onLinkedPhotoReach()
        } else if (photo) {
          // 入れ子の折りたたみは 外側を開くと現れる
          selection.isOpeningDetails = true
          openDetailsAround(photo.element)
        }
        return
      }

      if (!photo?.bounds) {
        selection = undefined
      } else if (selection.phase === 'moving') {
        const shiftPx = Math.abs(scrollYToCenter(photo.bounds) - selection.targetY)
        if (shiftPx > TOLERANCE_PX) moveTo(id, photo.bounds)
      } else if (
        !hasScrolledFrom(selection.scrollY) ||
        // 上の画像が読み込まれて ブラウザが見えている場所を保った
        distanceToCenter(photo.bounds) <= TOLERANCE_PX
      ) {
        holdAt(id, photo.bounds)
      } else {
        // 読み進めた読者を引き戻さない
        selection = undefined
      }
    },
  }
}

const hasScrolledFrom = (scrollY: number) =>
  Math.abs(toReachable(window.scrollY) - toReachable(scrollY)) > TOLERANCE_PX

/** 写真が画面の中央に来るスクロール位置 ページ端を超えることもある */
const scrollYToCenter = ({ top, bottom }: Bounds) => (top + bottom - window.innerHeight) / 2

function scrollToCenter(bounds: Bounds, behavior: ScrollBehavior) {
  window.scrollTo({ top: scrollYToCenter(bounds), behavior })
}

/** スクロールできる量 */
export const getMaxScrollY = () =>
  Math.max(document.documentElement.scrollHeight - window.innerHeight, 0)

/** 端で引っ張ったときに scrollY がページの外へ出るブラウザがある */
const toReachable = (scrollY: number) => clamp(scrollY, 0, getMaxScrollY())

/** ページ端の写真は中央まで寄せきれないので スクロールできる範囲で一番近い位置までの距離を測る */
const distanceToCenter = (bounds: Bounds) =>
  Math.abs(toReachable(window.scrollY) - toReachable(scrollYToCenter(bounds)))
