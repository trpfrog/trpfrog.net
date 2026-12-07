/** IPv6 は 1 契約に /64 がまるごと割り当てられることが多いので上位 64 bit で数える */
export function clientIpKey(ip: string): string {
  // IPv4 と IPv4 射影アドレスはそのまま数える
  if (!ip.includes(':') || ip.includes('.')) return ip
  const [head = '', tail = ''] = ip.toLowerCase().split('::')
  const headGroups = head ? head.split(':') : []
  const tailGroups = tail ? tail.split(':') : []
  const zeros = Array<string>(8 - headGroups.length - tailGroups.length).fill('0')
  const groups = ip.includes('::') ? [...headGroups, ...zeros, ...tailGroups] : headGroups
  return `${groups
    .slice(0, 4)
    .map(g => g.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`
}
