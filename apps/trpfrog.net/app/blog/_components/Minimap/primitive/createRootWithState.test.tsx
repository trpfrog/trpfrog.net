import { act, fireEvent, render, screen } from '@testing-library/react'
import { definePrimitive } from '@ui-sdk/core'
import { describe, expect, it, vi } from 'vite-plus/test'

import { createRootWithState } from './createRootWithState'

const counter = definePrimitive({
  name: 'test-counter',
  options: { step: 'value', onPress: 'callback' },
  state: (_options: { step: number; onPress?: () => void }) => ({ count: 0, pressed: 0 }),
  api: ({ store, options }) => ({
    press: () => {
      const { count, pressed } = store.get()
      store.set({ count: count + options().step, pressed: pressed + 1 })
      options().onPress?.()
    },
  }),
  slots: slot => ({ root: slot({ on: { click: (_event, { api }) => api.press() } }) }),
})
const { Root, useRootState } = createRootWithState(counter)

const press = () => act(async () => void fireEvent.click(screen.getByTestId('root')))

describe('createRootWithState', () => {
  it('設定は primitive へ 残りの属性は要素へ渡す', async () => {
    const onPress = vi.fn<() => void>()
    render(<Root data-testid="root" aria-label="カウンター" step={2} onPress={onPress} />)
    const root = screen.getByTestId('root')
    expect(root).toHaveAttribute('aria-label', 'カウンター')
    expect(root).not.toHaveAttribute('step')
    await press()
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('渡し直した設定で動いた状態を読める', async () => {
    const Count = () => <output>{useRootState(state => state.count)}</output>
    const tree = (step: number) => (
      <Root data-testid="root" step={step}>
        <Count />
      </Root>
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
      onRender(useRootState(state => state.count >= 3))
      return null
    }
    render(
      <Root data-testid="root" step={1}>
        <IsLarge />
      </Root>,
    )
    onRender.mockClear()
    await press()
    await press()
    expect(onRender).not.toHaveBeenCalled()
    await press()
    expect(onRender).toHaveBeenLastCalledWith(true)
  })

  it('Root の外で読むとエラーになる', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Count = () => <output>{useRootState(state => state.count)}</output>
    expect(() => render(<Count />)).toThrow('Root の中で')
    vi.restoreAllMocks()
  })
})
