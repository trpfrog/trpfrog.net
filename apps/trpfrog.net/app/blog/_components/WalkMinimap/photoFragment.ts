/** 記事の何枚目の写真かを表す URL のフラグメント index は locations の添字 */
export const photoFragment = (index: number) => `#photo-${index + 1}`

export function readPhotoFragment() {
  const order = /^#photo-(\d+)$/.exec(window.location.hash)?.[1]
  return order === undefined ? undefined : Number(order) - 1
}

export function clearPhotoFragment() {
  if (readPhotoFragment() === undefined) return
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', pathname + search)
}
