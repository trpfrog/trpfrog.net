import type { PostPhotoId } from '@trpfrog.net/posts'

import type { ArticlePhoto } from './matchPhotosToLocations'

export interface Bounds {
  top: number
  bottom: number
}

/** 本文で同じ高さに並ぶ写真 */
interface PhotoRow<Photo extends Bounds> extends Bounds {
  photos: readonly Photo[]
  previousRowBottom: number
  nextRowTop: number
}

type LocatedPhoto = ArticlePhoto & Required<Pick<ArticlePhoto, 'location'>>

/** 撮影地点のある写真だけを残した行 1 枚以上ある */
export type LocatedRow = PhotoRow<LocatedPhoto>

/** 本文の写真を行にまとめる 撮影地点のない写真は行の高さと前後の行との境目にだけ残る */
export function toLocatedRows(photos: readonly ArticlePhoto[]): LocatedRow[] {
  return groupIntoRows(photos)
    .map(row => ({ ...row, photos: row.photos.filter(isLocated) }))
    .filter(row => row.photos.length > 0)
}

const isLocated = (photo: ArticlePhoto): photo is LocatedPhoto => photo.location !== undefined

// ルートの何番目の写真かを返す
export const firstPhotoIndex = ({ photos }: LocatedRow) => photos[0].location.index
export const lastPhotoIndex = ({ photos }: LocatedRow) => photos[photos.length - 1].location.index
export const findPhotoIndex = ({ photos }: LocatedRow, id: PostPhotoId | undefined) =>
  photos.find(({ location }) => location.id === id)?.location.index

function groupIntoRows<Photo extends Bounds>(photos: readonly Photo[]): PhotoRow<Photo>[] {
  const groups: Photo[][] = []
  for (const photo of photos) {
    const group = groups.at(-1)
    if (group && isSideBySide(group[0], photo)) group.push(photo)
    else groups.push([photo])
  }
  const rows = groups.map(group => ({
    photos: group,
    top: Math.min(...group.map(photo => photo.top)),
    bottom: Math.max(...group.map(photo => photo.bottom)),
  }))
  return rows.map((row, i) => ({
    ...row,
    previousRowBottom: rows[i - 1]?.bottom ?? -Infinity,
    nextRowTop: rows[i + 1]?.top ?? Infinity,
  }))
}

/** 端が少し重なるだけの写真は横並びとみなさない */
function isSideBySide(a: Bounds, b: Bounds) {
  const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return overlap > 0 && overlap * 2 >= Math.min(a.bottom - a.top, b.bottom - b.top)
}
