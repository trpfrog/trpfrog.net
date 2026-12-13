import type { ImageLoader } from 'next/image'

import { mediaImageUrl } from '@trpfrog.net/constants'

export const mediaLoader: ImageLoader = ({ src, width, quality }) =>
  mediaImageUrl(src, { width, quality })

const ARTICLE_IMAGE_QUALITY = 50
const ARTICLE_IMAGE_MIN_WIDTH = 1000
const ARTICLE_IMAGE_MAX_HEIGHT = 700

/** 本文の画像の大きさと画質 小さい画像は広げ 縦に長い画像は縮める 大きさが分からない画像は 4:3 とみなす */
export function fitArticleImage(width = 1000, height = 750) {
  if (width < ARTICLE_IMAGE_MIN_WIDTH) {
    height = Math.round(ARTICLE_IMAGE_MIN_WIDTH * (height / width))
    width = ARTICLE_IMAGE_MIN_WIDTH
  }
  if (height > ARTICLE_IMAGE_MAX_HEIGHT) {
    width = Math.round(ARTICLE_IMAGE_MAX_HEIGHT * (width / height))
    height = ARTICLE_IMAGE_MAX_HEIGHT
  }
  return { width, height, quality: ARTICLE_IMAGE_QUALITY }
}

/** 本文に表示されるのと同じ URL 地図のプレビューなどで使って画像の変換を増やさない */
export function articleImageUrl(image: { key: string; width?: number; height?: number }) {
  const { width, quality } = fitArticleImage(image.width, image.height)
  return mediaImageUrl(image.key, { width, quality })
}
