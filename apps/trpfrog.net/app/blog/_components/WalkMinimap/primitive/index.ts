import { createParts } from '@ui-sdk/react/primitive'

import { walkMinimap } from './walk-minimap'

export const {
  Root: WalkMinimapRoot,
  Direction: WalkMinimapDirection,
  Distance: WalkMinimapDistance,
  Map: WalkMinimapMap,
  PhotoPoints: WalkMinimapPhotoPoints,
  Photo: WalkMinimapPhoto,
  NearestPhoto: WalkMinimapNearestPhoto,
} = createParts(walkMinimap, {
  root: 'div',
  direction: 'span',
  distance: 'span',
  map: 'div',
  'photo-points': 'div',
  photo: 'a',
  'nearest-photo': 'a',
})

export type { WalkMinimapOptions } from './walk-minimap'
