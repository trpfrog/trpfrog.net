import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vite-plus/test'

import { clearFragment, photoFragment, useLinkedPhotoId } from './photoFragment'
import { photoLocation } from './primitive/photoLocation.fixture'

const locations = [
  photoLocation({ id: 'a.jpg', lat: 35, lng: 139 }),
  photoLocation({ id: 'a.jpg~2', lat: 35, lng: 139 }),
]

describe('useLinkedPhotoId', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  const open = (url: string) => window.history.replaceState({ from: 'router' }, '', url)

  it.each(locations)('写真へのリンクから $id を見つける', ({ id }) => {
    open(`/blog/walk/2${photoFragment(id)}`)
    expect(renderHook(() => useLinkedPhotoId(locations)).result.current).toBe(id)
  })

  it.each(['', '#', '#article', '#photo-unknown.jpg'])('%j は写真を指さない', hash => {
    open(`/blog/walk/2${hash}`)
    expect(renderHook(() => useLinkedPhotoId(locations)).result.current).toBeUndefined()
  })

  it('同じページの中のリンクを押すと写真が変わる', () => {
    const { result } = renderHook(() => useLinkedPhotoId(locations))
    act(() => {
      open(`/${photoFragment(locations[1].id)}`)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(result.current).toBe('a.jpg~2')
  })

  it('消すとどの写真も指さなくなり URL のほかの部分と履歴の状態は残る', () => {
    open(`/blog/walk/2?a=b${photoFragment(locations[0].id)}`)
    const { result } = renderHook(() => useLinkedPhotoId(locations))
    act(clearFragment)
    expect(result.current).toBeUndefined()
    expect(window.location.href).toMatch(/\/blog\/walk\/2\?a=b$/)
    expect(window.history.state).toEqual({ from: 'router' })
  })
})
