'use client'

import type { ReactNode } from 'react'

import { MantineProvider, createTheme } from '@mantine/core'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'

const theme = createTheme({
  colors: {
    main: [
      '#f5fcea',
      '#ebf6d9',
      '#d6ecb1',
      '#c0e185',
      '#add861',
      '#a1d34a',
      '#9ad03d',
      '#86b82f',
      '#76a326',
      '#638d19',
    ],
  },
  primaryColor: 'lime',
})

// Server Component から描くとブラウザで @mantine/core が 2 つ読まれて Context が分かれる
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MantineProvider theme={theme}>
      <ModalsProvider modalProps={{ centered: true }}>
        <Notifications />
        {children}
      </ModalsProvider>
    </MantineProvider>
  )
}
