import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'

import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core'

import './globals.css'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css' // import this after core package styles
import { Providers } from '@/components/Providers'
import { Shell } from '@/components/Shell'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'admin.trpfrog.net',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ja" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} tw:antialiased`}>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  )
}
