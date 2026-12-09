import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'

import { extractPostModule, postModulesPlugin } from './postModulesPlugin'

describe('extractPostModule', () => {
  it('returns null when the post has no post-module block', () => {
    expect(extractPostModule('# title\n\n```ts\nconst a = 1\n```\n')).toBeNull()
  })

  it('returns the body of a post-module block', () => {
    const markdown = 'text\n\n```post-module\nexport const a = 1\n```\n\nafter'
    expect(extractPostModule(markdown)).toBe('export const a = 1')
  })

  it('joins multiple blocks in order', () => {
    const markdown = '```post-module\nconst a = 1\n```\n\n~~~post-module\nexport { a }\n~~~\n'
    expect(extractPostModule(markdown)).toBe('const a = 1\n\nexport { a }')
  })

  it('keeps shorter fences inside a longer fence', () => {
    const markdown = '````post-module\nconst md = `\n```\n`\n````\n'
    expect(extractPostModule(markdown)).toBe('const md = `\n```\n`')
  })

  it('finds blocks nested in lists', () => {
    expect(extractPostModule('- item\n\n  ```post-module\n  const a = 1\n  ```\n')).toBe(
      'const a = 1',
    )
  })

  it('ignores post-module lines inside another code block', () => {
    expect(extractPostModule('````md\n```post-module\nconst a = 1\n```\n````\n')).toBeNull()
  })

  it('ignores blocks with other names', () => {
    expect(extractPostModule('```post-module-example\nconst a = 1\n```\n')).toBeNull()
  })
})

describe('postModulesPlugin', () => {
  let postsDir: string

  beforeEach(() => {
    postsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'post-modules-'))
    fs.writeFileSync(
      path.join(postsDir, 'with-module.md'),
      '```post-module\nexport function hello(props: { name: string }): string {\n  return `Hello, ${props.name}`\n}\n```\n',
    )
    fs.writeFileSync(path.join(postsDir, 'without-module.md'), '# no module\n')
  })

  afterEach(() => {
    fs.rmSync(postsDir, { recursive: true, force: true })
  })

  async function load(id: string) {
    const plugin = postModulesPlugin({ postsDir })
    const context = {
      addWatchFile: () => {},
      error: (message: string) => {
        throw new Error(message)
      },
    }
    const resolveId = plugin.resolveId as (id: string) => string | null
    // テストに要る PluginContext のメソッドだけを渡す
    const loadHook = plugin.load as unknown as (
      this: typeof context,
      id: string,
    ) => Promise<string | { code: string } | null>
    const resolved = resolveId(id)
    if (resolved === null) throw new Error(`${id} was not resolved`)
    const result = await loadHook.call(context, resolved)
    return typeof result === 'string' ? result : result?.code
  }

  it('lists only posts that have a post-module block', async () => {
    const code = await load('virtual:post-modules')
    expect(code).toContain('"with-module": () => import("virtual:post-module/with-module")')
    expect(code).not.toContain('without-module')
  })

  it('compiles the block of a post into JavaScript', async () => {
    const code = await load('virtual:post-module/with-module')
    const mod = await import(`data:text/javascript,${encodeURIComponent(code ?? '')}`)
    expect(mod.hello({ name: 'つまみ' })).toBe('Hello, つまみ')
  })

  it('fails when the post has no post-module block', async () => {
    await expect(load('virtual:post-module/without-module')).rejects.toThrow(
      'has no post-module code block',
    )
  })
})
