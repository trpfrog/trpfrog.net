import { faLocationArrow } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import { WalkMinimapDirection, WalkMinimapDistance } from '../primitive/parts'

import styles from './WalkStatus.module.css'

export function DirectionArrow() {
  return (
    <WalkMinimapDirection className={styles.direction_arrow}>
      <FontAwesomeIcon icon={faLocationArrow} />
    </WalkMinimapDirection>
  )
}

export function WalkedDistance({ className }: { className?: string }) {
  return <WalkMinimapDistance className={className}>{({ walked }) => walked}</WalkMinimapDistance>
}
