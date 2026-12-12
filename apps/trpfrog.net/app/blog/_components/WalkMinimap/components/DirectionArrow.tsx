import { faLocationArrow } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import { WalkMinimapDirection } from '../primitive'

import styles from './DirectionArrow.module.css'

export function DirectionArrow() {
  return (
    <WalkMinimapDirection className={styles.direction_arrow}>
      <FontAwesomeIcon icon={faLocationArrow} />
    </WalkMinimapDirection>
  )
}
