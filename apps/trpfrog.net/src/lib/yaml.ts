import { parse } from '@std/yaml'

/** YAML を読む。日付などは変換せず文字列のまま返す */
export function parseYaml(text: string): unknown {
  return parse(text, { schema: 'core' })
}
