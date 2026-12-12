import { type ReactNode, useState } from 'react'

import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'

import { type WalkMinimapOptions, WalkMinimapRoot } from '../primitive'
import { DirectionArrow } from './DirectionArrow'

import styles from './FloatingFrame.module.css'

type Props = WalkMinimapOptions & { children: ReactNode }

/** 狭い画面で右下のタグから開く地図の枠 */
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
      </CollapsibleTrigger>
    </WalkMinimapRoot>
  )
}
