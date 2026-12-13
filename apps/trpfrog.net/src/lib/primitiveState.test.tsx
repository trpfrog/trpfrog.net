import { act, fireEvent, render, screen } from '@testing-library/react'
import { definePrimitive } from '@ui-sdk/core'
import { describe, expect, it, vi } from 'vite-plus/test'

import { PrimitiveRoot, usePrimitiveState } from './primitiveState'

const counter = definePrimitive({
  name: 'test-counter',
  options: { step: 'value', onPress: 'callback' },
  live: ['pointerX'],
  state: (_options: { step: number; onPress?: () => void }) => ({
    count: 0,
    pressed: 0,
    pointerX: 0,
  }),
  api: ({ store, options }) => ({
    press: () => {
      const { count, pressed } = store.get()
      store.set({ count: count + options().step, pressed: pressed + 1 })
      options().onPress?.()
    },
    move: (pointerX: number) => store.set({ pointerX }),
  }),
  slots: slot => ({
    root: slot({
      on: {
        click: (_event, { api }) => api.press(),
        pointermove: (event, { api }) => api.move(event.clientX),
      },
    }),
  }),
})
const Count = () => <output>{usePrimitiveState(counter, state => state.count)}</output>

const press = () => act(async () => void fireEvent.click(screen.getByTestId('root')))

describe('PrimitiveRoot と usePrimitiveState', () => {
  it('設定は primitive へ 残りの属性は要素へ渡す', async () => {
    const onPress = vi.fn<() => void>()
    render(
      <PrimitiveRoot
        primitive={counter}
        data-testid="root"
        aria-label="カウンター"
        step={2}
        onPress={onPress}
      />,
    )
    const root = screen.getByTestId('root')
    expect(root).toHaveAttribute('aria-label', 'カウンター')
    expect(root).not.toHaveAttribute('step')
    await press()
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('渡し直した設定で動いた状態を読める', async () => {
    const tree = (step: number) => (
      <PrimitiveRoot primitive={counter} data-testid="root" step={step}>
        <Count />
      </PrimitiveRoot>
    )
    const { rerender } = render(tree(1))
    expect(screen.getByRole('status')).toHaveTextContent('0')
    await press()
    rerender(tree(10))
    await press()
    expect(screen.getByRole('status')).toHaveTextContent('11')
  })

  it('選んだ値が変わらなければ描き直さない', async () => {
    const onRender = vi.fn<(isLarge: boolean) => void>()
    const IsLarge = () => {
      onRender(usePrimitiveState(counter, state => state.count >= 3))
      return null
    }
    render(
      <PrimitiveRoot primitive={counter} data-testid="root" step={1}>
        <IsLarge />
      </PrimitiveRoot>,
    )
    onRender.mockClear()
    await press()
    await press()
    expect(onRender).not.toHaveBeenCalled()
    await press()
    expect(onRender).toHaveBeenLastCalledWith(true)
  })

  it('live のキーは読んでいる部品だけを変わるたびに描き直す', async () => {
    const onCountRender = vi.fn<() => void>()
    const PointerX = () => <p>{usePrimitiveState(counter, state => state.pointerX)}</p>
    const CountWithSpy = () => {
      onCountRender()
      return <output>{usePrimitiveState(counter, state => state.count)}</output>
    }
    render(
      <PrimitiveRoot primitive={counter} data-testid="root" step={1}>
        <PointerX />
        <CountWithSpy />
      </PrimitiveRoot>,
    )
    onCountRender.mockClear()
    for (const clientX of [10, 20]) {
      await act(async () => void fireEvent.pointerMove(screen.getByTestId('root'), { clientX }))
      expect(screen.getByText(clientX)).toBeInTheDocument()
    }
    expect(onCountRender).not.toHaveBeenCalled()
  })

  it('別の primitive の Root を挟んでも外側の状態を読める', async () => {
    const inner = definePrimitive({
      name: 'test-inner',
      state: () => ({ label: '内側' }),
      api: () => ({}),
      slots: slot => ({ root: slot({}) }),
    })
    const Label = () => <p>{usePrimitiveState(inner, state => state.label)}</p>
    render(
      <PrimitiveRoot primitive={counter} data-testid="root" step={1}>
        <PrimitiveRoot primitive={inner}>
          <Count />
          <Label />
        </PrimitiveRoot>
      </PrimitiveRoot>,
    )
    await press()
    expect(screen.getByRole('status')).toHaveTextContent('1')
    expect(screen.getByText('内側')).toBeInTheDocument()
  })

  it('Root の外で読むとエラーになる', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Count />)).toThrow('Root の中で')
    vi.restoreAllMocks()
  })
})
