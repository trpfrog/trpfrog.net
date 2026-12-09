'use client'
import type { ComponentProps } from 'react'

import Image from 'next/image'

import type { Except } from 'type-fest'

import { mediaLoader } from '@/lib/media'

/** media.trpfrog.net 上の画像を表示する src は R2 のキー */
export function MediaImage(props: Except<ComponentProps<typeof Image>, 'loader'>) {
  return <Image {...props} loader={mediaLoader} />
}
