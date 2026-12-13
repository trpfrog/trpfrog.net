'use client'

import { useEffect, useEffectEvent, useRef } from 'react'

import type { Map as LeafletMap } from 'leaflet'

import 'leaflet/dist/leaflet.css'

import { mediaImageUrl } from '@trpfrog.net/constants'
import type { PostImageLocation, PostPhotoLocations } from '@trpfrog.net/posts'

const POPUP_WIDTH = 220

const blogPostPath = (slug: string, page: number) =>
  page === 1 ? `/blog/${slug}` : `/blog/${slug}/${page}`

/** 点を押したときに出す写真と記事へのリンク Leaflet に渡すので DOM で作る */
function popupContent(
  post: PostPhotoLocations,
  location: PostImageLocation,
  websiteOrigin: string,
) {
  const root = document.createElement('div')
  root.style.width = `${POPUP_WIDTH}px`

  const image = document.createElement('img')
  // 高精細な画面でもぼやけないように 2 倍の大きさで読み込む
  image.src = mediaImageUrl(location.key, { width: POPUP_WIDTH * 2 })
  image.alt = ''
  image.style.cssText = 'display:block;width:100%;border-radius:4px;margin-bottom:6px'

  const link = document.createElement('a')
  link.href = `${websiteOrigin}${blogPostPath(post.slug, location.page)}`
  link.target = '_blank'
  link.rel = 'noreferrer'
  link.textContent = post.title

  const coordinates = document.createElement('div')
  coordinates.textContent = `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`

  root.append(image, link, coordinates)
  return root
}

/** 全記事の撮影地点を 1 枚の地図に並べる */
export function PhotoMap({
  posts,
  websiteOrigin,
}: {
  posts: PostPhotoLocations[]
  websiteOrigin: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const createPopup = useEffectEvent((post: PostPhotoLocations, location: PostImageLocation) =>
    popupContent(post, location, websiteOrigin),
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let map: LeafletMap | undefined
    let cancelled = false

    // Leaflet は読み込んだ時点で window を触るのでブラウザでだけ読む
    void import('leaflet').then(({ default: L }) => {
      if (cancelled) return
      // 点が多いので 1 つずつ DOM にせず Canvas に描く
      map = L.map(container, { preferCanvas: true })
      L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
        attribution:
          '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">地理院タイル</a>',
        maxZoom: 18,
      }).addTo(map)

      const markers = posts.flatMap(post =>
        post.locations.map(location =>
          L.circleMarker([location.lat, location.lng], {
            radius: 5,
            color: 'white',
            weight: 1,
            fillColor: '#e8590c',
            fillOpacity: 0.9,
            // 写真の読み込みを増やさないように開いたときに中身を作る
          }).bindPopup(() => createPopup(post, location)),
        ),
      )
      const group = L.featureGroup(markers).addTo(map)
      if (markers.length > 0) {
        // すべての点が収まるように合わせる
        map.fitBounds(group.getBounds(), { padding: [20, 20] })
      } else {
        // 点がなければ東京を映す
        map.setView([35.68, 139.76], 10)
      }
    })

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [posts])

  return <div ref={containerRef} style={{ height: '75vh', borderRadius: 8 }} />
}
