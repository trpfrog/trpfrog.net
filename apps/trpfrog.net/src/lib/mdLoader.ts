import { StandardSchemaV1 } from '@standard-schema/spec'

import { parseFrontMatter } from '@trpfrog.net/posts'
import { validateUnknown } from '@trpfrog.net/utils'

export type MarkdownWithFrontmatter<T> = {
  filename: string
  metadata: T
  content: string
}

/**
 * `import.meta.glob('./contents/*.md', { query: '?raw', import: 'default', eager: true })`
 * で取り込んだ Markdown を、frontmatter を検証して日付の新しい順に並べる。
 * ファイルはビルド時にバンドルするので、実行時にファイルシステムを読まない。
 */
export function parseMarkdowns<S extends StandardSchemaV1<unknown, { date: Date }>>(
  sources: Record<string, string>,
  schema: S,
): MarkdownWithFrontmatter<StandardSchemaV1.InferOutput<S>>[] {
  return Object.entries(sources)
    .map(([filePath, source]) => {
      const { attrs, body } = parseFrontMatter(source)
      return {
        filename: filePath.split('/').at(-1) ?? filePath,
        metadata: validateUnknown(schema, attrs),
        content: body,
      }
    })
    .sort((a, b) => (a.metadata.date < b.metadata.date ? 1 : -1))
}
