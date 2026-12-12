import { useSyncExternalStore } from 'react'

import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

/** 記事の中の写真を指す URL のフラグメント */
export const photoFragment = (id: PostPhotoId) => `#photo-${encodeURIComponent(id)}`

const clearListeners = new Set<() => void>()

/** 履歴を増やさずに URL からフラグメントだけを消す */
export function clearFragment() {
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', pathname + search)
  for (const listener of clearListeners) listener()
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  clearListeners.add(onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
    clearListeners.delete(onChange)
  }
}

/** URL のフラグメントが指している写真 */
export function useLinkedPhotoId(locations: readonly PostImageLocation[]): PostPhotoId | undefined {
  const hash = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => '',
  )
  return hash ? locations.find(photo => photoFragment(photo.id) === hash)?.id : undefined
}
