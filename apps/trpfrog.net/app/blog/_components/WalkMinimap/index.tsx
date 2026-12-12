'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'

import { createHoverCardController } from '@ui-sdk/react/hover-card'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { useMediaQuery } from '@/hooks/useMediaQuery'
import { blogPostPagePath } from '@blog/paths'

import { useCurrentBlogPage } from '../useCurrentBlogPage'
import { FloatingFrame, GoogleMapsLink, PhotoPoints, SidebarFrame } from './components'
import { clearFragment, photoFragment, useLinkedPhotoId } from './photoFragment'
import { WalkMinimapMap } from './primitive'

import styles from './index.module.css'

/** 記事のサイドバーが出る幅 layout.module.css と揃える */
const SIDEBAR_MEDIA_QUERY = '(min-width: 1300px)'

type Props = {
  slug: string
  locations: readonly PostImageLocation[]
  placement: 'sidebar' | 'floating'
}

/** 記事の写真をたどった徒歩ルートの地図 撮影地点がなければ何も出さない */
export function WalkMinimap(props: Props) {
  if (props.locations.length === 0) return null
  // 別の記事へ移ったら前の記事の状態を持ち越さない
  return <MinimapPlacement key={props.slug} {...props} />
}

/** サイドバーが出る幅ではサイドバーに常駐させ それより狭いときは右下のタグから開く */
function MinimapPlacement(props: Props) {
  const isWide = useMediaQuery(SIDEBAR_MEDIA_QUERY)
  if (isWide === undefined) return null
  const visiblePlacement = isWide ? 'sidebar' : 'floating'
  // 幅をまたぐと地図を作り直すので 縮尺や開閉は最初の状態に戻る
  return props.placement === visiblePlacement ? <MinimapContent {...props} /> : null
}

/** 地図の中身と Next.js のルーティングとのつなぎ */
function MinimapContent({ slug, locations, placement }: Props) {
  const page = useCurrentBlogPage()
  const router = useRouter()
  const linkedPhotoId = useLinkedPhotoId(locations)
  // 写真のプレビューを地図の操作からも閉じられるようにする
  const [preview] = useState(createHoverCardController<PostImageLocation>)
  // クリックしなくてもリンクとして開けるように写真のあるページの URL を渡す
  const photoHref = (photo: PostImageLocation) =>
    blogPostPagePath(slug, photo.page) + photoFragment(photo.id)

  const Frame = placement === 'sidebar' ? SidebarFrame : FloatingFrame
  return (
    <Frame
      locations={locations}
      page={page}
      linkedPhotoId={linkedPhotoId}
      // 残しておくと再読み込みのたびに写真の位置へ戻される
      onLinkedPhotoReach={clearFragment}
      onPhotoSelect={(photo, { isOnCurrentPage }) => {
        // ページの先頭へは動かさず linkedPhotoId の写真へ直接移る
        if (!isOnCurrentPage) router.push(photoHref(photo), { scroll: false })
      }}
      onMapMoveStart={() => preview.close()}
    >
      <div className={styles.map_area}>
        <WalkMinimapMap className={styles.map} aria-label="写真の撮影地点" />
        <PhotoPoints preview={preview} photoHref={photoHref} />
        <GoogleMapsLink />
      </div>
    </Frame>
  )
}
