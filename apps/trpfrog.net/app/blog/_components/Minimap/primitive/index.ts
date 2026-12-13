import { createParts } from '@ui-sdk/react/primitive'

import { minimap } from './minimap'

export { MinimapRoot, useNearestPhoto, usePhotoPoints } from './MinimapRoot'

export const {
  Direction: MinimapDirection,
  Map: MinimapMap,
  Photo: MinimapPhoto,
} = createParts(minimap, { direction: 'span', map: 'div', photo: 'a' })

export type { MinimapOptions } from './minimap'
