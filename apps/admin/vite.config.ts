import { cloudflare } from '@cloudflare/vite-plugin'
import vinext from 'vinext'
import { defineConfig } from 'vite-plus'

export default defineConfig(({ mode }) => ({
  // テストは Node.js で動かすので vinext と Cloudflare のプラグインを入れない
  plugins:
    mode === 'test'
      ? []
      : [
          vinext({ react: { compiler: true } }),
          cloudflare({
            viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
            // inspectorPort は既定で 9229 を使うので、衝突を避けるために自動選択させる (0)
            inspectorPort: 0,
            types: { generate: false },
          }),
        ],
  server: {
    // portless が渡す PORT で起動する
    port: Number(process.env.PORT) || undefined,
    strictPort: Boolean(process.env.PORT),
  },
}))
