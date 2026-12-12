import type { ReactNode } from 'react'

import { Block } from '@/components/molecules/Block'

import { WalkMinimapRoot } from '../primitive/parts'
import type { WalkMinimapOptions } from '../primitive/walk-minimap'
import { DirectionArrow, WalkedDistance } from './WalkStatus'

import styles from './SidebarFrame.module.css'

type Props = WalkMinimapOptions & { children: ReactNode }

export function SidebarFrame({ children, ...options }: Props) {
  return (
    <WalkMinimapRoot
      {...options}
      className={styles.sidebar}
      aria-label="撮影地点の地図"
      render={<Block />}
    >
      <header className={styles.heading}>
        <DirectionArrow />
        <span>徒歩ルート</span>
        <WalkedDistance className={styles.distance} />
      </header>
      {children}
    </WalkMinimapRoot>
  )
}
