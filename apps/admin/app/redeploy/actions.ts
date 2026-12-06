'use server'

import { env } from '@/server-env'

import { REPOSITORY, WORKFLOW } from './workflow'

/**
 * trpfrog.net の deploy ワークフローを main で起動する。
 * 記事やページはビルド時に描画するので、サイトの内容は再デプロイで更新する。
 */
export async function redeployWebsite(): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!env.GITHUB_DEPLOY_TOKEN) {
    return { ok: false, message: 'GITHUB_DEPLOY_TOKEN が設定されていません' }
  }
  const res = await fetch(
    `https://api.github.com/repos/${REPOSITORY}/actions/workflows/${WORKFLOW}/dispatches`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${env.GITHUB_DEPLOY_TOKEN}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ref: 'main' }),
    },
  )
  if (!res.ok) {
    return { ok: false, message: `GitHub API が ${res.status} を返しました` }
  }
  return { ok: true }
}
