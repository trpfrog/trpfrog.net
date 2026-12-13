import { usePathname } from 'next/navigation'

import { BLOG_PAGE_NUMBER__1, BlogPageNumberSchema } from '@trpfrog.net/posts'
import { tryOr, validateUnknown } from '@trpfrog.net/utils'

// ページ番号を反映させるためだけに fetch すると時間がかかるのでパスから取得する
export function useCurrentBlogPage() {
  const rawPageNumber = usePathname().split('/').pop()
  return tryOr(() => validateUnknown(BlogPageNumberSchema, rawPageNumber), BLOG_PAGE_NUMBER__1)
}
