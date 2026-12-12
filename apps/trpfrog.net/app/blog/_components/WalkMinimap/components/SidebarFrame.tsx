import type { ReactNode } from 'react'

import { Block } from '@/components/molecules/Block'

import { type WalkMinimapOptions, WalkMinimapRoot } from '../primitive'
import { DirectionArrow } from './DirectionArrow'

import styles from './SidebarFrame.module.css'

type Props = WalkMinimapOptions & { children: ReactNode }

/** 広い画面で記事のサイドバーに置く地図の枠 */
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
      </header>
      <div className={styles.map}>{children}</div>
    </WalkMinimapRoot>
  )
}
