import * as React from 'react'

import { RichButton } from '@/components/atoms/RichButton'
import { MediaLegacyImage as Image } from '@/components/utils/MediaLegacyImage'

type ImageNavigationProps = {
  icons: {
    key: React.Key
    src: string
    alt: string
  }[]
  nextHref: string
  prevHref: string
}

export function ImageNavigation(props: ImageNavigationProps) {
  return (
    <div className="tw:flex tw:items-center tw:justify-center tw:gap-2">
      <RichButton href={props.prevHref}>&larr;</RichButton>
      {props.icons.map(nav => {
        return (
          <Image
            key={nav.key}
            src={nav.src}
            width={100}
            height={100}
            objectFit="contain"
            quality={50}
            alt={nav.alt}
          />
        )
      })}
      <RichButton href={props.nextHref}>&rarr;</RichButton>
    </div>
  )
}
