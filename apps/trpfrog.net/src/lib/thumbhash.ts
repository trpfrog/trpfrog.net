import { thumbHashToDataURL } from 'thumbhash'

import { tryOr } from '@trpfrog.net/utils'

function base64UrlToBytes(base64Url: string) {
  const binary = atob(base64Url.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

/** 記事の画像 src の th= に書いた base64url の ThumbHash を blurDataURL にする */
export function thumbHashToBlurDataURL(thumbHash: string | undefined) {
  if (!thumbHash) return undefined
  return tryOr(() => thumbHashToDataURL(base64UrlToBytes(thumbHash)), undefined)
}
