import { useMemo } from 'react'
import { createPortal } from 'react-dom'

import {
  HoverCard,
  HoverCardArrow,
  HoverCardContent,
  type HoverCardController,
  HoverCardTrigger,
} from '@ui-sdk/react/hover-card'

import { articleImageUrl } from '@trpfrog.net/constants'
import type { PostImageLocation } from '@trpfrog.net/posts'

import { thumbHashToBlurDataURL } from '@/lib/thumbhash'

import { WalkMinimapPhoto } from '../primitive/parts'

import styles from './PhotoPoints.module.css'

type Props = {
  locations: readonly PostImageLocation[]
  /** 点を描く場所 locations と同じ順 */
  containers: readonly HTMLElement[]
  preview: HoverCardController<number>
  photoHref: (photo: PostImageLocation) => string
}

export function PhotoPoints({ locations, containers, preview, photoHref }: Props) {
  const photos = useMemo(
    () =>
      locations.map(location => {
        const blur = thumbHashToBlurDataURL(location.thumbHash)
        return { location, backgroundImage: blur ? `url(${blur})` : undefined }
      }),
    [locations],
  )

  return (
    <>
      {containers.map((container, index) => {
        const photo = photos[index]
        if (!photo) return null
        return createPortal(
          <WalkMinimapPhoto
            value={index}
            className={styles.photo_point}
            aria-label={`${index + 1} 枚目の写真へ移動`}
            style={{ backgroundImage: photo.backgroundImage }}
            render={
              <HoverCardTrigger
                controller={preview}
                payload={index}
                href={photoHref(photo.location)}
              />
            }
          />,
          container,
          index,
        )
      })}
      <HoverCard controller={preview} delay={100} closeDelay={100}>
        <HoverCardContent<number> side="top" sideOffset={10} className={styles.preview}>
          {({ payload }) => {
            const photo = payload === undefined ? undefined : photos[payload]
            if (!photo) return null
            return (
              <>
                <img
                  src={articleImageUrl(photo.location)}
                  alt=""
                  style={{ backgroundImage: photo.backgroundImage }}
                />
                <HoverCardArrow className={styles.preview_arrow} />
              </>
            )
          }}
        </HoverCardContent>
      </HoverCard>
    </>
  )
}
