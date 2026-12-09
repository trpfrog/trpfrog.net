import * as v from 'valibot'

import { validateUnknown } from '@trpfrog.net/utils'

export const env = validateUnknown(
  v.object({
    R2_ACCOUNT_ID: v.pipe(v.string(), v.nonEmpty()),
    R2_ACCESS_KEY_ID: v.pipe(v.string(), v.nonEmpty()),
    R2_SECRET_ACCESS_KEY: v.pipe(v.string(), v.nonEmpty()),
    R2_BUCKET: v.optional(v.pipe(v.string(), v.nonEmpty()), 'trpfrog-media'),
    OPENAI_API_KEY: v.pipe(v.string(), v.nonEmpty()),
  }),
  // oxlint-disable-next-line node/no-process-env -- 検証済みの env を作るため、ここでだけ読む
  process.env,
)
