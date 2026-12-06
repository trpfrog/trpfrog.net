import { List, Text, Title } from '@mantine/core'

import { RedeployButton } from './RedeployButton'

export default function RedeployPage() {
  return (
    <>
      <Title order={2} my="lg">
        Redeploy
      </Title>
      <Text my="md">
        trpfrog.net はページをビルド時に描画するので、内容の更新は再デプロイで反映します。
        次の場合は自動で再デプロイされます。
      </Text>
      <List my="md">
        <List.Item>content-server のデプロイが成功したとき (記事の追加・更新)</List.Item>
        <List.Item>毎日 0 時 (日付・外部リンクの OGP)</List.Item>
      </List>
      <RedeployButton />
    </>
  )
}
