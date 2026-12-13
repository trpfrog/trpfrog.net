import { extractImageLocations } from '@trpfrog.net/posts'
import { parseTitleAndBody } from '@trpfrog.net/posts/parser'

import { Details } from '@/components/atoms/Details'

import { CustomCodeBlockComponent } from '../types'

export const detailsCCBC: CustomCodeBlockComponent = {
  Component: async ({ markdown, Render }) => {
    const { title, body } = parseTitleAndBody(markdown)
    const photoKeys = extractImageLocations([body]).map(({ key }) => key)
    return (
      <Details
        summary={title}
        lazy
        // 開くまで写真が描画されないので ミニマップが探せるように key だけ先に渡す
        data-lazy-geo-keys={photoKeys.length > 0 ? photoKeys.join(' ') : undefined}
      >
        <Render markdown={body} />
      </Details>
    )
  },
}
