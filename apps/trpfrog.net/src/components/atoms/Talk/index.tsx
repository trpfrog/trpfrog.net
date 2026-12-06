import * as React from 'react'

import styles from './index.module.css'

type ConversationProps = React.ComponentPropsWithoutRef<'div'>

export function Talk(props: ConversationProps) {
  const { className = '', children, ...rest } = props
  return (
    <div className={`${styles.grid} ${className}`} {...rest}>
      {children}
    </div>
  )
}

type ConversationItemProps = React.ComponentPropsWithoutRef<'div'> & {
  speaker: string
  outOfComment?: React.ReactNode
}

export const TalkItem = React.memo(function Item(props: ConversationItemProps) {
  const { speaker, outOfComment, className = '', children, ...rest } = props
  return (
    <>
      <div className={styles.name_wrapper}>
        {speaker && <span className={styles.name}>{speaker}</span>}
      </div>
      <div className={styles.value_wrapper}>
        <div className={`${styles.value} ${className}`} {...rest}>
          {children ?? <>&nbsp;</>}
        </div>
        {outOfComment && <span className={styles.out_of_comment}>{outOfComment}</span>}
      </div>
    </>
  )
})
