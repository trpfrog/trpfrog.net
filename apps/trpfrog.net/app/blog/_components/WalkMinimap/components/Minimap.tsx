import { useState } from 'react'

import { createHoverCardController } from '@ui-sdk/react/hover-card'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { WalkMinimapMap, type WalkMinimapOptions } from '../primitive'
import { FloatingFrame } from './FloatingFrame'
import { GoogleMapsLink } from './GoogleMapsLink'
import { PhotoPoints } from './PhotoPoints'
import { SidebarFrame } from './SidebarFrame'

import styles from './Minimap.module.css'

type Props = Pick<
  WalkMinimapOptions,
  'locations' | 'page' | 'linkedPhotoId' | 'onLinkedPhotoReach' | 'onPhotoSelect'
> & {
  placement: 'sidebar' | 'floating'
  /** クリックしなくてもリンクとして開けるように 写真のあるページの URL を返す */
  photoHref: (photo: PostImageLocation) => string
}

/** 枠と地図と写真の点を組み合わせたミニマップ */
export function Minimap({ placement, photoHref, ...options }: Props) {
  // 写真のプレビューを地図の操作からも閉じられるようにする
  const [preview] = useState(createHoverCardController<PostImageLocation>)
  const Frame = placement === 'sidebar' ? SidebarFrame : FloatingFrame
  return (
    <Frame {...options} onMapMoveStart={() => preview.close()}>
      <div className={styles.map_area}>
        <WalkMinimapMap className={styles.map} aria-label="写真の撮影地点" />
        <PhotoPoints preview={preview} photoHref={photoHref} />
        <GoogleMapsLink />
      </div>
    </Frame>
  )
}
