'use client'

import { useCallback } from 'react'

import { BlogPost, BlogSinglePageNumberSchema } from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { PageNavigation as SharedPageNavigation } from '@/components/organisms/PageNavigation'
import { NODE_ENV } from '@/env/client'

import { blogPostPagePath } from '../paths'

type Props = {
  entry: BlogPost
  doNotShowOnFirst?: boolean
}

export const PageNavigation = ({ entry, doNotShowOnFirst = false }: Props) => {
  const createPath = useCallback(
    (pageNo: number) => {
      let href = entry.previewContentId
        ? `/blog/preview/${entry.previewContentId}/${pageNo}`
        : blogPostPagePath(entry.slug, validate(BlogSinglePageNumberSchema, pageNo))

      if (NODE_ENV === 'production') {
        href += '#article'
      }

      return href
    },
    [entry.previewContentId, entry.slug],
  )

  const isHidden =
    entry.numberOfPages === 1 ||
    entry.currentPage === 'all' ||
    (doNotShowOnFirst && entry.currentPage <= 1 && process.env.NODE_ENV === 'production')

  // The check for 'all' is necessary for type narrowing
  if (isHidden || entry.currentPage === 'all') {
    return null
  }

  return (
    <SharedPageNavigation
      currentPage={entry.currentPage}
      lastPage={entry.numberOfPages}
      createPath={createPath}
      showNextPrevButtons
    />
  )
}
