import { type ComponentProps, createContext, useContext, useSyncExternalStore } from 'react'

import type { OptionsOf, Primitive, PropsOf, SlotName, TypesOf } from '@ui-sdk/core'
import { type PartProps, usePart, usePrimitive } from '@ui-sdk/react/primitive'
import type { Except } from 'type-fest'

type RootTag = 'div'
type RootSlot<P extends Primitive> = 'root' & SlotName<P>
type RootProps<P extends Primitive> = OptionsOf<P> &
  Except<PartProps<RootTag>, keyof OptionsOf<P> & keyof PartProps<RootTag>>

/**
 * primitive の状態を hook で読める Root を作る ほかの部品は createParts で作ったものをそのまま使える
 * 要素の見た目を変えるだけなら 部品の render や children で状態を読めば足りる
 */
export function createRootWithState<P extends Primitive>(primitive: P) {
  const InstanceContext = createContext<ReturnType<P> | undefined>(undefined)
  const optionNames = new Set(Object.keys(primitive.options ?? {}))

  /** primitive の設定と要素の属性をまとめて受け取る */
  function Root(props: RootProps<P>) {
    const [options, attributes] = partition(props, name => optionNames.has(name))
    const handle = usePrimitive(primitive, options as OptionsOf<P>)
    return (
      <InstanceContext value={handle.instance}>
        {usePart(
          handle,
          'root' as RootSlot<P>,
          {} as PropsOf<P, RootSlot<P>>,
          attributes as ComponentProps<RootTag>,
        )}
      </InstanceContext>
    )
  }

  /** 選んだ値が変わったときだけ描き直す select は状態が同じなら同じ値を返す */
  function useRootState<Value>(select: (state: TypesOf<P>['state']) => Value): Value {
    const instance = useContext(InstanceContext)
    if (!instance) throw new Error('状態を読む hook は Root の中で使ってください')
    const getValue = () => select(instance.get())
    return useSyncExternalStore(instance.subscribe, getValue, getValue)
  }

  return { Root, useRootState }
}

/** 名前が条件に合うものと 残りに分ける */
function partition(props: object, matches: (name: string) => boolean) {
  const entries = Object.entries(props)
  return [
    Object.fromEntries(entries.filter(([name]) => matches(name))),
    Object.fromEntries(entries.filter(([name]) => !matches(name))),
  ]
}
