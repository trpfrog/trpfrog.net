import { NextRequest, NextResponse } from 'next/server'

import { isRateLimited } from '@/lib/rateLimit'

import { fetchCandidatePaths } from '../paths'
import { suggestFuzzyPath } from '../suggestFuzzyPath'

/** void.config.ts の `ratelimits` で、IP ごとに 1 分あたりの回数を制限している */
const RATE_LIMITER = 'FUZZY_RATE_LIMITER'

export async function GET(req: NextRequest, props: RouteContext<'/fuzzy/[input]'>) {
  const input = (await props.params).input.slice(0, 100)

  try {
    const ip = req.headers.get('cf-connecting-ip') ?? 'ip_not_found'
    if (await isRateLimited(RATE_LIMITER, ip)) {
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
