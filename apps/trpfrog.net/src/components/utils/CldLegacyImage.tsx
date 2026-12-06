'use client'
import Image, { type ImageProps } from 'next/legacy/image'

import type { Except } from 'type-fest'

import { cloudinaryLoader } from '@/lib/cloudinaryUtils'

/** Cloudinary 上の画像を next/legacy/image で表示する。src は Cloudinary のパス */
export function CldLegacyImage(props: Except<ImageProps, 'loader'>) {
  return <Image {...props} loader={cloudinaryLoader} />
}
