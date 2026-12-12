import * as React from 'react'

import { cacheLife } from 'next/cache'

import {
  BLOG_PAGE_NUMBER__ALL,
  BlogPost,
  extractImageLocations,
  type PostImageLocation,
} from '@trpfrog.net/posts'

import { gridLayoutStyle, MainWrapper } from '@/components/atoms/MainWrapper'
import { Block } from '@/components/molecules/Block'
import { ArticleHeader } from '@blog/_components/ArticleHeader'
import { ArticleSidebar } from '@blog/_components/ArticleSidebar'
import { ArticleSkeleton } from '@blog/_components/ArticleSkeleton'
import { EntryButtons } from '@blog/_components/EntryButtons'
import { RelatedPosts } from '@blog/_components/RelatedPosts'
import { WalkMinimap } from '@blog/_components/WalkMinimap'
import { fetchPost, fetchPostList } from '@blog/rpc'

import styles from './layout.module.css'

export default async function Layout(props: LayoutProps<'/blog/[slug]'>) {
  'use cache'

  const { slug } = await props.params
  cacheLife('cache-if-production')

  const entry = await fetchPost(slug)
  let imageLocations: PostImageLocation[] = []
  if (entry.minimap === 'enabled') {
    const wholeEntry =
      entry.numberOfPages > 1 ? await fetchPost(slug, BLOG_PAGE_NUMBER__ALL) : entry
    imageLocations = extractImageLocations(wholeEntry.content)
  }
  const tags = entry.tags
  const relatedPosts: BlogPost[] = tags[0]
    ? await fetchPostList(tags[0]).then(posts => posts.filter(post => post.slug !== slug))
    : []

  return (
    <MainWrapper gridLayout className={styles.layout}>
      <ArticleHeader post={entry} />
      <div className={styles.main_content}>
        <div className={gridLayoutStyle({ class: styles.article_wrapper })}>
          <React.Suspense fallback={<ArticleSkeleton />}>{props.children}</React.Suspense>
        </div>
        <aside>
          <ArticleSidebar post={entry} imageLocations={imageLocations} />
        </aside>
      </div>
      <Block id={styles.entry_bottom_buttons}>
        <EntryButtons post={entry} />
      </Block>
      <RelatedPosts tag={entry.tags[0]} relatedPosts={relatedPosts} />
      <WalkMinimap placement="floating" slug={slug} locations={imageLocations} />
    </MainWrapper>
  )
}
