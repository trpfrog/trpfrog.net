import { Hono } from 'hono'
import { contextStorage } from 'hono/context-storage'
import { cors } from 'hono/cors'
import { methodNotAllowed } from 'hono/method-not-allowed'
import { prettyJSON } from 'hono/pretty-json'

import { alphaApp } from './alpha-router'
import { Env } from './env'

const root = new Hono<Env>()
root.use(methodNotAllowed({ app: root }))

const app = root.use(cors()).use(prettyJSON()).use(contextStorage()).route('/alpha', alphaApp)

// oxlint-disable-next-line eslint/no-restricted-exports -- Cloudflare Workers は default export のハンドラを呼ぶ
export default app
