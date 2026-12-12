import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import { articleImageUrl } from '@trpfrog.net/constants'
import type { PostImageLocation } from '@trpfrog.net/posts'

import { thumbHashToBlurDataURL } from '@/lib/thumbhash'

import { WalkMinimapNearestPhoto } from '../primitive/parts'

import styles from './GoogleMapsLink.module.css'

function googleMapsUrl({ lat, lng }: PostImageLocation) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}

export function GoogleMapsLink() {
  return (
    <WalkMinimapNearestPhoto
      target="_blank"
      rel="noreferrer"
      className={styles.google_maps_link}
      render={(props, { location }) => {
        if (!location) return <></>
        const blur = thumbHashToBlurDataURL(location.thumbHash)
        return (
          <a {...props} href={googleMapsUrl(location)}>
            <img
              src={articleImageUrl(location)}
              alt=""
              style={{ backgroundImage: blur ? `url(${blur})` : undefined }}
            />
            <span className={styles.google_maps_label}>Googleマップで表示</span>
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
        )
      }}
    />
  )
}
