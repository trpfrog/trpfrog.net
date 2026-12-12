'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'

import { createHoverCardController } from '@ui-sdk/react/hover-card'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { useMediaQuery } from '@/hooks/useMediaQuery'
import { blogPostPagePath } from '@blog/paths'

import { useCurrentBlogPage } from '../useCurrentBlogPage'
import { photoFragment } from './article/photoFragment'
import { FloatingFrame } from './components/FloatingFrame'
import { GoogleMapsLink } from './components/GoogleMapsLink'
import { PhotoPoints } from './components/PhotoPoints'
import { SidebarFrame } from './components/SidebarFrame'
import { WalkMinimapMap, WalkMinimapPhotoPoints } from './primitive/parts'

import styles from './index.module.css'

/** 記事のサイドバーが出る幅 layout.module.css と揃える */
const SIDEBAR_MEDIA_QUERY = '(min-width: 1300px)'

type Props = {
  slug: string
  locations: readonly PostImageLocation[]
  placement: 'sidebar' | 'floating'
}

function Minimap({ slug, locations, placement }: Props) {
  const page = useCurrentBlogPage()
  const router = useRouter()
  const [preview] = useState(createHoverCardController<number>)
  const photoHref = (photo: PostImageLocation) =>
    blogPostPagePath(slug, photo.page) + photoFragment(photo)

  const Frame = placement === 'sidebar' ? SidebarFrame : FloatingFrame
  return (
    <Frame
      locations={locations}
      page={page}
      // 写真までのスクロールは WalkMinimapRoot がする
      onOtherPagePhotoSelect={photo => router.push(photoHref(photo), { scroll: false })}
      onMapMoveStart={() => preview.close()}
    >
      <div className={styles.map_area}>
        <WalkMinimapMap className={styles.map} />
        <WalkMinimapPhotoPoints>
          {({ photoPoints }) => (
            <PhotoPoints
              locations={locations}
              containers={photoPoints}
              preview={preview}
              photoHref={photoHref}
            />
          )}
        </WalkMinimapPhotoPoints>
        <GoogleMapsLink />
      </div>
    </Frame>
  )
}

/** サイドバーが出る幅ではサイドバーに常駐させ それより狭いときは右下のタグから開く */
function ResponsiveMinimap(props: Props) {
  const isWide = useMediaQuery(SIDEBAR_MEDIA_QUERY)
  if (isWide === undefined) return null
  const visiblePlacement = isWide ? 'sidebar' : 'floating'
  return props.placement === visiblePlacement ? <Minimap {...props} /> : null
}

export function WalkMinimap(props: Props) {
  if (props.locations.length === 0) return null
  return <ResponsiveMinimap key={props.slug} {...props} />
}
