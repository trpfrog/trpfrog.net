'use client'
import Image, { type ImageProps } from 'next/legacy/image'

import type { Except } from 'type-fest'

import { mediaLoader } from '@/lib/media'

/** media.trpfrog.net 上の画像を next/legacy/image で表示する src は R2 のキー */
export function MediaLegacyImage(props: Except<ImageProps, 'loader'>) {
  return <Image {...props} loader={mediaLoader} />
}
