import type { PostPhotoId } from '@trpfrog.net/posts'

import type { ArticlePhoto } from './matchPhotosToLocations'
import type { PhotoRow } from './photoRows'

type LocatedPhoto = ArticlePhoto & Required<Pick<ArticlePhoto, 'location'>>

/** 撮影地点のある写真だけを残した行 1 枚以上ある */
export type LocatedRow = PhotoRow<LocatedPhoto>

const isLocated = (photo: ArticlePhoto): photo is LocatedPhoto => photo.location !== undefined

/** 現在地になれる写真だけを残す 撮影地点のない写真は行の高さにだけ残る */
export function toLocatedRows(rows: readonly PhotoRow<ArticlePhoto>[]): LocatedRow[] {
  return rows
    .map(row => ({ ...row, photos: row.photos.filter(isLocated) }))
    .filter(row => row.photos.length > 0)
}

// ルートの何番目の写真かを返す
export const firstPhotoIndex = ({ photos }: LocatedRow) => photos[0].location.index
export const lastPhotoIndex = ({ photos }: LocatedRow) => photos[photos.length - 1].location.index
export const findPhotoIndex = ({ photos }: LocatedRow, id: PostPhotoId | undefined) =>
  photos.find(({ location }) => location.id === id)?.location.index
