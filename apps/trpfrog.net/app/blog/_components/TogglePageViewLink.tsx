'use client'

import { usePathname } from 'next/navigation'

import { IconProp } from '@fortawesome/fontawesome-svg-core'
import { faFileLines, faToiletPaper } from '@fortawesome/free-solid-svg-icons'

import { BlogPost } from '@trpfrog.net/posts'

import { blogPostPagePath } from '../paths'
import { EntryButton } from './EntryButton'

export function TogglePageViewLink({ post }: { post: BlogPost }) {
  const pathname = usePathname() ?? ''
  const anchor = pathname.split('#').slice(-1)[0]

  let previousArticlePage = NaN
  const originalPageAnchor = 'original-page-'
  if (anchor.startsWith(originalPageAnchor)) {
    previousArticlePage = parseInt(anchor.replace(originalPageAnchor, ''), 10)
  }

  let url: string
  let text: string
  let icon: IconProp

  if (post.currentPage === 'all') {
    url = blogPostPagePath(post.slug, previousArticlePage || 1)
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
