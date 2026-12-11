// @cloudflare/workers-types を読み込むと DOM の型とぶつかるので、使う分だけ宣言する
declare module 'cloudflare:workers' {
  /** cloudflare.config.ts で宣言した Worker のバインディング */
  export const env: Record<string, unknown>
}
