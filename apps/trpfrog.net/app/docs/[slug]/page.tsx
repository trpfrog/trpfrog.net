import { notFound } from 'next/navigation'

import * as v from 'valibot'

import { parseFrontMatter, preprocess } from '@trpfrog.net/posts'
import { validateUnknown } from '@trpfrog.net/utils'

import { MainWrapper } from '@/components/atoms/MainWrapper'
import { RichButton } from '@/components/atoms/RichButton'
import { Block } from '@/components/molecules/Block'
import { Title } from '@/components/organisms/Title'
import { RenderMarkdown } from '@/markdown/RenderMarkdown'

import { docsSources } from '../pages'

export function generateStaticParams() {
  return Object.keys(docsSources).map(slug => ({ slug }))
}

const MetadataSchema = v.object({
  title: v.optional(v.string()),
  description: v.optional(v.string()),
})

export default async function DocsMarkdown(props: PageProps<'/docs/[slug]'>) {
  const slug = (await props.params).slug
  const content = docsSources[slug]
  if (content === undefined) {
    notFound()
  }
  const { body: rawMarkdown, attrs: rawData } = parseFrontMatter(content)
  const { title, description } = validateUnknown(MetadataSchema, rawData)
  const markdownList = preprocess(rawMarkdown)

  return (
    <MainWrapper gridLayout>
      <Title title={title ?? slug} description={description}>
        <RichButton href="/docs">一覧に戻る</RichButton>
      </Title>
      {markdownList.map((markdown, idx) => (
        <Block key={idx}>
          <RenderMarkdown markdown={markdown} mode="block" />
        </Block>
      ))}
    </MainWrapper>
  )
}
