'use client'

import { type ReactNode, useState } from 'react'

import { useRouter } from 'next/navigation'

import {
  faArrowUpRightFromSquare,
  faLocationArrow,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { createHoverCardController } from '@ui-sdk/react/hover-card'

import { articleImageUrl } from '@trpfrog.net/constants'
import type { PostImageLocation } from '@trpfrog.net/posts'

import { Block } from '@/components/molecules/Block'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { thumbHashToBlurDataURL } from '@/lib/thumbhash'
import { blogPostPagePath } from '@blog/paths'

import { useCurrentBlogPage } from '../useCurrentBlogPage'
import {
  WalkMinimapDirection,
  WalkMinimapDistance,
  WalkMinimapMap,
  WalkMinimapNearestPhoto,
  WalkMinimapPhotoPoints,
  WalkMinimapRoot,
} from './parts'
import { photoFragment } from './photoFragment'
import { PhotoPoints } from './PhotoPoints'
import type { WalkMinimapOptions } from './walk-minimap'

import styles from './index.module.css'

/** 記事のサイドバーが出る幅 layout.module.css と揃える */
const SIDEBAR_MEDIA_QUERY = '(min-width: 1300px)'

type Props = {
  slug: string
  locations: readonly PostImageLocation[]
  placement: 'sidebar' | 'floating'
}

function googleMapsUrl({ lat, lng }: PostImageLocation) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}

function GoogleMapsLink() {
  return (
    <WalkMinimapNearestPhoto
      target="_blank"
      rel="noreferrer"
      className={styles.google_maps_link}
      render={(props, { location }) => {
        if (!location) return <></>
        const blur = thumbHashToBlurDataURL(location.thumbHash)
        return (
          <a {...props} href={googleMapsUrl(location)}>
            <img
              src={articleImageUrl(location)}
              alt=""
              style={{ backgroundImage: blur ? `url(${blur})` : undefined }}
            />
            <span className={styles.google_maps_label}>Googleマップで表示</span>
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
        )
      }}
    />
  )
}

function DirectionArrow() {
  return (
    <WalkMinimapDirection className={styles.direction_arrow}>
      <FontAwesomeIcon icon={faLocationArrow} />
    </WalkMinimapDirection>
  )
}

function WalkedDistance({ className }: { className?: string }) {
  return <WalkMinimapDistance className={className}>{({ walked }) => walked}</WalkMinimapDistance>
}

type FrameProps = WalkMinimapOptions & { children: ReactNode }

function SidebarFrame({ children, ...options }: FrameProps) {
  return (
    <WalkMinimapRoot
      {...options}
      className={styles.sidebar}
      aria-label="撮影地点の地図"
      render={<Block />}
    >
      <header className={styles.heading}>
        <DirectionArrow />
        <span>徒歩ルート</span>
        <WalkedDistance className={styles.distance} />
      </header>
      {children}
    </WalkMinimapRoot>
  )
}

function FloatingFrame({ children, ...options }: FrameProps) {
  const [open, setOpen] = useState(false)
  return (
    <WalkMinimapRoot
      {...options}
      className={styles.floating}
      render={<Collapsible open={open} onOpenChange={setOpen} />}
    >
      <CollapsiblePanel className={styles.floating_panel}>{children}</CollapsiblePanel>
      <CollapsibleTrigger
        className={styles.tag}
        aria-label={open ? '撮影地点の地図を閉じる' : '撮影地点の地図を開く'}
      >
        {open ? <FontAwesomeIcon icon={faXmark} /> : <DirectionArrow />}
        <WalkedDistance />
      </CollapsibleTrigger>
    </WalkMinimapRoot>
  )
}

function Minimap({ slug, locations, placement }: Props) {
  const page = useCurrentBlogPage()
  const router = useRouter()
  const [preview] = useState(createHoverCardController<number>)
  const photoHref = (index: number) =>
    `${blogPostPagePath(slug, locations[index]?.page ?? 1)}${photoFragment(index)}`

  const Frame = placement === 'sidebar' ? SidebarFrame : FloatingFrame
  return (
    <Frame
      locations={locations}
      page={page}
      // 写真までのスクロールは WalkMinimapRoot がする
      onOtherPagePhotoSelect={index => router.push(photoHref(index), { scroll: false })}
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
