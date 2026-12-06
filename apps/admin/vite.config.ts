import vinext from 'vinext'
import { defineConfig } from 'vite-plus'
import { voidPlugin } from 'void'

export default defineConfig(({ mode }) => ({
  // Void は .env を process.env に読み込むので、ルートで全プロジェクトのテストを動かすと
  // 他のアプリのテストに秘密情報が漏れる。テストでは vinext と Void を入れない
  plugins: mode === 'test' ? [] : [vinext({ react: { compiler: true } }), voidPlugin()],
  server: {
    // portless が渡す PORT で起動する
    port: Number(process.env.PORT) || undefined,
    strictPort: Boolean(process.env.PORT),
  },
}))
