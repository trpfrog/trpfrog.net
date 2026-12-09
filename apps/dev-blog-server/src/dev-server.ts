import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { methodNotAllowed } from 'hono/method-not-allowed'
import { prettyJSON } from 'hono/pretty-json'

import { services } from '@trpfrog.net/constants'

import { route as createTweetBlockRoute } from './routes/create-tweet-block'
import { route as editRoute } from './routes/edit'
import { route as generateAltTextRoute } from './routes/generate-alt-text'
import { ssgAssetsRoute } from './routes/ssg-assets'
import { route as uploadImageRoute } from './routes/upload-image'
import { route as watchPostRoute } from './routes/watch-post'

const root = new Hono()
root.use(logger())
root.use(methodNotAllowed({ app: root }))

export const app = root
  .use(prettyJSON())
  .use(cors({ origin: services.website.development ?? [] }))
  .get('/health', c => c.text('OK'))
  .route('/edit', editRoute)
  .route('/create_tweet_block', createTweetBlockRoute)
  .route('/upload_image', uploadImageRoute)
  .route('/generate_alt_text', generateAltTextRoute)
  .route('/ssg_assets', ssgAssetsRoute)

// Hono RPC に含めないように method chain から外す
app.route('/watch-post', watchPostRoute)

// port は指定しない。Bun が portless の渡す PORT を読む
// oxlint-disable-next-line eslint/no-restricted-exports -- Bun はサーバーの設定を default export から読む
export default {
  fetch: app.fetch,
  idleTimeout: 60,
}
