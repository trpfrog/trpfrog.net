import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vite-plus/test'

import { RichEntryButtons } from './EntryButtons'

const post = { slug: 'x' } as never

describe('RichEntryButtons', () => {
  it('renders each entry as one link, not a button inside a link', () => {
    render(<RichEntryButtons post={post} />)
    const expected = [
      ['記事一覧', '/blog'],
      ['訂正依頼', 'https://github.com/TrpFrog/trpfrog.net/issues'],
    ] as const
    for (const [name, href] of expected) {
      const link = screen.getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      expect(link.querySelector('button')).toBeNull()
    }
    expect(screen.queryByRole('button')).toBeNull()

    const tweet = screen.getByRole('link', { name: 'ツイート' })
    expect(tweet).toHaveAttribute('target', '_blank')
    expect(tweet.querySelector('button')).toBeNull()
    const intent = new URL(tweet.getAttribute('href') ?? '')
    expect(intent.origin + intent.pathname).toBe('https://twitter.com/intent/tweet')
    expect(intent.searchParams.get('url')).toBe('https://trpfrog.net/blog/x')
  })
})
