# pnpm patches

## パッチ適用手順

1. `patches/` にパッチファイルを追加
2. `package.json` の `pnpm.patchedDependencies` にパッチを登録
3. `pnpm install` を実行

## パッチ剥がす手順

1. `package.json` の `pnpm.patchedDependencies` から対象を削除
2. `patches/` の該当パッチファイルを削除
3. `pnpm install` を実行

## パッチ一覧

現在適用しているパッチはありません。
