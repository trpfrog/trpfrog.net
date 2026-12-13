import { interpolateDirection } from '../route/geo'
import type { RoutePosition } from '../route/route'
import type { Article } from './article'

/** 本文をどこまで読んだかを ルート上の位置で表したもの */
export interface ReadingPosition extends RoutePosition {
  /** 写真を読んでいるか 前後の写真の間を読んでいるか */
  source: 'photo' | 'between-photos'
}

/** 写真の撮影地点にちょうどいる */
export function atPhoto({ photos }: Article['route'], index: number): ReadingPosition {
  return { fractionalPhotoIndex: index, direction: photos[index]?.direction, source: 'photo' }
}

/** from から to の写真まで ratio の割合だけ歩いた */
export function betweenPhotos(
  { photos }: Article['route'],
  { from, to, ratio }: { from: number; to: number; ratio: number },
): ReadingPosition {
  return {
    fractionalPhotoIndex: from + (to - from) * ratio,
    direction: interpolateDirection(photos[from]?.direction, photos[to]?.direction, ratio),
    source: 'between-photos',
  }
}
