import fs from 'node:fs'
import path from 'node:path'

import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { transformWithOxc, type Plugin } from 'vite-plus'

const INDEX_ID = 'virtual:post-modules'
const MODULE_ID_PREFIX = 'virtual:post-module/'
const RESOLVED_INDEX_ID = `\0${INDEX_ID}`
const RESOLVED_MODULE_ID_PREFIX = `\0${MODULE_ID_PREFIX}`

// RenderMarkdown と同じ構文拡張を使う
const markdownParser = unified().use(remarkParse).use(remarkGfm).use(remarkMath)

type MarkdownNode = {
  type: string
  lang?: string | null
  value?: string
  children?: MarkdownNode[]
}

/**
 * 記事から `post-module` ブロックの中身を取り出す
 * 複数あれば順につなげてひとつもなければ null を返す
 */
export function extractPostModule(markdown: string): string | null {
  if (!markdown.includes('post-module')) return null
  const bodies: string[] = []
  const walk = (node: MarkdownNode) => {
    if (node.type === 'code' && node.lang === 'post-module') bodies.push(node.value ?? '')
    node.children?.forEach(walk)
  }
  walk(markdownParser.parse(markdown) as MarkdownNode)
  return bodies.length > 0 ? bodies.join('\n\n') : null
}

/**
 * 記事の `post-module` ブロックをビルド時に TS モジュールとして組み込む
 * Workers は new Function を禁止しているので実行時には評価できない
 *
 * `virtual:post-modules` は slug ごとにそのモジュールを読み込む関数を export する
 */
export function postModulesPlugin(options: { postsDir: string }): Plugin {
  const postsDir = path.resolve(options.postsDir)

  const postPath = (slug: string) => path.join(postsDir, `${slug}.md`)

  const slugOf = (file: string): string | null => {
    const relative = path.relative(postsDir, file)
    if (path.dirname(relative) !== '.' || path.extname(relative) !== '.md') return null
    return path.basename(relative, '.md')
  }

  return {
    name: 'trpfrog:post-modules',

    resolveId(id) {
      if (id === INDEX_ID) return RESOLVED_INDEX_ID
      if (id.startsWith(MODULE_ID_PREFIX) && !id.slice(MODULE_ID_PREFIX.length).includes('/')) {
        return `\0${id}`
      }
      return null
    },

    async load(id) {
      if (id === RESOLVED_INDEX_ID) {
        const slugs = fs
          .readdirSync(postsDir)
          .filter(file => file.endsWith('.md'))
          .map(file => path.basename(file, '.md'))
          .filter(slug => extractPostModule(fs.readFileSync(postPath(slug), 'utf-8')) !== null)
          .sort()
        const entries = slugs.map(
          slug =>
            `  ${JSON.stringify(slug)}: () => import(${JSON.stringify(`${MODULE_ID_PREFIX}${slug}`)}),`,
        )
        return `export const postModules = {\n${entries.join('\n')}\n}\n`
      }

      if (id.startsWith(RESOLVED_MODULE_ID_PREFIX)) {
        const slug = id.slice(RESOLVED_MODULE_ID_PREFIX.length)
        const file = postPath(slug)
        this.addWatchFile(file)
        const code = extractPostModule(fs.readFileSync(file, 'utf-8'))
        if (code === null) {
          this.error(`${file} has no post-module code block`)
        }
        // \0 付きの ID は Vite の TS 変換を通らないのでここで JS にする
        const result = await transformWithOxc(code, `${file}.post-module.ts`)
        return { code: result.code, map: result.map }
      }

      return null
    },

    configureServer(server) {
      // posts/ はアプリの外にあるので dev サーバーの監視対象に足す
      server.watcher.add(postsDir)
    },

    hotUpdate({ file }) {
      const slug = slugOf(file)
      if (slug === null) return
      const graph = this.environment.moduleGraph
      for (const id of [RESOLVED_INDEX_ID, `${RESOLVED_MODULE_ID_PREFIX}${slug}`]) {
        const mod = graph.getModuleById(id)
        if (mod) graph.invalidateModule(mod)
      }
    },
  }
}
