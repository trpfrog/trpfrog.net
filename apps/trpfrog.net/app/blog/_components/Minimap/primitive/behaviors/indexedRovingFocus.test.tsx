import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { definePrimitive } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/react/primitive'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createIndexedRovingFocus } from './indexedRovingFocus'

const COUNT = 5
const onReveal = vi.fn<(index: number) => void>()
const onKeydown = vi.fn<(moved: unknown) => void>()
/** 部品が createIndexedRovingFocus より先にキーを使う処理 */
const beforeKeydown = vi.fn<(event: Event) => void>()

/** 最初は 1 から 3 番目だけが見えていて reveal した項目だけに切り替わる一覧 */
const list = definePrimitive({
  name: 'indexed-roving-focus-test',
  options: {},
  state: (_options: {}) => ({ focused: null as string | null, visible: [1, 2, 3] }),
  api: context => ({
    focus: createIndexedRovingFocus(context, {
      slot: 'item',
      key: 'focused',
      count: () => COUNT,
      focusable: ({ props }) => context.store.get().visible.includes(props.value),
      reveal: index => {
        onReveal(index)
        context.store.set({ visible: [index] })
      },
    }),
  }),
  slots: slot => ({
    root: slot({}),
    item: slot<{ value: number }>({
      props: { value: 'number' },
      attrs: (state, part) => ({ tabindex: part.api.focus.tabIndex(state, part) }),
      bind: (el, part) => part.api.focus.bind(el, part),
      on: {
        keydown: (event, { props, api }) => {
          beforeKeydown(event)
          onKeydown(api.focus.keydown(event as KeyboardEvent, props.value))
        },
      },
    }),
  }),
})
const { Root, Item } = createParts(list, { root: 'div', item: 'button' })

const item = (index: number) => screen.getByRole('button', { name: `項目 ${index}` })

function renderFocusedOn(index: number) {
  render(
    <Root>
      {Array.from({ length: COUNT }, (_, value) => (
        <Item key={value} value={value}>{`項目 ${value}`}</Item>
      ))}
    </Root>,
  )
  act(() => item(index).focus())
}

describe('createIndexedRovingFocus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    ['ArrowRight', 3],
    ['ArrowDown', 3],
    ['ArrowLeft', 1],
    ['ArrowUp', 1],
  ])('%s で隣の項目へ移り 移動先と移動元を返す', (key, to) => {
    renderFocusedOn(2)
    const event = createEvent.keyDown(item(2), { key, shiftKey: true })
    fireEvent(item(2), event)
    expect(item(to)).toHaveFocus()
    expect(event.defaultPrevented).toBe(true)
    expect(onKeydown).toHaveBeenCalledExactlyOnceWith({ key: String(to), from: '2', shift: true })
    expect(onReveal).not.toHaveBeenCalled()
  })

  it.each([
    ['Home', 'ArrowLeft', 0],
    ['End', 'ArrowRight', COUNT - 1],
  ])('%s で見えていない端の項目へ移り %s ではその先へ進まない', async (toEdge, beyond, edge) => {
    renderFocusedOn(2)
    fireEvent.keyDown(item(2), { key: toEdge })
    expect(onReveal).toHaveBeenCalledExactlyOnceWith(edge)
    await vi.waitFor(() => expect(item(edge)).toHaveFocus())

    fireEvent.keyDown(item(edge), { key: beyond })
    expect(item(edge)).toHaveFocus()
    expect(onKeydown).toHaveBeenLastCalledWith({
      key: String(edge),
      from: String(edge),
      shift: false,
    })
  })

  it.each([
    ['Alt 付きの矢印', { key: 'ArrowLeft', altKey: true }],
    ['Ctrl 付きの矢印', { key: 'ArrowLeft', ctrlKey: true }],
    ['Meta 付きの矢印', { key: 'ArrowLeft', metaKey: true }],
    ['並びの移動に使わないキー', { key: 'Enter' }],
  ])('%s はブラウザに任せる', (_name, init) => {
    renderFocusedOn(2)
    const event = createEvent.keyDown(item(2), init)
    fireEvent(item(2), event)
    expect(item(2)).toHaveFocus()
    expect(event.defaultPrevented).toBe(false)
    expect(onKeydown).toHaveBeenCalledExactlyOnceWith(undefined)
  })

  it('部品が先に使ったキーでは移らない', () => {
    renderFocusedOn(2)
    beforeKeydown.mockImplementationOnce(event => event.preventDefault())
    fireEvent.keyDown(item(2), { key: 'ArrowRight' })
    expect(item(2)).toHaveFocus()
    expect(onKeydown).toHaveBeenCalledExactlyOnceWith(undefined)
  })
})
