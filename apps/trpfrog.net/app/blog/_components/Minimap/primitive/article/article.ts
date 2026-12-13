import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

import type { Route } from '../../lib/route/route'

/** 地図と結びつける記事 */
export interface Article {
  route: Route<PostImageLocation>
  /** いま読んでいるページ */
  page: BlogPageNumber
}

/** 読んでいるページにある写真か 全ページ表示ではどの写真もある */
export const isPhotoOnPage = (photo: PostImageLocation, page: BlogPageNumber) =>
  page === 'all' || photo.page === page
