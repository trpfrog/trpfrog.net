import { css, definePrimitive, live } from '@ui-sdk/core'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { type Article, createArticlePhotos } from './article'
import { createMapView, EMPTY_MAP_VIEW, type MapViewState } from './map'
import { createLocationEaser } from './motion'
import { type CurrentLocation, isSameRoute, latLngAt } from './route'

export interface WalkMinimapOptions extends Article {
  /** 写真が選ばれた いまのページにある写真へは何もしなくてもスクロールする */
  onPhotoSelect?: (photo: PostImageLocation, details: { isOnCurrentPage: boolean }) => void
  onMapMoveStart?: () => void
}

interface WalkMinimapState extends MapViewState {
  current: CurrentLocation | undefined
  nearestPhoto: PostImageLocation | undefined
}

/** 新しいタブで開くなどの修飾キー付きのクリックはリンクのまま通す */
const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

/** 本文のスクロールに合わせて地図の現在地を動かす 見た目は React 側で付ける */
export const walkMinimap = definePrimitive({
  name: 'walk-minimap',
  options: {
    locations: 'value',
    page: 'value',
    onPhotoSelect: 'callback',
    onMapMoveStart: 'callback',
  },
  live: ['current', 'nearestPhoto'],
  state: (_options: WalkMinimapOptions): WalkMinimapState => ({
    current: undefined,
    nearestPhoto: undefined,
    ...EMPTY_MAP_VIEW,
  }),
  api: context => {
    const { store, options } = context
    let { locations, page } = options()

    // 本文のスクロール → articlePhotos → easer → mapView の順に現在地が伝わる
    const mapView = createMapView({
      getLocations: () => locations,
      getCurrent: () => store.get().current,
      onMoveStart: () => options().onMapMoveStart?.(),
      onChange: change => store.set(change),
    })
    const easer = createLocationEaser(
      () => locations,
      progress => {
        const latLng = progress && latLngAt(locations, progress.position)
        const current = latLng && { ...latLng, ...progress }
        store.set({
          current,
          // 整数の position が写真そのものなので四捨五入で近い方になる
          nearestPhoto: current && locations[Math.round(current.position)],
        })
        mapView.showCurrent(current)
      },
    )
    const articlePhotos = createArticlePhotos(() => ({ locations, page }), easer.moveTo)

    context.onOptions(next => {
      if (next.locations === locations && next.page === page) return
      const isRouteChanged = !isSameRoute(next.locations, locations)
      ;({ locations, page } = next)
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
        const photo = locations[index]
        if (!photo) return
        // 全ページ表示ではどの写真もいまのページにある
        const isOnCurrentPage = page === 'all' || page === photo.page
        if (isOnCurrentPage) articlePhotos.scrollTo(index)
        options().onPhotoSelect?.(photo, { isOnCurrentPage })
      },
    }
  },
  slots: slot => ({
    root: slot({ bind: (_el, part) => part.api.track() }),
    direction: slot({
      live: live(({ current }) => ({
        // 向きが分からないときは --direction を渡さない
        style: css({
          '--direction': current?.direction === undefined ? undefined : `${current.direction}deg`,
        }),
      })),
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
