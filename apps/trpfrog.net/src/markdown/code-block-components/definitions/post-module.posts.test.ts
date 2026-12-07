import fs from 'node:fs'
import path from 'node:path'

import { postModules } from 'virtual:post-modules'
import { describe, expect, it } from 'vite-plus/test'

import { parseYaml } from '@/lib/yaml'

const postsDir = path.resolve(import.meta.dirname, '../../../../../../posts')

const uses = fs
  .readdirSync(postsDir)
  .filter(file => file.endsWith('.md'))
  .flatMap(file => {
    const markdown = fs.readFileSync(path.join(postsDir, file), 'utf-8')
    return [...markdown.matchAll(/^```use-component\n([\s\S]*?)^```/gm)].map((match, i) => ({
      slug: path.basename(file, '.md'),
      index: i,
      yaml: match[1],
    }))
  })

describe.runIf(uses.length > 0)('use-component in posts', () => {
  it.each(uses)('$slug #$index returns a string', async ({ slug, yaml }) => {
    const { component, ...props } = parseYaml(yaml) as Record<string, unknown>
    const mod = await postModules[slug]?.()
    const fn = mod?.[String(component)]
    expect(fn).toBeTypeOf('function')
    expect((fn as (props: unknown) => unknown)(props)).toBeTypeOf('string')
  })
})
