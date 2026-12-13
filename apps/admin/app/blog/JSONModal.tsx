import { useState } from 'react'

import { Button, JsonInput, Loader, Modal, Text } from '@mantine/core'
import useSWRImmutable from 'swr/immutable'

import { fetchPostDetail } from './actions'

/** 一覧の全記事を取得しないように モーダルを開いたときに初めて取得する */
function PostJSON({ slug }: { slug: string }) {
  const { data, error } = useSWRImmutable(slug, fetchPostDetail)
  if (error) return <Text c="red">読み込めませんでした: {String(error)}</Text>
  if (!data) return <Loader />
  return <JsonInput value={JSON.stringify(data, null, 2)} autosize readOnly />
}

export function JSONModal(props: { slug: string }) {
  const [modalOpened, setModalOpened] = useState(false)

  return (
    <div>
      <Button
        onClick={() => {
          setModalOpened(true)
        }}
      >
        View JSON
      </Button>
      <Modal
        title={props.slug}
        size="xl"
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
      >
        <PostJSON slug={props.slug} />
      </Modal>
    </div>
  )
}
