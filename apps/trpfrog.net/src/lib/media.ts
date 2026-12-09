import type { ImageLoader } from 'next/image'

import { mediaImageUrl } from '@trpfrog.net/constants'

export const mediaLoader: ImageLoader = ({ src, width, quality }) =>
  mediaImageUrl(src, { width, quality })
