import { MainWrapper } from '@/components/atoms/MainWrapper'
import { RichButton } from '@/components/atoms/RichButton'
import { Title } from '@/components/organisms/Title'

import { docsSources } from './pages'

export default async function Docs() {
  return (
    <MainWrapper gridLayout>
      <Title title="Docs" description="つまみネットのドキュメントまとめ" />
      {Object.keys(docsSources).map(slug => (
        <RichButton href={`/docs/${slug}`} key={slug}>
          {slug}
        </RichButton>
      ))}
    </MainWrapper>
  )
}
