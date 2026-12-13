import type { ReactNode } from 'react'

import { createParts } from '@ui-sdk/react/primitive'

import { resizableBox } from './resizable-box'

import styles from './index.module.css'

const { Root, Box, Handle } = createParts(resizableBox, { root: 'div', box: 'div', handle: 'div' })

/** 箱の大きさを覚えておく範囲 中の箱を消して出し直しても大きさが残る */
export const ResizableBoxRoot = Root

/** 画面の右下に付く箱 上と左の縁と その角をつかんで大きさを変える */
export function BottomRightResizableBox({
  className,
  handleLabel,
  children,
}: {
  className: string
  handleLabel: string
  children: ReactNode
}) {
  return (
    <Box className={`${styles.box} ${className}`}>
      {children}
      <Handle value="n" className={styles.top} aria-hidden />
      <Handle value="w" className={styles.left} aria-hidden />
      {/* キーボードでは角だけで幅も高さも変えられる */}
      <Handle
        value="nw"
        className={styles.corner}
        render={<button type="button" aria-label={handleLabel} />}
      >
        {/* 箱の角の丸みに沿った弧 */}
        <svg viewBox="0 0 20 20" aria-hidden>
          <path d="M1.5 18 V13.5 A12 12 0 0 1 13.5 1.5 H18" />
        </svg>
      </Handle>
    </Box>
  )
}
