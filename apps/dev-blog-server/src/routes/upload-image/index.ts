import { sValidator } from '@hono/standard-validator'
import { Hono } from 'hono'
import * as v from 'valibot'

import { formatArticleImageSrc } from '@trpfrog.net/posts'
import { StringifiedBooleanSchema } from '@trpfrog.net/utils/valibot'

import { toPublishableImage } from '../../lib/publishable-image'
import { readShootingLocation } from '../../lib/shooting-location'
import { describeImage, UnsupportedImageFormatError } from './describe-image'
import { uploadToR2 } from './upload-to-r2'

export const route = new Hono().post(
  '/',
  sValidator('form', v.object({ image: v.file(), includeLocation: StringifiedBooleanSchema })),
  async c => {
    const { image, includeLocation } = c.req.valid('form')
    try {
      const original = new Uint8Array(await image.arrayBuffer())
      // 公開する画像からは位置情報が消えるので 元の画像から読む
      const [body, location] = await Promise.all([
        toPublishableImage(original),
        includeLocation ? readShootingLocation(original) : undefined,
      ])
      const described = await describeImage(body)
      await uploadToR2(described.key, body, described.contentType)
      return c.json({ path: formatArticleImageSrc({ ...described, location }) }, 200)
    } catch (error) {
      if (error instanceof UnsupportedImageFormatError) {
        return c.json({ error: error.message }, 400)
      }
      console.error(error)
      return c.json({ error: 'Internal Server Error' }, 500)
    }
  },
)
