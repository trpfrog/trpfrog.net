import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'trpfrog-net',
    compatibilityDate: '2026-03-24',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'vinext/server/app-router-entry',
    observability: { enabled: true },
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      // ビルド済みの JS と CSS は Worker が返さないので静的アセットから返す
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      // vinext の staticAssetsAdapter はビルド時に描画したページをこの binding から読む
      ASSETS: bindings.assets(),
      // /fuzzy は 1 回ごとに OpenAI を呼ぶので IP ごとに 1 分 5 回・全体で 1 分 20 回までにする
      // Cloudflare の拠点ごとに数えるので全体の上限も拠点ごとに効く
      FUZZY_RATE_LIMITER: bindings.rateLimit({
        namespace: '1001',
        simple: { limit: 5, period: 60 },
      }),
      FUZZY_GLOBAL_RATE_LIMITER: bindings.rateLimit({
        namespace: '1002',
        simple: { limit: 20, period: 60 },
      }),
      DATABASE_URL: bindings.secret(),
      MICRO_CMS_API_KEY: bindings.secret(),
      GOOGLE_FONTS_API_KEY: bindings.secret(),
      OPENAI_API_KEY: bindings.secret(),
      TRPFROG_FUNCTIONS_SECRET: bindings.secret(),
      TEMP_TWITTER_CONTENT_ID: bindings.secret(),
    },
  },
})
