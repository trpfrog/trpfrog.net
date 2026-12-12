import {
  type ArticleImageLocation,
  type ArticleImageSrc,
  parseArticleImageSrc,
} from './articleImageSrc.ts'
import { removeCodeSamples } from './removeCodeSamples.ts'

export interface PostImageLocation extends ArticleImageLocation, Omit<ArticleImageSrc, 'location'> {
  /** 記事の中での写真の ID 同じファイルが 2 回目に出てきたら a.jpg~2 のように出現番号を付ける */
  id: string
  page: number
}

export interface PostPhotoLocations {
  slug: string
  title: string
  locations: PostImageLocation[]
}

const tokenRegex = /<span id="original-page-(\d+)"\s*\/>|!\[[^\]]*\]\(([^)\s]+)/g

/** 全ページを連結した本文から 撮影地点を持つ画像を記事内の順に取り出す */
export function extractImageLocations(content: string[]): PostImageLocation[] {
  const locations: PostImageLocation[] = []
  const occurrences = new Map<string, number>()
  let page = 1
  for (const match of removeCodeSamples(content.join('\n')).matchAll(tokenRegex)) {
    const [, pageMarker, src] = match
    if (pageMarker) {
      page = Number(pageMarker)
      continue
    }
    const { location, ...image } = parseArticleImageSrc(src ?? '')
    if (!location) continue

    const fileName = image.key.split('/').at(-1) ?? image.key
    const occurrence = (occurrences.get(fileName) ?? 0) + 1
    occurrences.set(fileName, occurrence)
    const id = occurrence === 1 ? fileName : `${fileName}~${occurrence}`
    locations.push({ id, ...image, page, ...location })
  }
  return locations
}
