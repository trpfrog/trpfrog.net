import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'trpfrog-admin',
    compatibilityDate: '2026-03-24',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'vinext/server/app-router-entry',
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      // proxy.ts を通すため Worker を先に動かす
      // ビルド済みの JS と CSS は Worker が返さないので静的アセットから返す
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      TRPFROG_FUNCTIONS_SECRET: bindings.secret(),
      ADMIN_PASSWORD: bindings.secret(),
    },
  },
})
