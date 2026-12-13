import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createPageScroll, type Viewport } from './pageScroll'

describe('createPageScroll', () => {
  let changePageHeight = () => {}
  const observed = new Set<Element>()
  let cleanups: (() => void)[] = []

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.stubGlobal('innerHeight', 800)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(notify: () => void) {
          changePageHeight = notify
        }
        observe(element: Element) {
          observed.add(element)
        }
        disconnect() {
          observed.clear()
        }
      },
    )
  })
  afterEach(() => {
    cleanups.forEach(cleanup => cleanup())
    cleanups = []
    observed.clear()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const scrollPageTo = (top: number) => {
    vi.stubGlobal('scrollY', top)
    window.dispatchEvent(new Event('scroll'))
  }

  function setup() {
    /** 知らせが届いた順に溜める */
    const events: ('layout' | Viewport)[] = []
    const pageScroll = createPageScroll({
      onLayout: () => events.push('layout'),
      onViewportChange: viewport => events.push(viewport),
    })
    const bind = () => {
      const cleanup = pageScroll.bind()
      cleanups.push(cleanup)
      return cleanup
    }
    const eventsInNextFrame = () => {
      events.length = 0
      vi.advanceTimersToNextFrame()
      return [...events]
    }
    return { refresh: pageScroll.refresh, bind, eventsInNextFrame }
  }

  it('bind した直後に 高さと映っている範囲をこの順で知らせる', () => {
    vi.stubGlobal('scrollY', 100)
    const { bind, eventsInNextFrame } = setup()
    bind()
    expect(eventsInNextFrame()).toEqual(['layout', { top: 100, bottom: 900 }])
    expect(eventsInNextFrame()).toEqual([])
  })

  it('1 フレームに何度スクロールしても最後の位置だけを知らせる', () => {
    const { bind, eventsInNextFrame } = setup()
    bind()
    eventsInNextFrame()
    scrollPageTo(10)
    scrollPageTo(20)
    scrollPageTo(30)
    expect(eventsInNextFrame()).toEqual([{ top: 30, bottom: 830 }])
  })

  it.each([
    ['ページの高さが変わったとき', () => changePageHeight()],
    ['画面の大きさが変わったとき', () => window.dispatchEvent(new Event('resize'))],
    ['refresh を呼んだとき', (refresh: () => void) => refresh()],
  ])('%s は同じフレームのスクロールより先に onLayout を呼ぶ', (_name, changeLayout) => {
    const { bind, refresh, eventsInNextFrame } = setup()
    bind()
    eventsInNextFrame()
    scrollPageTo(50)
    changeLayout(refresh)
    expect(eventsInNextFrame()).toEqual(['layout', { top: 50, bottom: 850 }])
  })

  it('画面の高さだけが変わっても 新しい範囲を知らせる', () => {
    const { bind, eventsInNextFrame } = setup()
    vi.stubGlobal('scrollY', 100)
    bind()
    eventsInNextFrame()
    vi.stubGlobal('innerHeight', 1000)
    window.dispatchEvent(new Event('resize'))
    expect(eventsInNextFrame()).toEqual(['layout', { top: 100, bottom: 1100 }])
  })

  it('後始末をすると 予約済みの分も含めて知らせない', () => {
    const { bind, refresh, eventsInNextFrame } = setup()
    const cleanup = bind()
    expect(observed).toEqual(new Set([document.body]))
    cleanup()
    expect(observed).toEqual(new Set())
    expect(eventsInNextFrame()).toEqual([])

    scrollPageTo(10)
    window.dispatchEvent(new Event('resize'))
    refresh()
    expect(eventsInNextFrame()).toEqual([])
  })

  it('後始末の後に bind し直すとまた知らせる', () => {
    const { bind, eventsInNextFrame } = setup()
    bind()()
    bind()
    expect(eventsInNextFrame()).toContain('layout')
    scrollPageTo(10)
    expect(eventsInNextFrame()).toEqual([{ top: 10, bottom: 810 }])
  })
})
