import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vite-plus/test'

import { Image } from './Image'

vi.mock('@/components/utils/MediaImage', () => ({
  MediaImage: ({ alt, style, onLoad }: React.ComponentProps<'img'>) => (
    <img alt={alt} style={style} onLoad={onLoad} />
  ),
}))

describe('Image placeholder', () => {
  const thumbHash = 'sdgFFIKAeYaWh6eDZ3ZvTAloKQ'

  it('ThumbHash を読み込みが終わるまで背景に敷く', () => {
    render(<Image src="blog/a.jpg" alt="写真" width={1000} height={500} thumbHash={thumbHash} />)
    const image = screen.getByAltText('写真')
    expect(image.style.backgroundImage).toMatch(/^url\("?data:image\/png/)

    fireEvent.load(image)
    expect(image.style.backgroundImage).toBe('')
  })

  it('ThumbHash がなければ背景を敷かない', () => {
    render(<Image src="blog/a.jpg" alt="写真" width={1000} height={500} />)
    expect(screen.getByAltText('写真').style.backgroundImage).toBe('')
  })
})

describe('Image spoiler', () => {
  it('has no spoiler button by default', () => {
    render(<Image src="/a.png" alt="写真" width={1000} height={500} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('reveals and hides the image when its spoiler button is pressed', async () => {
    render(<Image src="/a.png" alt="写真" width={1000} height={500} withSpoiler />)
    const button = screen.getByRole('button', { name: '画像を表示する' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button.parentElement).not.toHaveAttribute('data-revealed')

    await act(async () => {
      button.click()
    })
    expect(screen.getByRole('button', { name: '画像を隠す' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(button.parentElement).toHaveAttribute('data-revealed')

    await act(async () => {
      button.click()
    })
    expect(screen.getByRole('button', { name: '画像を表示する' })).toBeInTheDocument()
  })
})
