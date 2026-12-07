import { NextRequest, NextResponse } from 'next/server'

import { clientIpKey } from '@/lib/clientIpKey'
import { isRateLimited } from '@/lib/rateLimit'

import { fetchCandidatePaths } from '../paths'
import { suggestFuzzyPath } from '../suggestFuzzyPath'

/** 上限は void.config.ts の `ratelimits` で決める */
const RATE_LIMITER = 'FUZZY_RATE_LIMITER'
/** IP を変えて送られても OpenAI の呼び出しが増えすぎないよう全体でも数える */
const GLOBAL_RATE_LIMITER = 'FUZZY_GLOBAL_RATE_LIMITER'

export async function GET(req: NextRequest, props: RouteContext<'/fuzzy/[input]'>) {
  const input = (await props.params).input.slice(0, 100)

  try {
    const ip = req.headers.get('cf-connecting-ip') ?? 'ip_not_found'
    if (
      (await isRateLimited(RATE_LIMITER, clientIpKey(ip))) ||
      (await isRateLimited(GLOBAL_RATE_LIMITER, 'global'))
    ) {
      throw new Error('Rate limited')
    }
    const paths = await fetchCandidatePaths()
    const output = await suggestFuzzyPath(input, paths)
    return NextResponse.redirect(new URL(output, req.url))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Failed to suggest a fuzzy path:', message.replace(/sk-[\w*-]+/g, '[redacted]'))
    return NextResponse.redirect(new URL('/', req.url))
  }
}
