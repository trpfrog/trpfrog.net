import { createPortal } from 'react-dom'

import {
  HoverCard,
  HoverCardArrow,
  HoverCardContent,
  type HoverCardController,
  HoverCardTrigger,
} from '@ui-sdk/react/hover-card'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { WalkMinimapPhoto, WalkMinimapPhotoPoints } from '../primitive'
import { photoBlurStyle, PhotoThumbnail } from './PhotoThumbnail'

import styles from './PhotoPoints.module.css'

type Props = {
  preview: HoverCardController<PostImageLocation>
  photoHref: (photo: PostImageLocation) => string
}

/** 地図上の写真の点と カーソルを合わせたときのプレビュー */
export function PhotoPoints({ preview, photoHref }: Props) {
  return (
    <>
      <WalkMinimapPhotoPoints>
        {({ photoPoints }) =>
          // Leaflet が作ったマーカーの中に React の部品を描く
          photoPoints.map(({ index, photo, container }) =>
            createPortal(
              <PhotoPoint index={index} photo={photo} preview={preview} href={photoHref(photo)} />,
              container,
              photo.id,
            ),
          )
        }
      </WalkMinimapPhotoPoints>
      {/* プレビューは 1 つだけ用意して 指している点の写真に差し替える */}
      <HoverCard controller={preview} delay={100} closeDelay={100}>
        <HoverCardContent<PostImageLocation> side="top" sideOffset={10} className={styles.preview}>
          {({ payload: photo }) =>
            photo && (
              <>
                <PhotoThumbnail photo={photo} />
                <HoverCardArrow className={styles.preview_arrow} />
              </>
            )
          }
        </HoverCardContent>
      </HoverCard>
    </>
  )
}

type PhotoPointProps = {
  index: number
  photo: PostImageLocation
  preview: HoverCardController<PostImageLocation>
  href: string
}

function PhotoPoint({ index, photo, preview, href }: PhotoPointProps) {
  return (
    <WalkMinimapPhoto
      value={index}
      className={styles.photo_point}
      aria-label={`${index + 1} 枚目の写真へ移動`}
      style={photoBlurStyle(photo)}
      render={<HoverCardTrigger controller={preview} payload={photo} href={href} />}
    />
  )
}
