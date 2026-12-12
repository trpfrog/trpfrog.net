import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import {
  BLOG_PAGE_NUMBER__1,
  BLOG_PAGE_NUMBER__ALL,
  type BlogPageNumber,
  BlogPageNumberSchema,
} from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import {
  WalkMinimapDirection,
  WalkMinimapMap,
  WalkMinimapNearestPhoto,
  type WalkMinimapOptions,
  WalkMinimapPhoto,
  WalkMinimapRoot,
} from '.'
import { photoLocation } from './photoLocation.fixture'

const routeMap = vi.hoisted(() => ({
  create: vi.fn<(options: { locations: readonly unknown[] }) => void>(),
  showCurrentLocation: vi.fn<() => void>(),
  panTo: vi.fn<(location: unknown) => void>(),
  remove: vi.fn<() => void>(),
  moveMap: (_visiblePhotoIndexes: number[]) => {},
}))
vi.mock('./map/routeMap', () => ({
  createRouteMap: (
    _container: HTMLElement,
    options: {
      locations: readonly unknown[]
      onVisiblePhotosChange: (indexes: number[]) => void
    },
  ) => {
    routeMap.create(options)
    routeMap.moveMap = options.onVisiblePhotosChange
    const { showCurrentLocation, panTo, remove } = routeMap
    return { photoPointContainers: [], showCurrentLocation, panTo, remove }
  },
}))

const PHOTO_HEIGHT = 100
const PHOTO_INTERVAL = 2000

const locations = [
  photoLocation({ id: 'a', lat: 35, lng: 139 }),
  photoLocation({ id: 'b', lat: 35.01, lng: 139 }),
  photoLocation({ id: 'a~2', key: 'a', lat: 35, lng: 139 }),
  photoLocation({ id: 'c', page: 2, lat: 35.02, lng: 139 }),
]

type Article = { page: BlogPageNumber; photoKeys: string[]; hiddenPhotoKeys?: string[] }

function renderMinimap(
  initial: Article = { page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] },
) {
  const onPhotoSelect = vi.fn<NonNullable<WalkMinimapOptions['onPhotoSelect']>>()
  const tree = ({ page, photoKeys, hiddenPhotoKeys = [] }: Article, route = locations) => (
    <>
      <article>
        {photoKeys.map((key, i) => (
          <div key={i} data-geo-key={key} data-top={(i + 1) * PHOTO_INTERVAL} />
        ))}
      </article>
      <article>
        {hiddenPhotoKeys.map((key, i) => (
          <div key={i} data-geo-key={key} data-hidden />
        ))}
      </article>
      <WalkMinimapRoot locations={route} page={page} onPhotoSelect={onPhotoSelect}>
        <WalkMinimapNearestPhoto
          render={(props, { location }) => (
            <span {...props} data-testid="nearest-photo">
              {location?.id}
            </span>
          )}
        />
        <WalkMinimapDirection data-testid="direction" />
        <WalkMinimapMap />
        {route.map((_location, index) => (
          <WalkMinimapPhoto key={index} value={index} href={`#${index}`}>
            {`写真 ${index}`}
          </WalkMinimapPhoto>
        ))}
      </WalkMinimapRoot>
    </>
  )
  const { rerender } = render(tree(initial))
  return {
    onPhotoSelect,
    show: (article: Article, route?: typeof locations) => rerender(tree(article, route)),
  }
}

const centerOfPhoto = (order: number) =>
  order * PHOTO_INTERVAL + PHOTO_HEIGHT / 2 - window.innerHeight / 2
const page2 = validate(BlogPageNumberSchema, 2)

const nextFrame = () =>
  act(() => {
    vi.advanceTimersToNextFrame()
  })

