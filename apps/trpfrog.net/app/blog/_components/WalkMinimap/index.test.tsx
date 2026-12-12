import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { BLOG_PAGE_NUMBER__1, type BlogPageNumber, BlogPageNumberSchema } from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { WalkMinimapDistance, WalkMinimapPhoto, WalkMinimapRoot } from './parts'

const locations = [
  { key: 'a', page: 1, lat: 35, lng: 139 },
  { key: 'b', page: 1, lat: 35.01, lng: 139 },
  { key: 'c', page: 2, lat: 35.02, lng: 139 },
]

function renderMinimap() {
  const onPageSelect = vi.fn<(page: number) => void>()
  const tree = (page: BlogPageNumber, photoKeys: string[]) => (
    <>
      <article>
        {photoKeys.map(key => (
          <div key={key} data-geo-key={key} data-testid={key} />
        ))}
      </article>
      <WalkMinimapRoot locations={locations} page={page} onPageSelect={onPageSelect}>
        <WalkMinimapDistance data-testid="distance">{({ walked }) => walked}</WalkMinimapDistance>
        {locations.map((location, index) => (
          <WalkMinimapPhoto key={location.key} value={index} href={`#${location.key}`}>
            {location.key}
          </WalkMinimapPhoto>
        ))}
      </WalkMinimapRoot>
    </>
  )
  const { rerender } = render(tree(BLOG_PAGE_NUMBER__1, ['a']))
  return {
    onPageSelect,
    showPage: (page: number, photoKeys: string[]) =>
      rerender(tree(validate(BlogPageNumberSchema, page), photoKeys)),
  }
}

const nextFrame = () =>
  act(() => {
    vi.advanceTimersToNextFrame()
  })

describe('WalkMinimap', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('ページを切り替えたときに前のページから現在地をアニメーションさせない', () => {
    const { showPage } = renderMinimap()
    nextFrame()
    expect(screen.getByTestId('distance')).toHaveTextContent('0.0km')

    showPage(2, ['c'])
    nextFrame()
    expect(screen.getByTestId('distance')).toHaveTextContent('2.2km')
  })

  it('同じページの写真を選ぶとその写真までスクロールする', () => {
    const { onPageSelect } = renderMinimap()
    const scrollIntoView = vi.fn<() => void>()
    screen.getByTestId('a').scrollIntoView = scrollIntoView

    expect(fireEvent.click(screen.getByRole('link', { name: 'a' }))).toBe(false)
    expect(scrollIntoView).toHaveBeenCalledOnce()
    expect(onPageSelect).not.toHaveBeenCalled()
  })

  it('別のページの写真を選ぶとそのページを知らせる', () => {
    const { onPageSelect } = renderMinimap()
    fireEvent.click(screen.getByRole('link', { name: 'c' }))
    expect(onPageSelect).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('修飾キー付きのクリックはリンクに任せる', () => {
    const { onPageSelect } = renderMinimap()
    const isDefaultAllowed = fireEvent.click(screen.getByRole('link', { name: 'c' }), {
      metaKey: true,
    })
    expect(isDefaultAllowed).toBe(true)
    expect(onPageSelect).not.toHaveBeenCalled()
  })
})
