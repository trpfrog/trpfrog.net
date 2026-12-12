import { describe, expect, it } from 'vite-plus/test'

import { removeCodeSamples } from './removeCodeSamples.ts'

const lines = (...values: string[]) => values.join('\n')

describe('removeCodeSamples', () => {
  it.each([
    '```',
    '```md',
    '```markdown:example.md',
    '```no-header:md',
    '~~~mdx',
    '```text',
    '```ts:a.ts',
    '```centering:a',
  ])('%s のブロックを消す', opening => {
    const closing = opening.slice(0, 3)
    expect(removeCodeSamples(lines('前', opening, 'コード', closing, '後'))).toBe(lines('前', '後'))
  })

  it.each(['horizontal-images', 'centering'])('%s のブロックの中身は残す', language => {
    expect(removeCodeSamples(lines(`\`\`\`${language}`, '中身', '```'))).toBe('中身')
  })

  it('描画するブロックの中のコードだけを消す', () => {
    expect(
      removeCodeSamples(
        lines('````titled-frame', '前', '```md', 'コード', '```', '後', '````', '外'),
      ),
    ).toBe(lines('前', '後', '外'))
  })

  it('コードの中に書いたブロックの記法では終わらない', () => {
    expect(
      removeCodeSamples(
        lines('````md', '```horizontal-images', 'コード', '```', 'コード', '````', '外'),
      ),
    ).toBe('外')
  })

  it('インラインコードとコメントを消す', () => {
    expect(removeCodeSamples('a `![](/b.jpg)` ``c ` d`` e<!-- f\n g -->h')).toBe('a   eh')
  })

  it('行頭のインラインコードをブロックの始まりとみなさない', () => {
    expect(removeCodeSamples(lines('``` a ``` 前', '```b```', '後'))).toBe(lines(' 前', '', '後'))
  })
})
