import {
  createResize,
  css,
  definePrimitive,
  live,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
} from '@ui-sdk/core'

/** 箱は 1 つしかないので名前は固定 */
const BOX = 'box'
/** 矢印キー 1 回で動く幅 */
const STEP_PX = 4
const LARGE_STEP_PX = 40

interface Size {
  width: number
  height: number
}

interface ResizableBoxState {
  /** 読者が決めた大きさ まだ変えていなければ undefined で CSS の大きさになる */
  size: Size | undefined
  /** ドラッグ中の大きさ */
  draft: ResizeDraft | null
}

const sizeOf = (el: HTMLElement): Size => ({ width: el.offsetWidth, height: el.offsetHeight })

/** 縁をつかんで大きさを変えられる箱 初めの大きさと変えられる範囲は CSS の width や max-width で決める */
export const resizableBox = definePrimitive({
  name: 'resizable-box',
  options: {},
  live: ['size', 'draft'],
  state: (): ResizableBoxState => ({ size: undefined, draft: null }),
  api: context => {
    const { store } = context
    const box = () => context.element('box')
    const limit = (prefix: 'min' | 'max', fallback: number): Size => {
      const el = box()
      const style = el && getComputedStyle(el)
      return {
        width: parseFloat(style?.[`${prefix}Width`] ?? '') || fallback,
        height: parseFloat(style?.[`${prefix}Height`] ?? '') || fallback,
      }
    }
    /** 操作を始めたときに見えていた大きさ 画面の回転などで CSS に縮められていれば size と違う */
    let startSize: Size | undefined
    const measureStartSize = () => {
      const el = box()
      startSize = el && sizeOf(el)
    }
    const resize = createResize(context, {
      boxes: (): Record<string, ResizeBox> =>
        startSize ? { [BOX]: { x: 0, y: 0, ...startSize } } : {},
      draft: 'draft',
      set: ({ [BOX]: { width, height } }) => {
        store.set({ size: { width, height } })
        return true
      },
      min: () => limit('min', 1),
      max: () => limit('max', Infinity),
      step: () => STEP_PX,
      largeStep: () => LARGE_STEP_PX,
      message: ({ box: { width, height } }) => `幅 ${width}px 高さ ${height}px`,
    })
    return {
      handleAttrs: (handle: ResizeHandle) => resize.handleAttrs(handle),
      shownSize: (state: ResizableBoxState): Size | undefined => state.draft?.box ?? state.size,
      pointerdown: (event: PointerEvent, handle: ResizeHandle, el: HTMLElement) => {
        measureStartSize()
        resize.pointerdown(event, BOX, handle, el)
      },
      keydown: (event: KeyboardEvent, handle: ResizeHandle) => {
        measureStartSize()
        resize.keydown(event, BOX, handle)
      },
    }
  },
  slots: slot => ({
    root: slot({}),
    box: slot({
      live: live((state, { api }) => {
        const size = api.shownSize(state)
        return {
          style: css({ width: size && `${size.width}px`, height: size && `${size.height}px` }),
        }
      }),
    }),
    // value で部品を見分けるので 縁ごとに違う値を渡す
    handle: slot<{ value: ResizeHandle }>({
      props: { value: 'string' },
      attrs: (_state, { props, api }) => api.handleAttrs(props.value),
      on: {
        pointerdown: (event, { el, props, api }) =>
          el && api.pointerdown(event as PointerEvent, props.value, el),
        keydown: (event, { props, api }) => api.keydown(event as KeyboardEvent, props.value),
      },
    }),
  }),
})
