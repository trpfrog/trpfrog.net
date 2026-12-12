'use client'

import { usePathname } from 'next/navigation'

import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { faFileLines, faToiletPaper } from '@fortawesome/free-solid-svg-icons'

import { BLOG_PAGE_NUMBER__1, BlogPost, BlogSinglePageNumberSchema } from '@trpfrog.net/posts'
import { tryOr, validate } from '@trpfrog.net/utils'

import { blogPostPagePath } from '../paths'
import { EntryButton } from './EntryButton'

export function TogglePageViewLink({ post }: { post: BlogPost }) {
  const pathname = usePathname() ?? ''
  const anchor = pathname.split('#').slice(-1)[0]

  const previousArticlePage = tryOr(
    () => validate(BlogSinglePageNumberSchema, anchor.replace(/^original-page-/, '')),
    BLOG_PAGE_NUMBER__1,
  )

  let url: string
  let text: string
  let icon: IconProp

  if (post.currentPage === 'all') {
    url = blogPostPagePath(post.slug, previousArticlePage)
    text = '分割表示'
    icon = faFileLines
  } else {
    url =
      `/blog/${post.slug}/all` +
      (post.currentPage === 1 ? '' : '#original-page-' + post.currentPage)
    icon = faToiletPaper
    text = '全文表示'
  }

  return <EntryButton href={url} icon={icon} text={text} />
}
