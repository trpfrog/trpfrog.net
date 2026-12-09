// tools/postModulesPlugin.ts が作る仮想モジュール
declare module 'virtual:post-modules' {
  /** slug ごとに記事の post-module を読み込む */
  export const postModules: Record<string, () => Promise<Record<string, unknown>>>
}
