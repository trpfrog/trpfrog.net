import type { Except } from 'type-fest'
import * as v from 'valibot'

import { InferSchemaOutput, validate } from '@trpfrog.net/utils'

import {
  type ArticleImageLocation,
  type ArticleImageSrc,
  parseArticleImageSrc,
} from './articleImageSrc.ts'
import {
  BLOG_PAGE_NUMBER__1,
  type BlogSinglePageNumber,
  BlogSinglePageNumberSchema,
} from './blogPost.ts'
import { removeCodeSamples } from './removeCodeSamples.ts'

const PostPhotoIdSchema = v.pipe(
  v.string(),
  v.nonEmpty(),
  v.brand('@trpfrog.net/posts/PostPhotoId'),
)

/** 記事の中での写真の ID 画像ファイルの key とは違い 同じ画像でも出てくるたびに変わる */
export type PostPhotoId = InferSchemaOutput<typeof PostPhotoIdSchema>

/** 同じファイルが 2 回目に出てきたら a.jpg~2 のように出現番号を付ける */
const createPostPhotoId = (fileName: string, occurrence: number) =>
  validate(PostPhotoIdSchema, occurrence === 1 ? fileName : `${fileName}~${occurrence}`)

export interface PostImageLocation
  extends ArticleImageLocation, Except<ArticleImageSrc, 'location'> {
  id: PostPhotoId
  page: BlogSinglePageNumber
}

export interface PostPhotoLocations {
  slug: string
  title: string
  locations: PostImageLocation[]
}

/** ページの境目の目印か Markdown の画像 */
const tokenRegex = /<span id="original-page-(\d+)"\s*\/>|!\[[^\]]*\]\(([^)\s]+)/g

/** 全ページを連結した本文から 撮影地点を持つ画像を記事内の順に取り出す */
export function extractImageLocations(content: string[]): PostImageLocation[] {
  const locations: PostImageLocation[] = []
  const occurrences = new Map<string, number>()
  let page = BLOG_PAGE_NUMBER__1
  for (const match of removeCodeSamples(content.join('\n')).matchAll(tokenRegex)) {
    const [, pageMarker, src] = match
    // 境目を越えたら それより後の画像は次のページのもの
    if (pageMarker) {
      page = validate(BlogSinglePageNumberSchema, pageMarker)
      continue
    }
    const { location, ...image } = parseArticleImageSrc(src ?? '')
    if (!location) continue

    const fileName = image.key.split('/').at(-1) ?? image.key
    // 同じファイルが何回目に出てきたか
    const occurrence = (occurrences.get(fileName) ?? 0) + 1
    occurrences.set(fileName, occurrence)
    const id = createPostPhotoId(fileName, occurrence)
    locations.push({ id, ...image, page, ...location })
  }
  return locations
}
