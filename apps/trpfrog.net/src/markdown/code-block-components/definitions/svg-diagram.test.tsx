import { render, screen } from '@testing-library/react'
import { expect, it } from 'vite-plus/test'

import { svgDiagramCCBC } from './svg-diagram'

it('図の説明を iframe のタイトルにし、SVG を独立した画像として表示する', async () => {
  const title = 'A から B を通って C に移動する'
  const body = '<text x="20" y="30">A → B → C</text>'
  const diagram = await svgDiagramCCBC.Component({
    markdown: `${title}\n${body}`,
    context: {},
    Render: () => null,
  })
  render(<>{diagram}</>)
  const frame = screen.getByTitle(title)
  expect(frame).toHaveAttribute('sandbox', '')
  const doc = new DOMParser().parseFromString(frame.getAttribute('srcdoc') ?? '', 'text/html')
  const policy = doc.querySelector('meta[http-equiv="Content-Security-Policy"]')
  expect(policy?.getAttribute('content')).toContain("default-src 'none'; img-src data:")
  const src = doc.querySelector('img')?.getAttribute('src') ?? ''
  expect(src).toMatch(/^data:image\/svg\+xml,/)
  expect(decodeURIComponent(src)).toContain(body)
})
