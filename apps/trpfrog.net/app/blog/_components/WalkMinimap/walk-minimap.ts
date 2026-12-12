import { css, definePrimitive, live } from '@ui-sdk/core'

import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

import {
  cumulativeDistances,
  type CurrentLocation,
  distanceAt,
  type ImageAnchor,
  locate,
  matchAnchors,
} from './locate'
import { createLocationEaser } from './locationEaser'
import { scrollToPhoto, trackPhotos } from './photoTracker'

export interface WalkMinimapOptions {
  locations: readonly PostImageLocation[]
  /** いま読んでいるページ */
  page: BlogPageNumber
  /** 別のページにある写真が選ばれた */
  onPageSelect?: (page: number) => void
  onMapMoveStart?: () => void
}

interface WalkMinimapState {
  current: CurrentLocation | undefined
  walkedMeters: number
  nearestPhoto: PostImageLocation | undefined
  /** 地図の上で写真の点を描く場所 locations と同じ順 */
  photoPoints: readonly HTMLElement[]
  visiblePhotos: readonly number[]
}

/** 新しいタブで開くなどの修飾キー付きのクリックはリンクのまま通す */
const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

const formatKilometers = (meters: number) => `${(meters / 1000).toFixed(1)}km`

export const walkMinimap = definePrimitive({
  name: 'walk-minimap',
  options: {
    locations: 'value',
    page: 'value',
    onPageSelect: 'callback',
    onMapMoveStart: 'callback',
  },
  live: ['current', 'walkedMeters', 'nearestPhoto'],
  state: (_options: WalkMinimapOptions): WalkMinimapState => ({
    current: undefined,
    walkedMeters: 0,
    nearestPhoto: undefined,
    photoPoints: [],
    visiblePhotos: [],
  }),
  api: context => {
    const { store, options } = context
    let { locations, page } = options()
    let distances = cumulativeDistances(locations)
    let anchors: ImageAnchor[] = []
    let tracking: ReturnType<typeof trackPhotos> | undefined

    const easer = createLocationEaser(
      () => locations,
      current =>
        store.set({
          current,
          walkedMeters: current ? distanceAt(distances, current.progress) : 0,
          nearestPhoto: current && locations[Math.round(current.progress)],
        }),
    )

    context.onOptions(next => {
      if (next.locations === locations && next.page === page) return
      ;({ locations, page } = next)
      distances = cumulativeDistances(locations)
      // 前のページの現在地から動かさない
      easer.clear()
      tracking?.remeasure()
    })

    return {
      track: () => {
        tracking = trackPhotos({
          onMeasure: photos => {
            anchors = matchAnchors(locations, page, photos)
          },
          onScroll: viewport => easer.moveTo(locate(locations, anchors, viewport)),
        })
        return () => {
          tracking?.stop()
          tracking = undefined
          easer.stop()
        }
      },
      mountMap: (container: HTMLElement) => {
        let unmount: (() => void) | undefined
        let isCanceled = false
        void import('./routeMap').then(({ createRouteMap }) => {
          const center = store.get().current ?? locations[0]
          if (isCanceled || !center) return
          const map = createRouteMap(container, {
            locations,
            center,
            onMoveStart: () => options().onMapMoveStart?.(),
            onVisiblePhotosChange: visiblePhotos => store.set({ visiblePhotos }),
          })
          const showCurrent = () => map.showCurrent(store.get().current)
          store.set({ photoPoints: map.photoPoints })
          showCurrent()
          const unsubscribe = store.subscribe(showCurrent)
          unmount = () => {
            unsubscribe()
            map.remove()
            store.set({ photoPoints: [], visiblePhotos: [] })
          }
        })
        return () => {
          isCanceled = true
          unmount?.()
        }
      },
      selectPhoto: (index: number) => {
        const location = locations[index]
        if (!location) return
        if (page === 'all' || page === location.page) scrollToPhoto(location.key)
        else options().onPageSelect?.(location.page)
      },
    }
  },
  slots: slot => ({
    root: slot({ bind: (_el, part) => part.api.track() }),
    direction: slot({
      live: live(state => ({
        style: css({ '--direction': `${state.current?.direction ?? 45}deg` }),
      })),
    }),
    distance: slot<{}, { walked: string }>({
      state: state => ({ walked: formatKilometers(state.walkedMeters) }),
    }),
    map: slot({ bind: (el, part) => part.api.mountMap(el) }),
    'photo-points': slot<{}, { photoPoints: readonly HTMLElement[] }>({
      state: state => ({ photoPoints: state.photoPoints }),
    }),
    photo: slot<{ value: number }>({
      props: { value: 'number' },
      // 地図の外の点にフォーカスすると見えないうえにページがスクロールするので見えている点だけ Tab で回れるようにする
      attrs: (state, { props }) => ({
        tabindex: state.visiblePhotos.includes(props.value) ? undefined : '-1',
      }),
      on: {
        click: (event, { props, api }) => {
          if (!isPlainClick(event as MouseEvent)) return
          event.preventDefault()
          api.selectPhoto(props.value)
        },
      },
    }),
    'nearest-photo': slot<{}, { location: PostImageLocation | undefined }>({
      present: state => state.nearestPhoto !== undefined,
      state: state => ({ location: state.nearestPhoto }),
    }),
  }),
  agent: { actions: ['selectPhoto'] },
})
