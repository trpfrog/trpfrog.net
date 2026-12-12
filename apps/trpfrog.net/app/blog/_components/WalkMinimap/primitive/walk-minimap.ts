import { css, definePrimitive, live } from '@ui-sdk/core'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { type Article, createArticlePhotos } from '../article/articlePhotos'
import { createMapView, EMPTY_MAP_VIEW, type MapViewState } from '../map/mapView'
import { createLocationEaser } from '../motion/locationEaser'
import {
  cumulativeDistances,
  type CurrentLocation,
  distanceAt,
  isSameRoute,
  positionAt,
} from '../route/route'

export interface WalkMinimapOptions extends Article {
  /** 別のページにある写真が選ばれた */
  onOtherPagePhotoSelect?: (photo: PostImageLocation) => void
  onMapMoveStart?: () => void
}

interface WalkMinimapState extends MapViewState {
  current: CurrentLocation | undefined
  walkedMeters: number
  nearestPhoto: PostImageLocation | undefined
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
    onOtherPagePhotoSelect: 'callback',
    onMapMoveStart: 'callback',
  },
  live: ['current', 'walkedMeters', 'nearestPhoto'],
  state: (_options: WalkMinimapOptions): WalkMinimapState => ({
    current: undefined,
    walkedMeters: 0,
    nearestPhoto: undefined,
    ...EMPTY_MAP_VIEW,
  }),
  api: context => {
    const { store, options } = context
    let { locations, page } = options()
    let distances = cumulativeDistances(locations)

    const mapView = createMapView({
      getLocations: () => locations,
      getCurrent: () => store.get().current,
      onMoveStart: () => options().onMapMoveStart?.(),
      onChange: change => store.set(change),
    })
    const easer = createLocationEaser(
      () => locations,
      progress => {
        const position = progress && positionAt(locations, progress.progress)
        const current = position && { ...position, ...progress }
        store.set({
          current,
          walkedMeters: current ? distanceAt(distances, current.progress) : 0,
          nearestPhoto: current && locations[Math.round(current.progress)],
        })
        mapView.showCurrent(current)
      },
    )
    const articlePhotos = createArticlePhotos(() => ({ locations, page }), easer.moveTo)

    context.onOptions(next => {
      if (next.locations === locations && next.page === page) return
      const isRouteChanged = !isSameRoute(next.locations, locations)
      ;({ locations, page } = next)
      distances = cumulativeDistances(locations)
      // 前のページの現在地から動かさない
      easer.clear()
      if (isRouteChanged) mapView.redraw()
      articlePhotos.remeasure()
    })

    return {
      track: () => {
        const stopTracking = articlePhotos.track()
        return () => {
          stopTracking()
          easer.stop()
        }
      },
      mountMap: mapView.mount,
      selectPhoto: (index: number) => {
        const location = locations[index]
        if (!location) return
        if (page === 'all' || page === location.page) articlePhotos.scrollTo(index)
        else options().onOtherPagePhotoSelect?.(location)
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
