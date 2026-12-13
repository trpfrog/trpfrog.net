import { createParts } from '@ui-sdk/react/primitive'

import { createRootWithState } from '@/lib/createRootWithState'

import { minimap } from './minimap'

const { Root, useRootState } = createRootWithState(minimap)

/** ミニマップの部品と hook はこの中で使う */
export const MinimapRoot = Root

export const {
  Direction: MinimapDirection,
  Map: MinimapMap,
  Photo: MinimapPhoto,
} = createParts(minimap, { direction: 'span', map: 'div', photo: 'a' })

/** 現在地に一番近い写真 現在地が決まるまでは undefined */
export const useNearestPhoto = () => useRootState(state => state.nearestPhoto)

/** 地図の上に描く写真の点 */
export const usePhotoPoints = () => useRootState(state => state.photoPoints)

export type { MinimapOptions } from './minimap'
