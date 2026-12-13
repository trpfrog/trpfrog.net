import type { ReactNode } from 'react'

import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import {
  BLOG_PAGE_NUMBER__1,
  BLOG_PAGE_NUMBER__ALL,
  type BlogPageNumber,
  BlogPageNumberSchema,
  type PostPhotoId,
} from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { Details } from '@/components/atoms/Details'

import {
  MinimapDirection,
  MinimapMap,
  type MinimapOptions,
  MinimapPhoto,
  MinimapRoot,
  useNearestPhoto,
  usePhotoPoints,
} from '.'
import { photoLocation } from './photoLocation.fixture'

const routeMap = vi.hoisted(() => ({
  create: vi.fn<(options: { route: { photos: readonly unknown[] } }) => void>(),
  setCurrentLocation: vi.fn<(location: unknown) => void>(),
  panTo: vi.fn<(location: unknown) => void>(),
  remove: vi.fn<() => void>(),
  markers: [] as { index: number; container: HTMLElement }[],
  moveMap: (_visiblePhotoIndexes: number[]) => {},
}))
vi.mock('./map/leafletRouteMap', () => ({
  createLeafletRouteMap: (
    _container: HTMLElement,
    options: {
      route: { photos: readonly unknown[] }
      onVisiblePhotosChange: (indexes: number[]) => void
    },
  ) => {
    routeMap.create(options)
    routeMap.moveMap = options.onVisiblePhotosChange
    const { setCurrentLocation, panTo, remove } = routeMap
    return {
      photoMarkers: routeMap.markers,
      isMoving: () => false,
      isInside: () => true,
      setCurrentLocation,
      panTo,
      remove,
    }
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

type Article = {
  page: BlogPageNumber
  photoKeys: string[]
  hiddenPhotoKeys?: string[]
  linkedPhotoId?: PostPhotoId
}

const NearestPhotoId = () => <span data-testid="nearest-photo">{useNearestPhoto()?.id}</span>
const PhotoPointIds = () => (
  <span data-testid="photo-points">
    {usePhotoPoints()
      .map(({ photo }) => photo.id)
      .join(' ')}
  </span>
)

function renderMinimap(
  initial: Article = { page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] },
) {
  const onPhotoSelect = vi.fn<NonNullable<MinimapOptions['onPhotoSelect']>>()
  const onLinkedPhotoReach = vi.fn<() => void>()
  const tree = (
    { page, photoKeys, hiddenPhotoKeys = [], linkedPhotoId }: Article,
    route = locations,
  ) => (
    <>
      <article>
        {photoKeys.map((key, i) => (
          <div key={i} data-geo-key={key} data-top={(i + 1) * PHOTO_INTERVAL} />
        ))}
      </article>
      <article data-hidden>
        {hiddenPhotoKeys.map((key, i) => (
          <div key={i} data-geo-key={key} />
        ))}
      </article>
      <MinimapRoot
        locations={route}
        page={page}
        linkedPhotoId={linkedPhotoId}
        onLinkedPhotoReach={onLinkedPhotoReach}
        onPhotoSelect={onPhotoSelect}
      >
        <NearestPhotoId />
        <MinimapDirection data-testid="direction" />
        <MinimapMap />
        <PhotoPointIds />
        {route.map((_location, index) => (
          <MinimapPhoto key={index} value={index} href={`#${index}`}>
            {`写真 ${index}`}
          </MinimapPhoto>
        ))}
      </MinimapRoot>
    </>
  )
  const { rerender } = render(tree(initial))
  return {
    onPhotoSelect,
    onLinkedPhotoReach,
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

describe('Minimap', () => {
  const scrollTo = vi.fn<(options: ScrollToOptions) => void>()

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    vi.clearAllMocks()
    routeMap.markers = []
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('scrollTo', scrollTo)
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(20000)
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

  it('動きを減らす設定なら 選んだ写真へ一度に移る', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    renderMinimap()
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: centerOfPhoto(2), behavior: 'instant' })
  })

  it('選んだ写真がまだ本文になければ 現れてから移る', () => {
    const { show, onLinkedPhotoReach } = renderMinimap({
      page: BLOG_PAGE_NUMBER__1,
      photoKeys: ['a'],
    })
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    expect(scrollTo).not.toHaveBeenCalled()

    show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] }, [...locations])
    nextFrame()
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: centerOfPhoto(2), behavior: 'instant' })
    expect(onLinkedPhotoReach).not.toHaveBeenCalled()
  })

  it('選んだ写真が現れる前に読み進めたら 引き戻さない', () => {
    const { show } = renderMinimap({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a'] })
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    vi.stubGlobal('scrollY', 10)
    fireEvent.scroll(window)
    nextFrame()

    show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] }, [...locations])
    nextFrame()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('選んだ写真が現れる前にページを移ったら 戻ってきても移らない', () => {
    const { show } = renderMinimap({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a'] })
    nextFrame()
    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    show({ page: page2, photoKeys: ['c'] })
    nextFrame()
    show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] })
    nextFrame()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('横に並んだ写真の 2 枚目を選ぶと その撮影地点を表示する', () => {
    renderMinimap({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] })
    for (const photo of document.querySelectorAll<HTMLElement>('[data-top]')) {
      photo.dataset.top = String(PHOTO_INTERVAL)
    }
    nextFrame()
    const select = (index: number) => {
      const { scrollY } = window
      fireEvent.click(screen.getByRole('link', { name: `写真 ${index}` }))
      // 同じ高さの写真を選び直したときは ブラウザもスクロールを知らせない
      if (window.scrollY !== scrollY) fireEvent.scroll(window)
      act(() => void vi.advanceTimersByTime(1000))
      return screen.getByTestId('nearest-photo').textContent
    }
    expect(select(1)).toBe('b')
    expect(select(0)).toBe('a')
  })

  it.each([
    { edge: '上端', tops: [100, 100, 300], index: 1, selected: 'b', awayY: 200, away: 'a~2' },
    { edge: '下端', tops: [2600, 2900, 2900], index: 2, selected: 'a~2', awayY: 1500, away: 'a' },
  ])(
    'ページ端で中央に寄せきれない写真を選んでも 読者がスクロールするまでその撮影地点を表示する ($edge)',
    ({ tops, index, selected, awayY, away }) => {
      const pageHeight = 3000
      const maxScrollY = pageHeight - window.innerHeight
      vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(pageHeight)
      scrollTo.mockImplementation(({ top = 0 }) => {
        vi.stubGlobal('scrollY', Math.min(Math.max(top, 0), maxScrollY))
      })
      renderMinimap()
      document.querySelectorAll<HTMLElement>('[data-top]').forEach((photo, i) => {
        photo.dataset.top = String(tops[i])
      })
      nextFrame()
      const settledPhoto = () => {
        fireEvent.scroll(window)
        act(() => void vi.advanceTimersByTime(1000))
        return screen.getByTestId('nearest-photo').textContent
      }

      fireEvent.click(screen.getByRole('link', { name: `写真 ${index}` }))
      expect(settledPhoto()).toBe(selected)

      vi.stubGlobal('scrollY', awayY)
      expect(settledPhoto()).toBe(away)
    },
  )

  describe('写真を選んだ後', () => {
    const maxScrollY = 20000 - window.innerHeight
    const nearestPhoto = () => screen.getByTestId('nearest-photo').textContent
    const scrollPageTo = (y: number) => {
      vi.stubGlobal('scrollY', y)
      fireEvent.scroll(window)
      act(() => void vi.advanceTimersByTime(1000))
    }
    const select = (index: number) => {
      fireEvent.click(screen.getByRole('link', { name: `写真 ${index}` }))
      act(() => void vi.advanceTimersByTime(1000))
    }

    // ブラウザは少しずつスクロールするので 呼ばれてもすぐには動かない
    const scrollSmoothly = () => scrollTo.mockImplementation(() => {})

    it('そこへスクロールしている間も 選んだ写真を見せ続ける', () => {
      scrollSmoothly()
      renderMinimap()
      scrollPageTo(0)
      select(1)
      expect(nearestPhoto()).toBe('b')
      scrollPageTo(centerOfPhoto(1))
      expect(nearestPhoto()).toBe('b')
    })

    it('離れてから同じ位置へ戻っても 前に選んだ写真を優先しない', () => {
      renderMinimap()
      document.querySelectorAll<HTMLElement>('[data-top]').forEach((photo, i) => {
        photo.dataset.top = String(i < 2 ? 2000 : 6000)
      })
      nextFrame()
      scrollPageTo(0)
      const rowY = centerOfPhoto(1)
      const initial = (scrollPageTo(rowY - 100), nearestPhoto())
      select(1)
      expect(nearestPhoto()).toBe('b')
      scrollPageTo(maxScrollY)
      scrollPageTo(rowY - 100)
      expect(nearestPhoto()).toBe(initial)
      expect(initial).toBe('a')
    })

    it.each([
      { name: 'ホイール', interrupt: () => fireEvent.wheel(window) },
      { name: 'タッチ', interrupt: () => fireEvent.touchMove(window) },
      { name: 'キー', interrupt: () => fireEvent.keyDown(window, { key: 'PageUp' }) },
      { name: 'スクロールバー', interrupt: () => scrollPageTo(0) },
    ])('着く前に読者が自分でスクロールしたら 読んでいる場所に戻す ($name)', ({ interrupt }) => {
      scrollSmoothly()
      renderMinimap()
      scrollPageTo(0)
      select(1)
      scrollPageTo(100)
      interrupt()
      scrollPageTo(110)
      expect(nearestPhoto()).toBe('a')
    })
  })

  describe('折りたたみの中の写真', () => {
    const photo = (key: string, top: number) => <div data-geo-key={key} data-top={top} />

    function renderArticle(children: ReactNode, linkedPhotoId?: PostPhotoId) {
      render(
        <>
          <article>{children}</article>
          <MinimapRoot
            locations={locations}
            page={BLOG_PAGE_NUMBER__1}
            linkedPhotoId={linkedPhotoId}
          >
            <NearestPhotoId />
            <MinimapPhoto value={1} href="#1">
              写真 1
            </MinimapPhoto>
          </MinimapRoot>
        </>,
      )
      nextFrame()
      nextFrame()
    }

    const cases = [
      {
        name: '閉じた details',
        details: <Details summary="閉じた">{photo('b', 4000)}</Details>,
      },
      {
        name: '入れ子の details',
        details: (
          <Details summary="外">
            <Details summary="内">{photo('b', 4000)}</Details>
          </Details>
        ),
      },
      {
        name: '開くまで描画しない details',
        details: (
          <Details summary="閉じた" lazy data-lazy-geo-keys="b">
            <Details summary="内" lazy data-lazy-geo-keys="b">
              {photo('b', 4000)}
            </Details>
          </Details>
        ),
      },
    ]

    it.each(cases)('地図から選ぶと開いてから移り フォーカスは地図に残す ($name)', ({ details }) => {
      renderArticle([photo('a', 2000), details])
      const link = screen.getByRole('link', { name: '写真 1' })
      act(() => link.focus())
      fireEvent.click(link)
      // 折りたたみを開くと本文の高さが変わる
      for (let i = 0; i < 3; i++) {
        act(() => void fireEvent(window, new Event('resize')))
        nextFrame()
      }
      expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })
      act(() => void vi.advanceTimersByTime(1000))
      expect(screen.getByTestId('nearest-photo').textContent).toBe('b')
      expect(link).toHaveFocus()
    })

    it('直接リンクで開いても 折りたたみを開いてから移る', () => {
      renderArticle([photo('a', 2000), cases[0].details], locations[1].id)
      act(() => void fireEvent(window, new Event('resize')))
      nextFrame()
      expect(screen.getByRole('button', { name: '閉じた' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })
    })
  })

  it('ページを移ったら 前のページで中央に合わせた写真へ引き戻さない', () => {
    const [photoA] = locations
    const page1 = { page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] }
    const { show } = renderMinimap({ ...page1, linkedPhotoId: photoA.id })
    nextFrame()
    show({ page: page2, photoKeys: ['c'] })
    nextFrame()
    scrollTo.mockClear()

    show(page1)
    nextFrame()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('つながっていない写真へ移るとき 地図に途中の場所を渡さない', async () => {
    const far = photoLocation({ id: 'far', key: 'b', lat: 36, lng: 139, route: 'break' })
    const { show } = renderMinimap({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] })
    show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b'] }, [locations[0], far])
    nextFrame()
    await vi.waitFor(() => expect(routeMap.create).toHaveBeenCalled())
    routeMap.setCurrentLocation.mockClear()

    fireEvent.click(screen.getByRole('link', { name: '写真 1' }))
    fireEvent.scroll(window)
    act(() => void vi.advanceTimersByTime(1000))
    const latitudes = routeMap.setCurrentLocation.mock.calls.map(([location]) => location)
    expect(latitudes).toEqual([expect.objectContaining({ lat: 36 })])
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

  describe('リンクで指定された写真', () => {
    const [photoA, , secondPhotoA, photoC] = locations.map(location => location.id)

    it('後から描画されてもそこへ移り 着いたら知らせる', () => {
      const linked = { page: page2, linkedPhotoId: photoC }
      const { show, onLinkedPhotoReach } = renderMinimap({ ...linked, photoKeys: [] })
      nextFrame()
      expect(scrollTo).not.toHaveBeenCalled()
      expect(onLinkedPhotoReach).not.toHaveBeenCalled()

      show({ ...linked, photoKeys: ['c'] }, [...locations])
      nextFrame()
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: centerOfPhoto(1),
        behavior: 'instant',
      })
      expect(onLinkedPhotoReach).toHaveBeenCalledOnce()
    })

    it.each([{ linkedPhotoId: undefined }, { linkedPhotoId: photoC }])(
      '着いた後の指定が $linkedPhotoId でも 読者がスクロールするまでだけ合わせ直す',
      ({ linkedPhotoId }) => {
        const { show } = renderMinimap({ page: page2, photoKeys: ['c'], linkedPhotoId: photoC })
        nextFrame()

        show({ page: page2, photoKeys: ['', 'c'], linkedPhotoId }, [...locations])
        nextFrame()
        expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })

        scrollTo.mockClear()
        vi.stubGlobal('scrollY', 10)
        fireEvent.scroll(window)
        nextFrame()
        show({ page: page2, photoKeys: ['', '', 'c'], linkedPhotoId }, [...locations])
        nextFrame()
        expect(scrollTo).not.toHaveBeenCalled()
      },
    )

    it('前に写真が増えても同じ写真に合わせ直す', () => {
      const { show } = renderMinimap({ page: page2, photoKeys: ['c'], linkedPhotoId: photoC })
      nextFrame()

      const added = photoLocation({ id: 'd', page: 2, lat: 35.03, lng: 139 })
      show({ page: page2, photoKeys: ['d', 'c'] }, [...locations.slice(0, 3), added, locations[3]])
      nextFrame()
      expect(scrollTo).toHaveBeenLastCalledWith({ top: centerOfPhoto(2), behavior: 'instant' })
    })

    it('記事の冒頭から現在地をアニメーションさせない', () => {
      renderMinimap({
        page: BLOG_PAGE_NUMBER__1,
        photoKeys: ['a', 'b', 'a'],
        linkedPhotoId: secondPhotoA,
      })
      nextFrame()
      expect(screen.getByTestId('nearest-photo').textContent).toBe('a~2')
    })

    it('ページを表示した後に指定されても 現在地をアニメーションさせずに移る', () => {
      const article = { page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] }
      const { show } = renderMinimap(article)
      nextFrame()
      show({ ...article, linkedPhotoId: secondPhotoA })
      nextFrame()
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: centerOfPhoto(3),
        behavior: 'instant',
      })
      expect(screen.getByTestId('nearest-photo').textContent).toBe('a~2')
    })

    it('着く前に指定が消えたらスクロールしない', () => {
      const { show } = renderMinimap({ page: page2, photoKeys: [], linkedPhotoId: photoA })
      nextFrame()
      show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] })
      nextFrame()
      expect(scrollTo).not.toHaveBeenCalled()
    })
  })

  it('地図を動かしただけでは現在地へ戻さない', async () => {
    renderMinimap()
    nextFrame()
    await vi.waitFor(() => expect(routeMap.create).toHaveBeenCalledOnce())
    routeMap.setCurrentLocation.mockClear()

    act(() => routeMap.moveMap([1]))
    expect(routeMap.setCurrentLocation).not.toHaveBeenCalled()
  })

  it('同じ地点のまま写真だけが変わったら 地図を作り直さずに点の写真を差し替える', async () => {
    routeMap.markers = [0, 2].map(index => ({ index, container: document.createElement('div') }))
    const { show } = renderMinimap()
    const points = () => screen.getByTestId('photo-points').textContent
    await vi.waitFor(() => expect(points()).toBe('a a~2'))

    const renamed = [photoLocation({ id: 'new', lat: 35, lng: 139 }), ...locations.slice(1)]
    show({ page: BLOG_PAGE_NUMBER__1, photoKeys: ['a', 'b', 'a'] }, renamed)
    expect(points()).toBe('new a~2')
    expect(routeMap.create).toHaveBeenCalledOnce()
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
      expect.objectContaining({ route: expect.objectContaining({ photos: extended }) }),
    )
  })
})
