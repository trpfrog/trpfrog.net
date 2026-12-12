import type { PostImageLocation } from '@trpfrog.net/posts'

/** 記事の中の写真を指す URL のフラグメント */
export const photoFragment = ({ id }: Pick<PostImageLocation, 'id'>) =>
  `#photo-${encodeURIComponent(id)}`

export function clearFragment() {
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', pathname + search)
}
