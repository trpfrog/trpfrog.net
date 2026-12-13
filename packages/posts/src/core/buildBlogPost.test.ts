import { describe, expect, it } from 'vite-plus/test'

import { buildBlogPost } from './buildBlogPost'

describe('ミニマップのタグ', () => {
  it.each([false, true])('記事と一覧で自動タグが入る (metadataOnly: %s)', metadataOnly => {
    const markdown = '---\ntags: 徒歩\nminimap: enabled\n---\n本文\n'
    const post = buildBlogPost('walk', markdown, { metadataOnly })

    expect(post.minimap).toBe('enabled')
    expect(post.tags).toEqual(['徒歩', 'ミニマップ'])
  })

  it('既にミニマップのタグがある場合は重複させない', () => {
    const markdown = '---\ntags: [ミニマップ, 徒歩]\nminimap: enabled\n---\n本文\n'
    const post = buildBlogPost('walk', markdown)

    expect(post.tags).toEqual(['ミニマップ', '徒歩'])
  })

  it.each(['', 'minimap: disabled\n'])('有効化していない記事に自動タグは入らない (%j)', setting => {
    const markdown = `---\ntags: 徒歩\n${setting}---\n本文\n`
    const post = buildBlogPost('walk', markdown)

    expect(post.tags).toEqual(['徒歩'])
  })
})
