import { type ReactNode, useRef, useState } from 'react'

import { faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'

import { type WalkMinimapOptions, WalkMinimapRoot } from '../primitive'
import { DirectionArrow } from './DirectionArrow'
import { BottomRightResizableBox, ResizableBoxRoot } from './ResizableBox'

import styles from './FloatingFrame.module.css'

type Props = WalkMinimapOptions & { children: ReactNode }

/** 狭い画面で右下のタグから開く地図の枠 開くとタグを押し上げて画面の隅に付く */
export function FloatingFrame({ children, onPhotoSelect, ...options }: Props) {
  const [open, setOpen] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)
  return (
    <WalkMinimapRoot
      {...options}
      onPhotoSelect={(photo, details) => {
        onPhotoSelect?.(photo, details)
        // 選んだ写真は画面の中央に出る 地図の裏になるなら閉じて見せる
        if (mapRef.current && coversScreenCenter(mapRef.current)) setOpen(false)
      }}
      // 下に隠れるトップへ戻るボタンを操作できないようにする
      data-covers-page-corner={open || undefined}
      className={styles.floating}
      render={<Collapsible open={open} onOpenChange={setOpen} render={<ResizableBoxRoot />} />}
    >
      <CollapsibleTrigger
        className={styles.tag}
        aria-label={open ? '撮影地点の地図を閉じる' : '撮影地点の地図を開く'}
      >
        {open ? <FontAwesomeIcon icon={faXmark} /> : <DirectionArrow />}
      </CollapsibleTrigger>
      <CollapsiblePanel className={styles.panel}>
        <BottomRightResizableBox
          className={styles.box}
          handleLabel="地図の大きさを矢印キーで変える"
        >
          <div ref={mapRef} className={styles.map}>
            {children}
          </div>
        </BottomRightResizableBox>
      </CollapsiblePanel>
    </WalkMinimapRoot>
  )
}

function coversScreenCenter(el: HTMLElement) {
  const { left, right, top, bottom } = el.getBoundingClientRect()
  const x = window.innerWidth / 2
  const y = window.innerHeight / 2
  return left <= x && x <= right && top <= y && y <= bottom
}
