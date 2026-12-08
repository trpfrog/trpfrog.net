import { env } from 'hono/adapter'
import { defineMiddleware } from 'hono/handler'
import { HTTPException } from 'hono/http-exception'
import { timingSafeEqual } from 'hono/utils/buffer'

import type { Env } from '../env'

export function requiresApiKey() {
  return defineMiddleware<Env, string, { in: { header: { 'x-api-key': string } } }>(
    async (c, next) => {
      const { TRPFROG_FUNCTIONS_SECRET } = env(c)
      const requestedApiKey = c.req.header('x-api-key') ?? ''

      if (
        TRPFROG_FUNCTIONS_SECRET &&
        !(await timingSafeEqual(TRPFROG_FUNCTIONS_SECRET, requestedApiKey))
      ) {
        throw new HTTPException(401)
      }
      await next()
    },
  )
}
