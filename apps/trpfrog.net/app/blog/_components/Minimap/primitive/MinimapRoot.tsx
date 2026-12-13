import { createContext, useContext, useSyncExternalStore } from 'react'

import { type PartProps, usePart, usePrimitive } from '@ui-sdk/react/primitive'

import { minimap, type MinimapOptions, type MinimapState } from './minimap'

type MinimapInstance = ReturnType<typeof minimap>

const MinimapContext = createContext<MinimapInstance | undefined>(undefined)

/** ミニマップの部品と hook はこの中で使う */
export function MinimapRoot({
  locations,
  page,
  linkedPhotoId,
  onLinkedPhotoReach,
  onPhotoSelect,
  onMapMoveStart,
  ...props
}: MinimapOptions & PartProps<'div'>) {
  const handle = usePrimitive(minimap, {
    locations,
    page,
    linkedPhotoId,
    onLinkedPhotoReach,
    onPhotoSelect,
    onMapMoveStart,
  })
  return (
    <MinimapContext value={handle.instance}>{usePart(handle, 'root', {}, props)}</MinimapContext>
  )
}

/** 選んだ値が変わったときだけ描き直す */
function useMinimapState<Value>(select: (state: MinimapState) => Value): Value {
  const instance = useContext(MinimapContext)
  if (!instance) throw new Error('ミニマップの hook は MinimapRoot の中で使ってください')
  const getValue = () => select(instance.get())
  return useSyncExternalStore(instance.subscribe, getValue, getValue)
}

/** 現在地に一番近い写真 現在地が決まるまでは undefined */
export const useNearestPhoto = () => useMinimapState(state => state.nearestPhoto)

/** 地図の上に描く写真の点 */
export const usePhotoPoints = () => useMinimapState(state => state.photoPoints)
