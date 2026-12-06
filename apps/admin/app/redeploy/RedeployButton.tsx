'use client'

import { useState } from 'react'

import { Anchor, Button, Text } from '@mantine/core'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'
import { match } from 'ts-pattern'

import { redeployWebsite } from './actions'
import { DEPLOY_RUNS_URL } from './workflow'

export function RedeployButton() {
  const [status, setStatus] = useState<'idle' | 'requesting' | 'requested'>('idle')

  const handleClick = () => {
    modals.openConfirmModal({
      title: 'trpfrog.net を再デプロイしますか？',
      children: (
        <Text size="sm">
          GitHub Actions でビルドし直し、記事や日付を最新にします。数分かかります。
        </Text>
      ),
      labels: { confirm: 'Redeploy', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        setStatus('requesting')
        const result = await redeployWebsite().catch((e: unknown) => ({
          ok: false as const,
          message: e instanceof Error ? e.message : String(e),
        }))
        if (result.ok) {
          setStatus('requested')
          return
        }
        notifications.show({
          color: 'red',
          title: '再デプロイを開始できませんでした',
          message: result.message,
        })
        setStatus('idle')
      },
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button
        onClick={handleClick}
        disabled={status !== 'idle'}
        color={status === 'requested' ? 'teal' : 'red'}
      >
        {match(status)
          .with('idle', () => 'Redeploy trpfrog.net')
          .with('requesting', () => 'Requesting...')
          .with('requested', () => 'Requested!')
          .exhaustive()}
      </Button>
      <Anchor href={DEPLOY_RUNS_URL} target="_blank" rel="noreferrer" size="sm">
        GitHub Actions で進み具合を見る
      </Anchor>
    </div>
  )
}
