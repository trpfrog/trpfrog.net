import { defineConfig } from 'void/config'

export default defineConfig({
  cloudflare: {
    name: 'trpfrog-net',
    // vinext の staticAssetsAdapter は、ビルド時に描画したページをこの binding 経由で読む。
    // ないと Worker のメモリにしか保存されず、Worker が起動するたびに描画し直す
    assets: { binding: 'ASSETS' },
    observability: { enabled: true },
    // /fuzzy は 1 回ごとに OpenAI を呼ぶので IP ごとに 1 分 5 回・全体で 1 分 20 回までにする
    // Cloudflare の拠点ごとに数えるので全体の上限も拠点ごとに効く
    ratelimits: [
      { name: 'FUZZY_RATE_LIMITER', namespace_id: '1001', simple: { limit: 5, period: 60 } },
      {
        name: 'FUZZY_GLOBAL_RATE_LIMITER',
        namespace_id: '1002',
        simple: { limit: 20, period: 60 },
      },
    ],
  },
})
