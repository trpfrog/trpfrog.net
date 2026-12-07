import { describe, expect, it } from 'vite-plus/test'

import { clientIpKey } from './clientIpKey'

describe('clientIpKey', () => {
  it.each(['203.0.113.1', '::ffff:203.0.113.1'])('keeps IPv4 address %s as is', ip => {
    expect(clientIpKey(ip)).toBe(ip)
  })

  it.each([
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:0DB8:0001:0002:aaaa::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
  ])('groups %s into its /64 prefix', (ip, key) => {
    expect(clientIpKey(ip)).toBe(key)
  })
})
