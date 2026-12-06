import { describe, expect, it } from 'vite-plus/test'

import { parseFrontMatter, stringifyFrontMatter } from './frontMatter.ts'

describe('parseFrontMatter', () => {
  it('splits YAML front matter from the body', () => {
    expect(parseFrontMatter('---\ntitle: Hello\ndate: 2024-06-23\n---\n# Body\n')).toEqual({
      attrs: { title: 'Hello', date: new Date('2024-06-23') },
      body: '# Body\n',
    })
  })

  it('treats text without front matter as the body', () => {
    expect(parseFrontMatter('# Body\n')).toEqual({ attrs: {}, body: '# Body\n' })
  })
})

describe('stringifyFrontMatter', () => {
  it('round-trips through parseFrontMatter', () => {
    const attrs = {
      title: 'Hello, world',
      tags: ['a', 'b'],
      thumbnail: `https://example.com/${'x'.repeat(100)}`,
    }
    const markdown = stringifyFrontMatter('# Body', attrs)
    expect(markdown.endsWith('# Body\n')).toBe(true)
    expect(parseFrontMatter(markdown)).toEqual({ attrs, body: '# Body\n' })
  })

  it('leaves out undefined values and does not fold long values', () => {
    const markdown = stringifyFrontMatter('', { title: 'a', page: undefined, url: 'x'.repeat(120) })
    expect(markdown).toBe(`---\ntitle: a\nurl: ${'x'.repeat(120)}\n---\n\n`)
  })
})
