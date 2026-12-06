import * as v from 'valibot'

import { validateUnknown } from '@trpfrog.net/utils'

export const env = validateUnknown(
  v.object({
    TRPFROG_FUNCTIONS_SECRET: v.string(),
    ADMIN_PASSWORD: v.string(),
    /** trpfrog.net の deploy ワークフローを起動する GitHub token (Actions: write) */
    GITHUB_DEPLOY_TOKEN: v.optional(v.string()),
  }),
  // oxlint-disable-next-line node/no-process-env -- 検証済みの env を作るため、ここでだけ読む
  process.env,
)
