import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { BottomRightResizableBox, ResizableBoxRoot } from '.'

// jsdom はレイアウトしないので 大きさを変えるまでは CSS の 300px で表示されているものとする
const shownSize = ({ style }: HTMLElement) => ({
  width: Math.min(parseFloat(style.width || '300'), parseFloat(style.maxWidth || 'Infinity')),
  height: Math.min(parseFloat(style.height || '300'), parseFloat(style.maxHeight || 'Infinity')),
})

function renderBox({ isShown = true } = {}) {
  const tree = (isShown: boolean) => (
    <ResizableBoxRoot>
      {isShown && (
        <BottomRightResizableBox className="" handleLabel="大きさを変える">
          <p>中身</p>
        </BottomRightResizableBox>
      )}
    </ResizableBoxRoot>
  )
  const { rerender } = render(tree(isShown))
  const box = () => screen.getByText('中身').parentElement as HTMLElement
  const handle = (edge: string) =>
    box().querySelector<HTMLElement>(`[data-resize-handle="${edge}"]`) as HTMLElement
  return {
    box,
    show: (isShown: boolean) => rerender(tree(isShown)),
    startDrag: async (edge: string, dx: number, dy: number) => {
      const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 }
      fireEvent.pointerDown(handle(edge), { ...pointer, clientX: 500, clientY: 500 })
      fireEvent.pointerMove(document, { ...pointer, clientX: 500 + dx, clientY: 500 + dy })
      await act(async () => void vi.advanceTimersByTime(100))
      return {
        drop: () => act(async () => void fireEvent.pointerUp(document, { ...pointer, buttons: 0 })),
      }
    },
    press: (key: string, init = {}) =>
      act(async () => void fireEvent.keyDown(handle('nw'), { key, ...init })),
  }
}

describe('BottomRightResizableBox', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return shownSize(this).width
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return shownSize(this).height
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it.each([
    { name: '上の縁', edge: 'n', expected: { width: 300, height: 340 } },
    { name: '左の縁', edge: 'w', expected: { width: 320, height: 300 } },
    { name: '角', edge: 'nw', expected: { width: 320, height: 340 } },
  ])('左上へ引くと広がり 離しても戻らない ($name)', async ({ edge, expected }) => {
    const { box, startDrag } = renderBox()
    const { drop } = await startDrag(edge, -20, -40)
    expect(shownSize(box())).toEqual(expected)
    await drop()
    expect(shownSize(box())).toEqual(expected)
  })

  it('CSS で決めた範囲を超えない', async () => {
    const { box, startDrag } = renderBox()
    Object.assign(box().style, {
      minWidth: '200px',
      minHeight: '180px',
      maxWidth: '400px',
      maxHeight: '500px',
    })
    await (await startDrag('nw', -1000, -1000)).drop()
    expect(shownSize(box())).toEqual({ width: 400, height: 500 })
    await (await startDrag('nw', 1000, 1000)).drop()
    expect(shownSize(box())).toEqual({ width: 200, height: 180 })
  })

  it('矢印キーで動かせて Shift を押すと大きく動く', async () => {
    const { box, press } = renderBox()
    await press('ArrowUp')
    expect(shownSize(box()).height).toBeGreaterThan(300)
    const { height } = shownSize(box())
    await press('ArrowLeft', { shiftKey: true })
    expect(shownSize(box()).width - 300).toBeGreaterThan(height - 300)
  })

  it('Escape を押すと ドラッグする前の大きさに戻る', async () => {
    const { box, press, startDrag } = renderBox()
    await startDrag('nw', -20, -40)
    await press('Escape')
    expect(shownSize(box())).toEqual({ width: 300, height: 300 })
  })

  it('画面の都合で縮んでいる間に触れただけなら 決めた大きさを忘れない', async () => {
    const { box, press, startDrag } = renderBox()
    await (await startDrag('nw', -20, -40)).drop()
    box().style.maxHeight = '200px'
    await press('Tab')
    await (await startDrag('nw', 0, 0)).drop()
    box().style.maxHeight = ''
    expect(shownSize(box())).toEqual({ width: 320, height: 340 })
  })

  it('中身を消して出し直しても大きさが残る', async () => {
    const { box, show, startDrag } = renderBox()
    await (await startDrag('nw', -20, -40)).drop()
    show(false)
    show(true)
    expect(shownSize(box())).toEqual({ width: 320, height: 340 })
  })
})
