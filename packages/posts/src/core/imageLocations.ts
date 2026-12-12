import {
  type ArticleImageLocation,
  type ArticleImageSrc,
  parseArticleImageSrc,
} from './articleImageSrc.ts'

export interface PostImageLocation extends ArticleImageLocation, Omit<ArticleImageSrc, 'location'> {
  page: number
}

const tokenRegex = /<span id="original-page-(\d+)"\s*\/>|!\[[^\]]*\]\(([^)\s]+)/g

/** 全ページを連結した本文から 撮影地点を持つ画像を記事内の順に取り出す */
export function extractImageLocations(content: string[]): PostImageLocation[] {
  const locations: PostImageLocation[] = []
  let page = 1
  for (const match of content.join('\n').matchAll(tokenRegex)) {
    const [, pageMarker, src] = match
    if (pageMarker) {
      page = Number(pageMarker)
      continue
    }
    const { location, ...image } = parseArticleImageSrc(src ?? '')
    if (location) locations.push({ ...image, page, ...location })
  }
  return locations
}
