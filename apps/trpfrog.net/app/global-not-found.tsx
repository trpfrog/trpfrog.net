import '@/styles/variables.css'
import './globals.css'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Favicon } from '@/components/head/Favicon'
import { SITE_NAME } from '@/lib/constants'

export const metadata: Metadata = {
  title: `404 Not Found - ${SITE_NAME}`,
}

/** ボットが大量に送る存在しない URL 用に layout とフォントを使わず描画する */
export default function GlobalNotFound() {
  return (
    <html lang="ja">
      <head>
        <Favicon />
      </head>
      <body className="tw:grid tw:min-h-screen tw:place-items-center tw:bg-body-color tw:text-center tw:text-text-color">
        <main>
          <h1>
            <div style={{ fontSize: '3em', color: 'var(--header-color)' }}>404</div>
            <div>Not Found</div>
          </h1>
          <p>このページは存在しません。</p>
          <p>
            <Link href="/">トップページに戻る</Link>
          </p>
        </main>
      </body>
    </html>
  )
}
