/** 写真の近くで 1 画面分スクロールしたときに進む距離 */
const SCROLL_METERS_PER_VIEWPORT = 200

/** 2 枚の間をスクロールした量から 道のりの何割を歩いたことにするかを求める */
export function walkedRatio({
  scrolledPx,
  scrollLengthPx,
  viewportHeightPx,
  routeMeters,
}: {
  scrolledPx: number
  scrollLengthPx: number
  viewportHeightPx: number
  routeMeters: number
}): number {
  const scrolledRatio = scrolledPx / scrollLengthPx
  /** 写真の近くのペースのまま歩き通したときに進む距離 */
  const metersAtEdgePace = SCROLL_METERS_PER_VIEWPORT * (scrollLengthPx / viewportHeightPx)
  // 短い区間ほど等速に近づけ 長い区間ほど緩急を付ける
  const linearWeight = routeMeters === 0 ? 1 : Math.min(metersAtEdgePace / routeMeters, 1)
  // 両端の速さは等速部分で決まり 残りの距離は区間の中ほどで進む
  const smoothRatio = scrolledRatio * scrolledRatio * (3 - 2 * scrolledRatio)
  return linearWeight * scrolledRatio + (1 - linearWeight) * smoothRatio
}
