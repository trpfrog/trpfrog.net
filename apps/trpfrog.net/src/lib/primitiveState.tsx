import {
  type ComponentProps,
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react'

import type {
  OptionsOf,
  Primitive,
  PrimitiveInstance,
  PropsOf,
  SlotName,
  TypesOf,
} from '@ui-sdk/core'
import { type PartProps, usePart, usePrimitive } from '@ui-sdk/react/primitive'
import type { Except } from 'type-fest'

type RootTag = 'div'
type RootSlot<P extends Primitive> = 'root' & SlotName<P>
type RootProps<P extends Primitive> = OptionsOf<P> &
  Except<PartProps<RootTag>, keyof OptionsOf<P> & keyof PartProps<RootTag>>

/** 外側にある Root の instance 別の primitive の Root を重ねても両方読める */
const InstancesContext = createContext<ReadonlyMap<Primitive, PrimitiveInstance>>(new Map())

/**
 * 状態を usePrimitiveState で読める Root ほかの部品は createParts で作ったものをそのまま使える
 * 要素の見た目を変えるだけなら 部品の render や children で状態を読めば足りる
 */
export function PrimitiveRoot<P extends Primitive>({
  primitive,
  ...props
}: { primitive: P } & RootProps<P>) {
  const optionNames = new Set(Object.keys(primitive.options ?? {}))
  const [options, attributes] = partition(props, name => optionNames.has(name))
  const handle = usePrimitive(primitive, options as OptionsOf<P>)

  const outerInstances = useContext(InstancesContext)
  const instances = useMemo(
    () => new Map([...outerInstances, [primitive, handle.instance]]),
    [outerInstances, primitive, handle.instance],
  )
  return (
    <InstancesContext value={instances}>
      {usePart(
        handle,
        'root' as RootSlot<P>,
        {} as PropsOf<P, RootSlot<P>>,
        attributes as ComponentProps<RootTag>,
      )}
    </InstancesContext>
  )
}

/**
 * 選んだ値が変わったときだけ描き直す select は状態が同じなら同じ値を返す
 * live のキーも変わるたびに描き直すので 動き続ける値は slot の live で要素へ直接書く
 */
export function usePrimitiveState<P extends Primitive, Value>(
  primitive: P,
  select: (state: TypesOf<P>['state']) => Value,
): Value {
  const instance = useContext(InstancesContext).get(primitive)
  if (!instance) throw new Error('usePrimitiveState は同じ primitive の Root の中で使ってください')
  const getValue = () => select(instance.get())
  return useSyncExternalStore(instance.subscribe, getValue, getValue)
}

/** 名前が条件に合うものと 残りに分ける */
function partition(props: object, matches: (name: string) => boolean) {
  const entries = Object.entries(props)
  return [
    Object.fromEntries(entries.filter(([name]) => matches(name))),
    Object.fromEntries(entries.filter(([name]) => !matches(name))),
  ]
}
