'use client'

import { useEffect, useSyncExternalStore } from 'react'

import { useSearchParams } from 'next/navigation'

import { createLocalStorage, createPreference, type Preference } from '@ui-sdk/core'
import { usePreference } from '@ui-sdk/react/preferences'
import { match } from 'ts-pattern'

type Flag = 'true' | 'false'

// キーを変えると保存済みの設定が読めなくなるので、変えないこと
function createFlag(key: string, attribute: `data-${string}`, defaultValue: boolean) {
  return createPreference<Flag>({
    values: ['true', 'false'],
    defaultValue: defaultValue ? 'true' : 'false',
    attribute,
    storage: createLocalStorage(key),
  })
}

function useFlag(preference: Preference<Flag>) {
  const { value } = usePreference(preference)
  const set = (next: boolean) => void preference.set(next ? 'true' : 'false')
  return [value === 'true', set] as const
}

const stickyHeader = createFlag('shouldFollowHeader', 'data-sticky-header', true)
const alwaysVisibleHeader = createFlag('alwaysStickHeader', 'data-always-visible-header', false)
const kawaiiLogo = createFlag('kawaii-logo', 'data-kawaii-logo', false)

/** ヘッダーをスクロールに追従させるか */
export function useUserSettingStickyHeader() {
  return useFlag(stickyHeader)
}

/** スクロールしてもヘッダーを隠さないか */
export function useUserSettingAlwaysVisibleHeader() {
  return useFlag(alwaysVisibleHeader)
}

/** かわいいロゴを使うか (ユーザー設定) */
export function useUserSettingKawaiiLogo() {
  return useFlag(kawaiiLogo)
}

// ?kawaii=true で開いたタブでは、その後のページでもかわいいロゴを使う
const KAWAII_SESSION_KEY = 'kawaii-query'

function readSessionKawaii() {
  try {
    return sessionStorage.getItem(KAWAII_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

function writeSessionKawaii(kawaii: boolean) {
  try {
    if (kawaii) {
      sessionStorage.setItem(KAWAII_SESSION_KEY, 'true')
    } else {
      sessionStorage.removeItem(KAWAII_SESSION_KEY)
    }
  } catch {
    // sessionStorage が使えなければ、そのページだけで切り替える
  }
}

// 同じタブの sessionStorage は他から変わらないので、変更を購読しない
function subscribeNothing() {
  return () => {}
}

/**
 * かわいいロゴを使うか。?kawaii=true|false があればユーザー設定より優先する。
 * ?kawaii=true はタブを閉じるまで引き継ぎ、?kawaii=false で解除する。
 */
export function useIsKawaiiLogo() {
  const [userSetting] = useUserSettingKawaiiLogo()
  const kawaiiSearchParam = useSearchParams().get('kawaii')?.toLowerCase()
  // sessionStorage はサーバーで読めないので、サーバーとハイドレーションでは false とみなす
  const sessionKawaii = useSyncExternalStore(subscribeNothing, readSessionKawaii, () => false)
  useEffect(() => {
    if (kawaiiSearchParam === 'true' || kawaiiSearchParam === 'false') {
      writeSessionKawaii(kawaiiSearchParam === 'true')
    }
  }, [kawaiiSearchParam])

  return match(kawaiiSearchParam)
    .with('true', () => true)
    .with('false', () => false)
    .otherwise(() => sessionKawaii || userSetting)
}
