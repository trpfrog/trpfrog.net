import { useSyncExternalStore } from 'react'

/** サーバーとハイドレーション中はまだ分からないので undefined を返す */
export function useMediaQuery(query: string): boolean | undefined {
  return useSyncExternalStore(
    onChange => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => undefined,
  )
}
