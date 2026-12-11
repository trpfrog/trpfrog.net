import path from 'node:path'

import { cloudflare } from '@cloudflare/vite-plugin'
import mdx from '@mdx-js/rollup'
import { staticAssetsAdapter } from '@vinext/cloudflare/cache/static-assets-adapter'
import remarkGfm from 'remark-gfm'
import vinext from 'vinext'
import { defineConfig, loadEnv, runnerImport, type Plugin, type PluginOption } from 'vite-plus'

import { postModulesPlugin } from './tools/postModulesPlugin'

const alias = {
  '@': path.resolve(import.meta.dirname, './src'),
  '@app': path.resolve(import.meta.dirname, './app'),
  '@blog': path.resolve(import.meta.dirname, './app/blog'),
}

/** ビルドの最初に tools/exportBlogStaticFiles.ts で、記事の OG 画像と Markdown を書き出す */
function exportBlogStaticFilesPlugin(): Plugin {
  return {
    name: 'trpfrog:export-blog-static-files',
    apply: 'build',
    buildApp: {
      order: 'pre',
      async handler(builder) {
        const { module } = await runnerImport<typeof import('./tools/exportBlogStaticFiles')>(
          path.resolve(import.meta.dirname, './tools/exportBlogStaticFiles.ts'),
          { configFile: false, resolve: { alias } },
        )
        const env = loadEnv(builder.config.mode, builder.config.root, '')
        await module.exportBlogStaticFiles({
          googleFontsApiKey: process.env.GOOGLE_FONTS_API_KEY ?? env.GOOGLE_FONTS_API_KEY,
        })
      },
    },
  }
}

/**
 * ai パッケージが読み込む @vercel/oidc は、Node.js 向けの入口で `require('fs')` などを呼び、
 * Workers では読み込んだ時点で例外になる。fs を使わないブラウザ向けの入口に差し替える。
 */
function vercelOidcBrowserEntryPlugin(): Plugin {
  return {
    name: 'trpfrog:vercel-oidc-browser-entry',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (id !== '@vercel/oidc') return null
      const resolved = await this.resolve(id, importer, { ...options, skipSelf: true })
      if (!resolved) return null
      return { ...resolved, id: resolved.id.replace(/dist\/index\.js$/, 'dist/index-browser.js') }
    },
  }
}

// Vitest は Node.js で動かすので、vinext と Cloudflare のプラグインはテスト以外でだけ使う
function plugins(mode: string): PluginOption[] {
  const postModules = postModulesPlugin({
    postsDir: path.resolve(import.meta.dirname, '../../posts'),
  })
  if (mode === 'test') return [postModules]
  return [
    postModules,
    exportBlogStaticFilesPlugin(),
    vercelOidcBrowserEntryPlugin(),
    {
      // vinext が自動で入れる MDX プラグインは mdx-components.tsx を読まないので、自前で入れる
      enforce: 'pre',
      ...mdx({
        providerImportSource: path.resolve(import.meta.dirname, './src/mdx-components.tsx'),
        remarkPlugins: [remarkGfm],
        // .md は docs ページが ?raw で読むので、MDX として変換しない
        include: /\.mdx$/,
      }),
    },
    vinext({
      react: { compiler: true },
      // 静的に描画できるページはビルド時に描画し、静的アセットから返す
      prerender: true,
      cache: { cdn: staticAssetsAdapter() },
    }),
    cloudflare({
      viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
      // inspectorPort は既定で 9229 を使うので、衝突を避けるために自動選択させる (0)
      inspectorPort: 0,
      types: { generate: false },
    }),
  ]
}

export default defineConfig(({ mode }) => ({
  plugins: plugins(mode),
  server: {
    // portless が渡す PORT で起動する
    port: Number(process.env.PORT) || undefined,
    strictPort: Boolean(process.env.PORT),
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    isolate: true,
    mockReset: true,
    restoreMocks: true,
    unstubGlobals: true,
    // テストが実行順に頼らないよう、ファイル内のテストを毎回シャッフルする
    sequence: {
      shuffle: { files: false, tests: true },
    },
    pool: 'threads',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'json', 'lcov', 'html'],
      reportOnFailure: true,
    },
    css: {
      modules: {
        classNameStrategy: 'non-scoped',
      },
    },
    includeSource: ['src/**/*.{js,ts,jsx,tsx}', 'app/**/*.{js,ts,jsx,tsx}'],
    setupFiles: './vitest.setup.ts',
    alias,
    server: {
      deps: {
        inline: ['react-tweet'],
      },
    },
  },
}))
