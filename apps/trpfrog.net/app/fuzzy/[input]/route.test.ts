import { NextRequest } from 'next/server'

import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { isRateLimited } from '@/lib/rateLimit'

import { fetchCandidatePaths } from '../paths'
import { suggestFuzzyPath } from '../suggestFuzzyPath'
import { GET } from './route'

vi.mock('@/lib/rateLimit', () => ({ isRateLimited: vi.fn<typeof isRateLimited>() }))
vi.mock('../paths', () => ({ fetchCandidatePaths: vi.fn<typeof fetchCandidatePaths>() }))
vi.mock('../suggestFuzzyPath', () => ({ suggestFuzzyPath: vi.fn<typeof suggestFuzzyPath>() }))

beforeEach(() => {
  vi.mocked(isRateLimited).mockResolvedValue(false)
  vi.mocked(fetchCandidatePaths).mockResolvedValue(['/', '/blog'])
  vi.mocked(suggestFuzzyPath).mockResolvedValue('/blog')
})

const request = () =>
  new NextRequest('https://trpfrog.net/fuzzy/weblog', {
    headers: { 'cf-connecting-ip': '203.0.113.1' },
  })
const context = () => ({ params: Promise.resolve({ input: 'weblog' }) })

describe('fuzzy GET', () => {
  it('redirects to the selected page on the same origin', async () => {
    const response = await GET(request(), context())
    expect(response.headers.get('location')).toBe('https://trpfrog.net/blog')
  })

  it('returns home if fetching candidates fails', async () => {
    vi.mocked(fetchCandidatePaths).mockRejectedValueOnce(new Error('content server unavailable'))
    expect((await GET(request(), context())).headers.get('location')).toBe('https://trpfrog.net/')
    expect(suggestFuzzyPath).not.toHaveBeenCalled()
  })

  it('does not fetch candidates or call OpenAI when rate limited', async () => {
    vi.mocked(isRateLimited).mockResolvedValueOnce(true)
    expect((await GET(request(), context())).headers.get('location')).toBe('https://trpfrog.net/')
    expect(fetchCandidatePaths).not.toHaveBeenCalled()
    expect(suggestFuzzyPath).not.toHaveBeenCalled()
  })

  it('counts requests per client IP and across all clients', async () => {
    await GET(request(), context())
    expect(isRateLimited).toHaveBeenCalledWith('FUZZY_RATE_LIMITER', '203.0.113.1')
    expect(isRateLimited).toHaveBeenCalledWith('FUZZY_GLOBAL_RATE_LIMITER', 'global')
  })

  it('counts IPv6 clients per /64 prefix', async () => {
    const req = new NextRequest('https://trpfrog.net/fuzzy/weblog', {
      headers: { 'cf-connecting-ip': '2001:db8:1:2:3:4:5:6' },
    })
    await GET(req, context())
    expect(isRateLimited).toHaveBeenCalledWith('FUZZY_RATE_LIMITER', '2001:db8:1:2::/64')
  })

  it('does not call OpenAI when the global limit is reached', async () => {
    vi.mocked(isRateLimited).mockImplementation(
      async binding => binding === 'FUZZY_GLOBAL_RATE_LIMITER',
    )
    expect((await GET(request(), context())).headers.get('location')).toBe('https://trpfrog.net/')
    expect(suggestFuzzyPath).not.toHaveBeenCalled()
  })

  it('returns home if the decision fails', async () => {
    vi.mocked(suggestFuzzyPath).mockRejectedValueOnce(new Error('decision refused'))
    expect((await GET(request(), context())).headers.get('location')).toBe('https://trpfrog.net/')
  })
})
