import { Hono } from 'hono'
import { contextStorage } from 'hono/context-storage'
import { cors } from 'hono/cors'
import { methodNotAllowed } from 'hono/method-not-allowed'
import { prettyJSON } from 'hono/pretty-json'
import { trimTrailingSlash } from 'hono/trailing-slash'

import { Env } from '../env'
import { UseCases } from '../wire'
import { adminSandboxApp } from './admin-sandbox'
import { queryApp } from './query'
import { resourceApp } from './resource'
import { updateApp } from './update'

const apiTrpfrogNetRoutePrefix = '/icongen'

export function createApp(ucs: UseCases) {
  const api = new Hono<Env>()
    .use(contextStorage())
    .use(prettyJSON())
    .use(trimTrailingSlash())
    .use(cors())
    .use(async (c, next) => {
      c.set('UCS', ucs)
      await next()
    })
    .get('/current', async c => {
      const arrayBuffer = await c.var.UCS.currentImage()
      return c.newResponse(arrayBuffer)
    })
    .get('/current/metadata', async c => {
      const data = await c.var.UCS.currentMetadata()
      if (data == null) {
        return c.json({ error: 'No metadata found' }, 404)
      }
      return c.json(data)
    })
    .get('/status', async c => {
      const status = await c.var.UCS.shouldUpdate()
      return c.json(status)
    })
    .route('/update', updateApp)
    .route('/generate', adminSandboxApp)
    .route('/query', queryApp)
    .route('/resource', resourceApp)

  const app = new Hono<Env>()
  app.use(methodNotAllowed({ app }))
  return app.route('/', api).route(apiTrpfrogNetRoutePrefix, api)
}

export type AppType = ReturnType<typeof createApp>
