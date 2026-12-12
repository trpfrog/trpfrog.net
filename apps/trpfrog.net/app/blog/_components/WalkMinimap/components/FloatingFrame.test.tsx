import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { BLOG_PAGE_NUMBER__1 } from '@trpfrog.net/posts'

import { WalkMinimapPhoto } from '../primitive'
import { photoLocation } from '../primitive/photoLocation.fixture'
import { FloatingFrame } from './FloatingFrame'

const locations = [photoLocation({ id: 'a', lat: 35, lng: 139 })]

describe('FloatingFrame', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.stubGlobal('innerWidth', 400)
    vi.stubGlobal('innerHeight', 800)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([
    { name: '画面の中央を覆うなら閉じる', top: 200, expected: '撮影地点の地図を開く' },
    { name: '中央を覆わなければ開いたままにする', top: 500, expected: '撮影地点の地図を閉じる' },
  ])('地図で写真を選んだとき $name', async ({ top, expected }) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 50, y: top, width: 350, height: 800 - top }),
    )
    const onPhotoSelect = vi.fn<() => void>()
    render(
      <FloatingFrame locations={locations} page={BLOG_PAGE_NUMBER__1} onPhotoSelect={onPhotoSelect}>
        <WalkMinimapPhoto value={0} href="#a">
          写真
        </WalkMinimapPhoto>
      </FloatingFrame>,
    )
    await act(async () => screen.getByRole('button', { name: '撮影地点の地図を開く' }).click())
    await act(async () => screen.getByRole('link', { name: '写真' }).click())
    expect(onPhotoSelect).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: expected })).toBeInTheDocument()
  })
})
