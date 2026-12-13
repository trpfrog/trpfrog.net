import { createParts } from '@ui-sdk/react/primitive'

import { minimap } from './minimap'

export const {
  Root: MinimapRoot,
  Direction: MinimapDirection,
  Map: MinimapMap,
  PhotoPoints: MinimapPhotoPoints,
  Photo: MinimapPhoto,
  NearestPhoto: MinimapNearestPhoto,
} = createParts(minimap, {
  root: 'div',
  direction: 'span',
  map: 'div',
  'photo-points': 'div',
  photo: 'a',
  'nearest-photo': 'a',
})

export type { MinimapOptions } from './minimap'
