'use client'

import { Loader, Text, Title } from '@mantine/core'
import { useAtomValue } from 'jotai'
import useSWRImmutable from 'swr/immutable'

import { websiteOriginAtom } from '@/atom/origin'

import { fetchAllPhotoLocations } from './actions'
import { PhotoMap } from './PhotoMap'

export default function PhotoLocationsPage() {
  // デプロイするまで変わらないので取得し直さない
  const { data, error } = useSWRImmutable('photo-locations', fetchAllPhotoLocations)
  const websiteOrigin = useAtomValue(websiteOriginAtom)
  const postCount = data?.length ?? 0
  const photoCount = data?.reduce((sum, post) => sum + post.locations.length, 0) ?? 0

  return (
    <>
      <Title order={2} my="lg">
        Photo Locations
      </Title>
      <Text c="dimmed" mb="md">
        ブログの写真に埋め込んだ撮影地点をすべて表示します。公開したくない場所の近くに点がないか確かめるためのページです。
      </Text>
      {error ? (
        <Text c="red">読み込めませんでした: {String(error)}</Text>
      ) : !data ? (
        <Loader />
      ) : (
        <>
          <Text mb="sm">
            {postCount} 記事 / {photoCount} 枚
          </Text>
          <PhotoMap posts={data} websiteOrigin={websiteOrigin} />
        </>
      )}
    </>
  )
}
