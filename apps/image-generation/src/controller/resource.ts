import { Hono } from 'hono'

import { Env } from '../env'
import { requiresApiKey } from './middlewares'

export const resourceApp = new Hono<Env>()
  .delete('/:id', requiresApiKey(), async c => {
    await c.var.UCS.softDelete(c.req.param('id'))
    return c.text('ok', 200)
  })
  .post('/:id/undelete', requiresApiKey(), async c => {
    await c.var.UCS.undelete(c.req.param('id'))
    return c.text('ok', 200)
  })
