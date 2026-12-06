import { Talk, TalkItem } from '@/components/atoms/Talk'
import { CustomCodeBlockComponent } from '@/markdown/code-block-components/types'

import { parseConversation } from './parse'

export const conversationCCBC: CustomCodeBlockComponent = {
  Component: async ({ markdown, Render }) => {
    const conversation = parseConversation(markdown)
    return (
      <Talk style={{ margin: '1rem' }}>
        {conversation.map(({ speaker, comment, outOfComment }, idx) => (
          <TalkItem key={speaker + '-' + idx} speaker={speaker} outOfComment={outOfComment}>
            {comment ? (
              <Render markdown={comment} mode="inline" />
            ) : (
              // スペースが入っていないとスタイルが崩れるので、&nbsp;を入れる
              <>&nbsp;</>
            )}
          </TalkItem>
        ))}
      </Talk>
    )
  },
}
