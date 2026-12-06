import { Hono } from 'hono'
import { trimTrailingSlash } from 'hono/trailing-slash'
import { handle } from 'hono/vercel'

import { app as budouxRouter } from './_routes/budoux'

const app = new Hono().use(trimTrailingSlash()).basePath('/api').route('/budoux', budouxRouter)

export type AppType = typeof app

export const GET = handle(app)
export const POST = handle(app)
