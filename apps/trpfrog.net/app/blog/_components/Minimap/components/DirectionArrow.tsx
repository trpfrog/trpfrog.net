import { faLocationArrow } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import { MinimapDirection } from '../primitive'

import styles from './DirectionArrow.module.css'

/** 現在地の写真を撮った向きを指す矢印 */
export function DirectionArrow() {
  return (
    <MinimapDirection className={styles.direction_arrow}>
      <FontAwesomeIcon icon={faLocationArrow} />
    </MinimapDirection>
  )
}
