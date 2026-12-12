/** 読者が OS で動きを減らす設定にしている */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
