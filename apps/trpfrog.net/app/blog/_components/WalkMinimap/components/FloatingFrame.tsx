import { type ReactNode, useState } from 'react'

import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'

import { WalkMinimapRoot } from '../primitive/parts'
import type { WalkMinimapOptions } from '../primitive/walk-minimap'
import { DirectionArrow, WalkedDistance } from './WalkStatus'

import styles from './FloatingFrame.module.css'

type Props = WalkMinimapOptions & { children: ReactNode }

export function FloatingFrame({ children, ...options }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <WalkMinimapRoot
      {...options}
      className={styles.floating}
      render={<Collapsible open={open} onOpenChange={setOpen} />}
    >
      <CollapsiblePanel className={styles.floating_panel}>{children}</CollapsiblePanel>
      <CollapsibleTrigger
        className={styles.tag}
        aria-label={open ? '撮影地点の地図を閉じる' : '撮影地点の地図を開く'}
      >
        {open ? <FontAwesomeIcon icon={faXmark} /> : <DirectionArrow />}
        <WalkedDistance />
      </CollapsibleTrigger>
    </WalkMinimapRoot>
  )
}
