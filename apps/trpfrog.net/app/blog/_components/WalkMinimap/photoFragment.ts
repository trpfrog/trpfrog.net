import type { PostPhotoId } from '@trpfrog.net/posts'

/** 記事の中の写真を指す URL のフラグメント */
export const photoFragment = (id: PostPhotoId) => `#photo-${encodeURIComponent(id)}`

/** 履歴を増やさずに URL からフラグメントだけを消す */
export function clearFragment() {
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', pathname + search)
}