describe('WalkMinimap', () => {
  const scrollTo = vi.fn<(options: ScrollToOptions) => void>()

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.clearAllMocks()
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('scrollTo', scrollTo)
    scrollTo.mockImplementation(({ top }) => void vi.stubGlobal('scrollY', top))
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const { top, hidden } = this.dataset
      return hidden === undefined
        ? new DOMRect(0, Number(top ?? 0) - window.scrollY, 100, PHOTO_HEIGHT)
        : new DOMRect()
    })
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (
      this: HTMLElement,
    ) {
      const rects = this.dataset.hidden === undefined ? [this.getBoundingClientRect()] : []
      return rects as unknown as DOMRectList
    })
  })
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('ページを切り替えたときに前のページから現在地をアニメーションさせない', () => {
    const { show } = renderMinimap()
    nextFrame()
    expect(screen.getByTestId('nearest-photo').textContent).toBe('a')

    show({ page: page2, photoKeys: ['c'] })
    nextFrame()
    expect(screen.getByTestId('nearest-photo').textContent).toBe('c')
  })

  it('非表示のまま残っている前のページの写真は現在地の計算に入れない', () => {
    renderMinimap({
      page: BLOG_PAGE_NUMBER__1,
      photoKeys: ['b'],
      hiddenPhotoKeys: ['a', 'b', 'a'],
    })
    nextFrame()
    expect(screen.getByTestId('nearest-photo').textContent).toBe('b')
  })

  it.each([
    { index: 0, order: 1 },
    { index: 1, order: 2 },
    { index: 2, order: 3 },
  ])('同じページの写真 $index を選ぶと $order 番目の画像までスクロールする', ({ index, order }) => {
    const { onPhotoSelect } = renderMinimap()
    nextFrame()

    expect(fireEvent.click(screen.getByRole('link', { name: `写真 ${index}` }))).toBe(false)
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
      top: centerOfPhoto(order),
      behavior: 'smooth',
    })
    expect(onPhotoSelect).toHaveBeenCalledExactlyOnceWith(
      locations[index],
      expect.objectContaining({ isOnCurrentPage: true, reason: 'photo-press' }),
    )
  })

  it('全ページ表示では別のページの写真にもスクロールする', () => {
    const { onPhotoSelect } = renderMinimap({
      page: BLOG_PAGE_NUMBER__ALL,
      photoKeys: ['a', 'b', 'a', 'c'],
    })
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 3' }))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: centerOfPhoto(4), behavior: 'smooth' })
    expect(onPhotoSelect).toHaveBeenCalledExactlyOnceWith(
      locations[3],
      expect.objectContaining({ isOnCurrentPage: true, reason: 'photo-press' }),
    )
  })

  it('別のページの写真を選ぶとスクロールせずに知らせる', () => {
    const { onPhotoSelect } = renderMinimap()
    fireEvent.click(screen.getByRole('link', { name: '写真 3' }))
    expect(onPhotoSelect).toHaveBeenCalledExactlyOnceWith(
      locations[3],
      expect.objectContaining({ isOnCurrentPage: false, reason: 'photo-press' }),
    )
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('onPhotoSelect で cancel すると同じページの写真へもスクロールしない', () => {
    const { onPhotoSelect } = renderMinimap()
    onPhotoSelect.mockImplementation((_photo, details) => details.cancel())
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    expect(onPhotoSelect).toHaveBeenCalledOnce()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('Tab では現在地の写真だけに止まり 矢印キーで隣の写真へ移る', async () => {
    const photo = (index: number) => screen.getByRole('link', { name: `写真 ${index}` })
    const tabStops = () =>
      screen.getAllByRole('link').filter(element => element.getAttribute('tabindex') === '0')
    vi.stubGlobal('scrollY', centerOfPhoto(2))
    renderMinimap()
    await vi.waitFor(() => expect(routeMap.create).toHaveBeenCalledOnce())
    act(() => routeMap.moveMap([0, 1]))
    nextFrame()
    await vi.waitFor(() => expect(tabStops()).toEqual([photo(1)]))

    act(() => photo(1).focus())
    fireEvent.keyDown(photo(1), { key: 'ArrowLeft' })
    expect(photo(0)).toHaveFocus()
    expect(routeMap.panTo).not.toHaveBeenCalled()

    fireEvent.keyDown(photo(0), { key: 'End' })
    expect(photo(0)).toHaveFocus()
    expect(routeMap.panTo).toHaveBeenCalledExactlyOnceWith(locations[3])
    act(() => routeMap.moveMap([3]))
    await vi.waitFor(() => expect(photo(3)).toHaveFocus())

    // 地図を動かして見えなくなった写真からも移れる
    act(() => routeMap.moveMap([0]))
    fireEvent.keyDown(photo(3), { key: 'Home' })
    expect(photo(0)).toHaveFocus()
  })

  it('写真の向きが分からなくなったら前の写真の向きを残さない', () => {
    const article = { page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] }
    const { show } = renderMinimap()
    const direction = () => screen.getByTestId('direction').style.getPropertyValue('--direction')

    show(
      article,
      locations.map(location => ({ ...location, direction: 90 })),
    )
    nextFrame()
    expect(direction()).toBe('90deg')

    show(article, locations)
    nextFrame()
    expect(direction()).toBe('')
  })

  it('修飾キー付きのクリックはリンクに任せる', () => {
    const { onPhotoSelect } = renderMinimap()
    const isDefaultAllowed = fireEvent.click(screen.getByRole('link', { name: '写真 3' }), {
      metaKey: true,
    })
    expect(isDefaultAllowed).toBe(true)
    expect(onPhotoSelect).not.toHaveBeenCalled()
  })

  it('URL で指定された写真が後から描画されてもそこへ移る', () => {
    window.history.replaceState(null, '', '/blog/walk/2?a=b#photo-c')
    const { show } = renderMinimap({ page: page2, photoKeys: [] })
    nextFrame()
    expect(scrollTo).not.toHaveBeenCalled()

    show({ page: page2, photoKeys: ['c'] }, [...locations])
    nextFrame()
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: centerOfPhoto(1), behavior: 'instant' })
    expect(window.location.href).toMatch(/\/blog\/walk\/2\?a=b$/)
  })

  it('URL で指定された写真が後からずれたら 読者がスクロールするまでは合わせ直す', () => {
    window.history.replaceState(null, '', '/#photo-c')
    const { show } = renderMinimap({ page: page2, photoKeys: ['c'] })
    nextFrame()

    show({ page: page2, photoKeys: ['', 'c'] }, [...locations])
    nextFrame()
    expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })

    scrollTo.mockClear()
    vi.stubGlobal('scrollY', 10)
    fireEvent.scroll(window)
    nextFrame()
    show({ page: page2, photoKeys: ['', '', 'c'] }, [...locations])
    nextFrame()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('URL で指定された写真より前に写真が増えても同じ写真に合わせ直す', () => {
    window.history.replaceState(null, '', '/#photo-c')
    const { show } = renderMinimap({ page: page2, photoKeys: ['c'] })
    nextFrame()

    const added = photoLocation({ id: 'd', page: 2, lat: 35.03, lng: 139 })
    show({ page: page2, photoKeys: ['d', 'c'] }, [...locations.slice(0, 3), added, locations[3]])
    nextFrame()
    expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })
  })

  it('URL で指定された写真へ移るときに記事の冒頭から現在地をアニメーションさせない', () => {
    window.history.replaceState(null, '', '/#photo-a~2')
    renderMinimap()
    nextFrame()
    expect(screen.getByTestId('nearest-photo').textContent).toBe('a~2')
  })

  it('地図を動かしただけでは現在地へ戻さない', async () => {
    renderMinimap()
    nextFrame()
    await vi.waitFor(() => expect(routeMap.create).toHaveBeenCalledOnce())
    routeMap.showCurrentLocation.mockClear()

    act(() => routeMap.moveMap([1]))
    expect(routeMap.showCurrentLocation).not.toHaveBeenCalled()
  })

  it('撮影地点が変わったときだけ地図を描き直す', async () => {
    const { show } = renderMinimap()
    await vi.waitFor(() => expect(routeMap.create).toHaveBeenCalledOnce())

    show({ page: page2, photoKeys: ['c'] }, [...locations])
    expect(routeMap.create).toHaveBeenCalledOnce()

    const extended = [...locations, photoLocation({ id: 'd', page: 2, lat: 35.03, lng: 139 })]
    show({ page: page2, photoKeys: ['c', 'd'] }, extended)
    expect(routeMap.remove).toHaveBeenCalledOnce()
    expect(routeMap.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ locations: extended }),
    )
  })
})
