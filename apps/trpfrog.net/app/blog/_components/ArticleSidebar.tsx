'use client'

import { BlogPost, PostImageLocation } from '@trpfrog.net/posts'

import { Block } from '@/components/molecules/Block'
import { StickToTop } from '@/components/organisms/Header'
import { ArticleCard } from '@blog/_components/ArticleCard'
import { PageNavigation } from '@blog/_components/PageNavigation'
import { useCurrentBlogPage } from '@blog/_components/useCurrentBlogPage'
import { WalkMinimap } from '@blog/_components/WalkMinimap'

import { RichEntryButtons } from './EntryButtons'

type Props = {
  post: BlogPost
  imageLocations: PostImageLocation[]
}

export function ArticleSidebar({ post, imageLocations }: Props) {
  const currentPage = useCurrentBlogPage()

  const postForPageNavigation = {
    ...post,
    currentPage,
  }

  return (
    <StickToTop top="1em">
      {/* 地図を画面に収めるため 地図があるときは記事カードを出さない */}
      {imageLocations.length === 0 && (
        <ArticleCard
          entry={post}
          style={{
            pointerEvents: 'none',
            marginBottom: '1em',
          }}
        />
      )}
      <Block className="tw:h-fit tw:sticky tw:top-4" style={{ padding: '1.5em 0.5em' }}>
        <div style={{ transform: 'scale(0.9)', transformOrigin: 'top' }}>
          <RichEntryButtons post={post} extended={false} />
          <div style={{ height: '1em' }} />
          <PageNavigation entry={postForPageNavigation} />
        </div>
      </Block>
      <WalkMinimap placement="sidebar" slug={post.slug} locations={imageLocations} />
    </StickToTop>
  )
}
