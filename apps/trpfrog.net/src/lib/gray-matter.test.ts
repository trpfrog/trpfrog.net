import fs from 'node:fs'
import path from 'node:path'

import grayMatter from 'gray-matter'
import { describe, expect, it } from 'vite-plus/test'

import matter from './gray-matter'

const postsDir = path.resolve(import.meta.dirname, '../../../../posts')
const posts = fs
  .readdirSync(postsDir)
  .filter(name => name.endsWith('.md'))
  .map((name): [string, string] => [name, fs.readFileSync(path.join(postsDir, name), 'utf8')])

const edgeCases: Record<string, string> = {
  'no front matter': '# Title\n\nbody',
  'empty front matter': '---\n---\nbody',
  'comment-only front matter': '---\n# comment\n---\nbody',
  'unclosed front matter': '---\ntitle: a\n',
  'four dashes': '----\ntitle: a\n----\nbody',
  'CRLF after the closing delimiter': '---\ntitle: a\n---\r\nbody',
  BOM: '﻿---\ntitle: a\n---\nbody',
  'unquoted date': '---\ndate: 2024-12-22\ntags: [a, b]\n---\n\nbody\n',
}

// gray-matter は同じ文字列の結果をキャッシュして使い回すので、比べる値だけを取り出す
function pick(file: { data: unknown; content: string }) {
  return { data: file.data, content: file.content }
}

describe('gray-matter replacement', () => {
  it('reads the posts in the repository', () => {
    expect(posts.length).toBeGreaterThan(0)
  })

  it.each([...posts, ...Object.entries(edgeCases)])('parses %s like gray-matter', (_, text) => {
    expect(pick(matter(text))).toEqual(pick(grayMatter(text)))
  })

  it.each([
    ['content and data', 'body', { title: 'a', tags: ['x', 'y'] }],
    ['content ending with a newline', 'body\n', { title: 'a' }],
    ['empty data', 'body', {}],
  ])('stringifies %s like gray-matter', (_, content, data) => {
    expect(matter.stringify(content, data)).toBe(grayMatter.stringify(content, data))
  })
})
