/** 要素を隠している折りたたみを 入れ子の外側まですべて開く 要素そのものが折りたたみならそれも開く */
export function openDetailsAround(element: HTMLElement) {
  const panels: Element[] = []
  let panel = element.closest('[hidden]')
  while (panel) {
    panels.unshift(panel)
    panel = panel.parentElement?.closest('[hidden]') ?? null
  }
  const roots = [...panels.map(({ parentElement }) => parentElement), element]
  const triggers = roots.flatMap(
    root => root?.querySelector<HTMLElement>(':scope > [aria-expanded="false"]') ?? [],
  )

  const focused = document.activeElement
  for (const trigger of triggers) trigger.click()
  // 開くボタンへ移ったフォーカスを 選んだ写真の点に戻す
  if (focused instanceof HTMLElement && document.activeElement !== focused) {
    focused.focus({ preventScroll: true })
  }
}
