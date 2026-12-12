import { type ChangeDetails, css, definePrimitive, dispatch, live, selects } from '@ui-sdk/core'

import type { PostImageLocation, PostPhotoId } from '@trpfrog.net/posts'

import { type Article, createArticlePhotos } from './article/articlePhotos'
import { createIndexedRovingFocus } from './behaviors/indexedRovingFocus'
import type { PhotoMarker } from './map/leafletRouteMap'
import { createMapController } from './map/mapController'
import { createLocationEaser } from './motion/locationEaser'
import { createRoute, type CurrentLocation, type DisplayedPosition } from './route/route'

type PhotoSelectReason = 'photo-press' | 'imperative'

type PhotoSelectDetails = ChangeDetails<PhotoSelectReason> & { isOnCurrentPage: boolean }

export interface WalkMinimapOptions {
  /** 撮影地点のある写真 歩いた順 */
  locations: readonly PostImageLocation[]
  /** いま読んでいるページ */
  page: Article['page']
  /** リンクで指定された写真 本文に現れたら画面の中央に出す */
  linkedPhotoId?: PostPhotoId
  onLinkedPhotoReach?: () => void
  /** 写真が選ばれた いまのページにある写真へは details.cancel() を呼ばない限りスクロールする */
  onPhotoSelect?: (photo: PostImageLocation, details: PhotoSelectDetails) => void
  onMapMoveStart?: () => void
}

/** 地図の上に描く写真の点 */
interface PhotoPoint extends PhotoMarker {
  photo: PostImageLocation
}

interface WalkMinimapState {
  photoPoints: readonly PhotoPoint[]
  visiblePhotoIndexes: readonly number[]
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
    photoPoints: [],
    visiblePhotoIndexes: [],
  }),
  api: context => {
    const { store, options } = context
    let { linkedPhotoId } = options()
    let article: Article = {
      route: createRoute(options().locations),
      page: options().page,
    }

    // 本文のスクロール → articlePhotos → locationEaser → mapController の順に現在地が伝わる
    const mapController = createMapController({
      getRoute: () => article.route,
      getCurrentLocation: () => store.get().currentLocation,
      onMoveStart: () => options().onMapMoveStart?.(),
      onPhotoMarkersChange: updatePhotoPoints,
      onVisiblePhotosChange: visiblePhotoIndexes => store.set({ visiblePhotoIndexes }),
    })
    const locationEaser = createLocationEaser(context, {
      getRoute: () => article.route,
      onChange: updateDisplayedPosition,
    })
    const articlePhotos = createArticlePhotos({
      getArticle: () => article,
      onReadingPositionChange: locationEaser.moveTo,
      onLinkedPhotoReach: () => options().onLinkedPhotoReach?.(),
    })
    articlePhotos.awaitLinkedPhoto(linkedPhotoId)

    function updateDisplayedPosition(position: DisplayedPosition | undefined) {
      const resolved = position && article.route.resolve(position)
      store.set({ currentLocation: resolved?.location, nearestPhoto: resolved?.nearestPhoto })
      mapController.showCurrentLocation(resolved?.location)
    }

    function updatePhotoPoints(markers: readonly PhotoMarker[]) {
      const { photos } = article.route
      store.set({
        photoPoints: markers.flatMap(({ index, container }) => {
          const photo = photos[index]
          return photo ? [{ index, photo, container }] : []
        }),
      })
    }

    // 地図の写真の点は Tab 1 回で入り 矢印キーで歩いた順に移る
    const photoFocus = createIndexedRovingFocus(context, {
      slot: 'photo',
      key: 'focusedPhoto',
      count: () => article.route.photos.length,
      // 前にフォーカスした写真は覚えず 毎回 preferred から入る
      remember: false,
      // Tab で最初に入るのは現在地の写真
      preferred: ({ props }) => article.route.photos[props.value] === store.get().nearestPhoto,
      // 地図の外の点にフォーカスすると見えないうえにページがスクロールする
      focusable: ({ props }) => store.get().visiblePhotoIndexes.includes(props.value),
      // 見えていない点へは地図を動かしてからフォーカスが移る
      reveal: index => {
        const photo = article.route.photos[index]
        if (photo) mapController.revealPhoto(photo)
      },
    })

    context.onOptions(next => {
      const { route } = article
      const isLinkChanged = next.linkedPhotoId !== linkedPhotoId
      const isPageChanged = next.page !== article.page
      const isLocationsChanged = next.locations !== route.photos
      const isRouteChanged = !route.isSameAs(next.locations)

      linkedPhotoId = next.linkedPhotoId
      if (isPageChanged) articlePhotos.resetNavigation()
      if (isPageChanged || isLinkChanged) articlePhotos.awaitLinkedPhoto(linkedPhotoId)

      // リンクの指定が消えただけなら現在地は変わらない
      const isLinkAdded = isLinkChanged && linkedPhotoId !== undefined
      const shouldRemeasure = isPageChanged || isLocationsChanged || isLinkAdded
      if (!shouldRemeasure) return

      article = {
        route: isLocationsChanged ? createRoute(next.locations) : route,
        page: next.page,
      }
      // 前に見ていた場所から動かして見せない
      locationEaser.clear()
      if (isRouteChanged) mapController.recreateMap()
      else if (isLocationsChanged) updatePhotoPoints(store.get().photoPoints)
      articlePhotos.remeasure()
    })

    return {
      bindArticle: articlePhotos.bind,
      bindMap: mapController.bind,
      photoFocus,
      selectPhoto: (
        index: number,
        details: { reason: PhotoSelectReason; event?: Event } = { reason: 'imperative' },
      ) => {
        const photo = article.route.photos[index]
        if (!photo) return
        // 全ページ表示ではどの写真もいまのページにある
        const isOnCurrentPage = article.page === 'all' || article.page === photo.page
        const isCanceled = dispatch(context, 'onPhotoSelect', photo, {
          ...details,
          isOnCurrentPage,
        })
        if (isOnCurrentPage && !isCanceled) articlePhotos.requestScrollTo(photo.id)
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
    'photo-points': slot<{}, Pick<WalkMinimapState, 'photoPoints'>>({
      state: ({ photoPoints }) => ({ photoPoints }),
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
