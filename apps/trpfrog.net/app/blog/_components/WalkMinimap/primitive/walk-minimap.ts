import { type ChangeDetails, css, definePrimitive, dispatch, live, selects } from '@ui-sdk/core'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { type Article, createArticlePhotos } from './article'
import { createSequenceFocus } from './behaviors/sequenceFocus'
import { createMapView, EMPTY_MAP_VIEW, type MapViewState } from './map'
import { createLocationEaser } from './motion'
import { type CurrentLocation, isSameRoute, latLngAt } from './route'

type PhotoSelectReason = 'photo-press' | 'imperative'

export type PhotoSelectDetails = ChangeDetails<PhotoSelectReason> & { isOnCurrentPage: boolean }

export interface WalkMinimapOptions extends Article {
  /** 写真が選ばれた いまのページにある写真へは details.cancel() を呼ばない限りスクロールする */
  onPhotoSelect?: (photo: PostImageLocation, details: PhotoSelectDetails) => void
  onMapMoveStart?: () => void
}

interface WalkMinimapState extends MapViewState {
  current: CurrentLocation | undefined
  nearestPhoto: PostImageLocation | undefined
  /** Tab で地図に入ったときにフォーカスする写真の点 */
  focusedPhoto: string | null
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
    focusedPhoto: null,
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

    // Tab では現在地の写真に入り 矢印キーで歩いた順に移る
    const photoFocus = createSequenceFocus(context, {
      slot: 'photo',
      key: 'focusedPhoto',
      count: () => locations.length,
      remember: false,
      preferred: ({ props }) => locations[props.value] === store.get().nearestPhoto,
      // 地図の外の点にフォーカスすると見えないうえにページがスクロールする
      focusable: ({ props }) => store.get().visiblePhotos.includes(props.value),
      // 見えていない点へは地図を動かしてからフォーカスが移る
      reveal: index => {
        const photo = locations[index]
        if (photo) mapView.panTo(photo)
      },
    })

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
      photoFocus,
      selectPhoto: (
        index: number,
        details: { reason: PhotoSelectReason; event?: Event } = { reason: 'imperative' },
      ) => {
        const photo = locations[index]
        if (!photo) return
        // 全ページ表示ではどの写真もいまのページにある
        const isOnCurrentPage = page === 'all' || page === photo.page
        const isCanceled = dispatch(context, 'onPhotoSelect', photo, {
          ...details,
          isOnCurrentPage,
        })
        if (isOnCurrentPage && !isCanceled) articlePhotos.scrollTo(index)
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
    map: slot({ role: 'group', bind: (el, part) => part.api.mountMap(el) }),
    'photo-points': slot<{}, { photoPoints: readonly HTMLElement[] }>({
      state: state => ({ photoPoints: state.photoPoints }),
    }),
    photo: slot<{ value: number }>({
      props: { value: 'number' },
      // フォーカスが移っても描き直すのは前後の 2 点だけにする
      selects: selects({ focusedPhoto: ({ key }) => [key, null] }),
      attrs: (state, part) => ({ tabindex: part.api.photoFocus.tabIndex(state, part) }),
      bind: (el, part) => part.api.photoFocus.bind(el, part),
      on: {
        click: (event, { props, api }) => {
          if (!isPlainClick(event as MouseEvent)) return
          event.preventDefault()
          api.selectPhoto(props.value, { reason: 'photo-press', event })
        },
        keydown: (event, { props, api }) =>
          api.photoFocus.keydown(event as KeyboardEvent, props.value),
      },
    }),
    'nearest-photo': slot<{}, { location: PostImageLocation | undefined }>({
      present: state => state.nearestPhoto !== undefined,
      state: state => ({ location: state.nearestPhoto }),
    }),
  }),
  agent: { actions: ['selectPhoto'] },
})
