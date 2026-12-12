import { type ChangeDetails, css, definePrimitive, dispatch, live, selects } from '@ui-sdk/core'

import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { type Article, createArticlePhotos } from './article/articlePhotos'
import { createSequenceFocus } from './behaviors/sequenceFocus'
import { createMapView, EMPTY_MAP_VIEW, type MapViewState } from './map/mapView'
import { createLocationEaser } from './motion/locationEaser'
import { type CurrentLocation, isSameRoute, latLngAt } from './route'

type PhotoSelectReason = 'photo-press' | 'imperative'

type PhotoSelectDetails = ChangeDetails<PhotoSelectReason> & { isOnCurrentPage: boolean }

export interface WalkMinimapOptions extends Article {
  /** リンクで指定された写真 本文に現れたら画面の中央に出す */
  linkedPhotoId?: PostPhotoId
  onLinkedPhotoReach?: () => void
  /** 写真が選ばれた いまのページにある写真へは details.cancel() を呼ばない限りスクロールする */
  onPhotoSelect?: (photo: PostImageLocation, details: PhotoSelectDetails) => void
  onMapMoveStart?: () => void
}

interface WalkMinimapState extends MapViewState {
  currentLocation: CurrentLocation | undefined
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
    linkedPhotoId: 'value',
    onLinkedPhotoReach: 'callback',
    onPhotoSelect: 'callback',
    onMapMoveStart: 'callback',
  },
  live: ['currentLocation', 'nearestPhoto'],
  state: (_options: WalkMinimapOptions): WalkMinimapState => ({
    currentLocation: undefined,
    nearestPhoto: undefined,
    focusedPhoto: null,
    ...EMPTY_MAP_VIEW,
  }),
  api: context => {
    const { store, options } = context
    let { locations, page, linkedPhotoId } = options()

    // 本文のスクロール → articlePhotos → locationEaser → mapView の順に現在地が伝わる
    const mapView = createMapView({
      getLocations: () => locations,
      getCurrentLocation: () => store.get().currentLocation,
      onMoveStart: () => options().onMapMoveStart?.(),
      onChange: change => store.set(change),
    })
    const locationEaser = createLocationEaser(context, {
      getRoute: () => locations,
      onChange: progress => {
        const latLng = progress && latLngAt(locations, progress.fractionalPhotoIndex)
        const currentLocation = latLng && { ...latLng, ...progress }
        store.set({
          currentLocation,
          nearestPhoto:
            currentLocation && locations[Math.round(currentLocation.fractionalPhotoIndex)],
        })
        mapView.showCurrentLocation(currentLocation)
      },
    })
    const articlePhotos = createArticlePhotos({
      getArticle: () => ({ locations, page }),
      onReadingProgress: locationEaser.moveTo,
      onLinkedPhotoReach: () => options().onLinkedPhotoReach?.(),
    })
    articlePhotos.setLinkedPhoto(linkedPhotoId)

    // 地図の写真の点は Tab 1 回で入り 矢印キーで歩いた順に移る
    const photoFocus = createSequenceFocus(context, {
      slot: 'photo',
      key: 'focusedPhoto',
      count: () => locations.length,
      // 前にフォーカスした写真は覚えず 毎回 preferred から入る
      remember: false,
      // Tab で最初に入るのは現在地の写真
      preferred: ({ props }) => locations[props.value] === store.get().nearestPhoto,
      // 地図の外の点にフォーカスすると見えないうえにページがスクロールする
      focusable: ({ props }) => store.get().visiblePhotoIndexes.includes(props.value),
      // 見えていない点へは地図を動かしてからフォーカスが移る
      reveal: index => {
        const photo = locations[index]
        if (photo) mapView.panTo(photo)
      },
    })

    context.onOptions(next => {
      const isLinkChanged = next.linkedPhotoId !== linkedPhotoId
      if (isLinkChanged) {
        linkedPhotoId = next.linkedPhotoId
        articlePhotos.setLinkedPhoto(linkedPhotoId)
      }
      const isArticleChanged = next.locations !== locations || next.page !== page
      // リンクの指定が消えただけなら現在地は変わらない
      if (!isArticleChanged && !(isLinkChanged && linkedPhotoId)) return
      const isRouteChanged = !isSameRoute(next.locations, locations)
      ;({ locations, page } = next)
      // 前に見ていた場所から動かして見せない
      locationEaser.clear()
      if (isRouteChanged) mapView.redraw()
      articlePhotos.remeasure()
    })

    return {
      bindArticle: articlePhotos.bind,
      bindMap: mapView.bind,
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
    root: slot({ bind: (_el, part) => part.api.bindArticle() }),
    direction: slot({
      live: live(({ currentLocation }) => ({
        // 向きが分からないときは --direction を渡さない
        style: css({
          '--direction':
            currentLocation?.direction === undefined
              ? undefined
              : `${currentLocation.direction}deg`,
        }),
      })),
    }),
    map: slot({ role: 'group', bind: (el, part) => part.api.bindMap(el) }),
    'photo-points': slot<{}, { photoPointContainers: readonly HTMLElement[] }>({
      state: state => ({ photoPointContainers: state.photoPointContainers }),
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
