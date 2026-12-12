/** 記事の何枚目の写真かを表す URL のフラグメント index は locations の添字 */
export const photoFragment = (index: number) => `#photo-${index + 1}`
