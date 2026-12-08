import { NextResponse } from 'next/server'

import { handle } from '@hono/vercel'
import { Hono } from 'hono'
import { basicAuth } from 'hono/basic-auth'

import { env } from '@/server-env'

const app = new Hono()
  .use(
    basicAuth({
      // void/env はリクエストの処理中にしか読めないので、検証のたびに読む
      verifyUser: (username, password) => username === 'admin' && password === env.ADMIN_PASSWORD,
    }),
  )
  // NextResponse.next() を返すことで Next.js のルーティングを継続
  .all('*', () => NextResponse.next())

export default handle(app)
