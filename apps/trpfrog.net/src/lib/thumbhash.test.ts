import { rgbaToThumbHash } from 'thumbhash'
import { describe, expect, it } from 'vite-plus/test'

import { thumbHashToBlurDataURL } from './thumbhash'

function encodeSolidColor(r: number, g: number, b: number) {
  const size = 4
  const rgba = new Uint8Array(size * size * 4).map((_, i) => [r, g, b, 255][i % 4])
  return Buffer.from(rgbaToThumbHash(size, size, rgba)).toString('base64url')
}

describe('thumbHashToBlurDataURL', () => {
  it('ThumbHash から PNG の data URL を作る', () => {
    expect(thumbHashToBlurDataURL(encodeSolidColor(80, 160, 80))).toMatch(
      /^data:image\/png;base64,/,
    )
  })

  it.each([undefined, '', '!!'])('%s なら blur なしにする', thumbHash => {
    expect(thumbHashToBlurDataURL(thumbHash)).toBeUndefined()
  })
})
