import { css, definePrimitive, live } from '@ui-sdk/core'

import type { BlogPageNumber, PostImageLocation } from '@trpfrog.net/posts'

import { locate } from '../article/locate'
import { type ImageAnchor, matchAnchors } from '../article/photoAnchors'
import { clearFragment, photoFragment } from '../article/photoFragment'
import { scrollToCenter, trackPhotos } from '../article/photoTracker'
import type { RouteMap } from '../map/routeMap'
import { createLocationEaser } from '../motion/locationEaser'
import {
  cumulativeDistances,
  type CurrentLocation,
  distanceAt,
  isSameRoute,
  positionAt,
} from '../route/route'

export interface WalkMinimapOptions {
  locations: readonly PostImageLocation[]
  /** いま読んでいるページ */
  page: BlogPageNumber
  /** 別のページにある写真が選ばれた */
  onOtherPagePhotoSelect?: (photo: PostImageLocation) => void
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
    onOtherPagePhotoSelect: 'callback',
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
    let linkedPhoto: { index: number; scrollY: number } | undefined
    let map: RouteMap | undefined
    let drawMap: (() => void) | undefined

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
        map?.showCurrent(current)
      },
    )

    const removeMap = () => {
      map?.remove()
      map = undefined
      store.set({ photoPoints: [], visiblePhotos: [] })
    }

    /** リンクで指定された写真へ移り 読者がスクロールするまで位置を保つ */
    const followPhotoLink = () => {
      if (window.scrollY !== linkedPhoto?.scrollY) linkedPhoto = undefined
      const { hash } = window.location
      const linkedIndex = locations.findIndex(photo => photoFragment(photo) === hash)
      const index = linkedIndex < 0 ? linkedPhoto?.index : linkedIndex
      const target = anchors.find(anchor => anchor.index === index)
      if (!target) return
      if (linkedIndex >= 0) clearFragment()
      scrollToCenter(target, 'instant')
      linkedPhoto = { index: target.index, scrollY: window.scrollY }
    }

    context.onOptions(next => {
      if (next.locations === locations && next.page === page) return
      const isRouteChanged = !isSameRoute(next.locations, locations)
      ;({ locations, page } = next)
      distances = cumulativeDistances(locations)
      // 前のページの現在地から動かさない
      easer.clear()
      if (isRouteChanged) drawMap?.()
      tracking?.remeasure()
    })

    return {
      track: () => {
        tracking = trackPhotos({
          onMeasure: photos => {
            anchors = matchAnchors(locations, page, photos)
            followPhotoLink()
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
        let isCanceled = false
        void import('../map/routeMap').then(({ createRouteMap }) => {
          if (isCanceled) return
          drawMap = () => {
            removeMap()
            const { current } = store.get()
            const center = current ?? locations[0]
            if (!center) return
            map = createRouteMap(container, {
              locations,
              center,
              onMoveStart: () => options().onMapMoveStart?.(),
              onVisiblePhotosChange: visiblePhotos => store.set({ visiblePhotos }),
            })
            store.set({ photoPoints: map.photoPoints })
            map.showCurrent(current)
          }
          drawMap()
        })
        return () => {
          isCanceled = true
          drawMap = undefined
          removeMap()
        }
      },
      selectPhoto: (index: number) => {
        const location = locations[index]
        if (!location) return
        if (page !== 'all' && page !== location.page) {
          options().onOtherPagePhotoSelect?.(location)
          return
        }
        const anchor = anchors.find(a => a.index === index)
        if (anchor) scrollToCenter(anchor, 'smooth')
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
