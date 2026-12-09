import { postModules } from 'virtual:post-modules'

import { ErrorFallback } from '@/components/atoms/ErrorFallback'
import { parseYaml } from '@/lib/yaml'

import { CustomCodeBlockComponent } from '../types'

/**
 * 記事専用の関数を TypeScript で定義する
 * 中身は tools/postModulesPlugin.ts がビルド時に組み込むのでここでは描画しない
 * export した関数は props を受け取って Markdown の文字列を返す
 *
 * @example
 * ````md
 * ```post-module
 * export function greeting(props: { name: string }) {
 *   return `<p>Hello, ${props.name}!</p>`
 * }
 * ```
 * ````
 */
export const postModuleCCBC: CustomCodeBlockComponent = {
  Component: () => null,
}

/**
 * post-module の関数を呼んで返った Markdown を描画する
 * `component` に関数名を書き残りの項目は props として渡す
 *
 * @example
 * ````md
 * ```use-component
 * component: greeting
 * name: つまみ
 * ```
 * ````
 */
export const useComponentCCBC: CustomCodeBlockComponent = {
  Component: async ({ markdown, context, Render }) => {
    const slug = context.blog?.slug
    let name = 'unknown'
    try {
      const yaml = parseYaml(markdown)
      if (typeof yaml !== 'object' || yaml === null) {
        throw new Error('use-component expects a YAML mapping')
      }
      const { component, ...props } = yaml as Record<string, unknown>
      name = String(component)
      const load = slug ? postModules[slug] : undefined
      if (!load) {
        throw new Error(`Post "${slug}" has no post-module`)
      }
      const fn = (await load())[name]
      if (typeof fn !== 'function') {
        throw new Error(`Post "${slug}" does not export "${name}"`)
      }
      const rendered: unknown = fn(props)
      if (typeof rendered !== 'string') {
        throw new Error(`"${name}" did not return a string`)
      }
      return <Render markdown={rendered} />
    } catch (e) {
      console.error(e)
      return <ErrorFallback title={`Failed to render "${name}"`} />
    }
  },
}
