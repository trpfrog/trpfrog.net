import { S3Client } from 'bun'

import { env } from '../../env'

const bucket = new S3Client({
  accessKeyId: env.R2_ACCESS_KEY_ID,
  secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  bucket: env.R2_BUCKET,
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
})

export async function uploadToR2(key: string, body: Uint8Array, contentType: string) {
  await bucket.write(key, body, { type: contentType })
}
