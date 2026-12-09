import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vite-plus/test'

import { useComponentCCBC } from './post-module'

vi.mock('virtual:post-modules', () => ({
  postModules: {
    'test-post': async () => ({
      greeting: (props: { name: string }) => `Hello, ${props.name}`,
      notString: () => 1,
    }),
  },
}))

async function renderUseComponent(markdown: string, slug = 'test-post') {
  const element = await useComponentCCBC.Component({
    markdown,
    context: { blog: { slug } as never },
    Render: ({ markdown }) => <p>{markdown}</p>,
  })
  render(<>{element}</>)
}

describe('useComponentCCBC', () => {
  it('renders the string returned by the exported function', async () => {
    await renderUseComponent('component: greeting\nname: つまみ')
    expect(screen.getByText('Hello, つまみ')).toBeInTheDocument()
  })

  it.each([
    ['the function is not exported', 'component: missing', 'test-post'],
    ['the function does not return a string', 'component: notString', 'test-post'],
    ['the post has no post-module', 'component: greeting', 'other-post'],
    ['the block is empty', '', 'test-post'],
    ['the YAML is broken', 'component: [', 'test-post'],
  ])('shows an error when %s', async (_, markdown, slug) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await renderUseComponent(markdown, slug)
    expect(screen.getByText(/^Failed to render/)).toBeInTheDocument()
  })
})
