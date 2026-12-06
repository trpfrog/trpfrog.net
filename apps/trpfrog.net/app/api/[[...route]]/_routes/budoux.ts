import { sValidator } from '@hono/standard-validator'
import { Hono } from 'hono'
import * as v from 'valibot'

import { env } from '@/env/server'
import { splitIntoPhrases } from '@/lib/budoux'

export const app = new Hono().post(
  '/',
  sValidator(
    'header',
    v.object({
      'x-api-key': v.string(),
    }),
  ),
  sValidator(
    'json',
    v.object({
      text: v.string(),
    }),
  ),
  async c => {
    const { 'x-api-key': apiKey } = c.req.valid('header')
    if (apiKey !== env.TRPFROG_ADMIN_KEY) {
      return c.text('Unauthorized', 401)
    }
    const { text } = c.req.valid('json')
    return c.json(splitIntoPhrases(text) satisfies string[])
  },
)
