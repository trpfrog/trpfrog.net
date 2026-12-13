import type { ComponentProps } from 'react'

import { PrimitiveRoot, usePrimitiveState } from '@/lib/primitiveState'

import { minimap } from './minimap'

type Props = Omit<ComponentProps<typeof PrimitiveRoot<typeof minimap>>, 'primitive'>

/** ミニマップの部品と hook はこの中で使う */
export function MinimapRoot(props: Props) {
  return <PrimitiveRoot primitive={minimap} {...props} />
}

/** 現在地に一番近い写真 現在地が決まるまでは undefined */
export function useNearestPhoto() {
  return usePrimitiveState(minimap, state => state.nearestPhoto)
}

/** 地図の上に描く写真の点 */
export function usePhotoPoints() {
  return usePrimitiveState(minimap, state => state.photoPoints)
}
