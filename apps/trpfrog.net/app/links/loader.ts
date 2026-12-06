import * as v from 'valibot'

import { validateUnknown, InferSchemaOutput } from '@trpfrog.net/utils'

import { parseYaml } from '@/lib/yaml'

import yamlText from './mutual_links.yaml?raw'

const MutualLinkRecordSchema = v.object({
  url: v.string(),
  ownerName: v.string(),
  twitter: v.optional(v.string()),
  github: v.optional(v.string()),
  description: v.optional(v.string()),
})

export type MutualLinkRecord = InferSchemaOutput<typeof MutualLinkRecordSchema>

export const loadMutualLinkRecords: () => Promise<MutualLinkRecord[]> = async () => {
  const links = validateUnknown(v.array(MutualLinkRecordSchema), parseYaml(yamlText))

  return links.sort(({ ownerName: a }, { ownerName: b }) => {
    if (a < b) {
      return -1
    } else if (a > b) {
      return 1
    } else {
      return 0
    }
  })
}
