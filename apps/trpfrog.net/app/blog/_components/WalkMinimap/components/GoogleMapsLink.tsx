import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import type { PostImageLocation } from '@trpfrog.net/posts'

import { WalkMinimapNearestPhoto } from '../primitive'
import { PhotoThumbnail } from './PhotoThumbnail'

import styles from './GoogleMapsLink.module.css'

function googleMapsUrl({ lat, lng }: PostImageLocation) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}

/** 現在地に一番近い写真の撮影地点を Google マップで開くリンク */
export function GoogleMapsLink() {
  return (
    <WalkMinimapNearestPhoto
      target="_blank"
      rel="noreferrer"
      className={styles.google_maps_link}
      render={(props, { location }) => {
        if (!location) return <></>
        return (
          <a {...props} href={googleMapsUrl(location)}>
            <PhotoThumbnail photo={location} />
            <span className={styles.google_maps_label}>Googleマップで表示</span>
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
        )
      }}
    />
  )
}
