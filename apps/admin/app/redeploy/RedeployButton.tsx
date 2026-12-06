'use client'

import { Button, Text } from '@mantine/core'

const DEPLOY_WORKFLOW_URL =
  'https://github.com/trpfrog/trpfrog.net/actions/workflows/deploy-trpfrog-net.yml'

/** GitHub Actions の deploy ワークフローの画面を開く。そこで Run workflow を押して再デプロイする */
export function RedeployButton() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button component="a" href={DEPLOY_WORKFLOW_URL} target="_blank" rel="noreferrer" color="red">
        Redeploy trpfrog.net
      </Button>
      <Text size="sm">開いた画面で Run workflow を押してください</Text>
    </div>
  )
}
