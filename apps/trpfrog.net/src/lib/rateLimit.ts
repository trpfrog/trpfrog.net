import { env } from 'cloudflare:workers'

type RateLimiter = {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

/**
 * Workers の Rate Limiting binding で、キーごとのリクエスト数を数える。
 * 上限は void.config.ts の `ratelimits` で決める。カウントは Cloudflare 側で共有されるので、
 * Worker のインスタンスが入れ替わっても効く。binding がない環境 (テストなど) では制限しない。
 */
export async function isRateLimited(binding: string, key: string): Promise<boolean> {
  const limiter = (env as Record<string, RateLimiter | undefined>)[binding]
  if (!limiter) {
    console.warn(`Rate limiting binding ${binding} is not configured`)
    return false
  }
  const { success } = await limiter.limit({ key })
  return !success
}
