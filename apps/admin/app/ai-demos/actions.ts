'use server'

import { parseResponse } from 'hono/client'

import { createTrpFrogImageGenerationClientFromOrigin } from '@trpfrog.net/image-generation'

import { env } from '@/server-env'

function client(origin: string) {
  return createTrpFrogImageGenerationClientFromOrigin(origin)
}

export async function fetchSeedWords(origin: string) {
  const { words } = await parseResponse(
    client(origin).generate['seed-words'].$get({
      header: {
        'x-api-key': env.TRPFROG_FUNCTIONS_SECRET,
      },
    }),
  )
  return words
}

export type ImageBrief = {
  scene: string
  style: string
  composition: string
}

export type GeneratedPrompt = {
  author: string
  text: string
  translated: string
  brief?: ImageBrief
}

export async function generatePromptFromWords(
  words: string[],
  origin: string,
): Promise<GeneratedPrompt> {
  return parseResponse(
    client(origin).generate.prompt.$post({
      json: { words },
      header: {
        'x-api-key': env.TRPFROG_FUNCTIONS_SECRET,
      },
    }),
  )
}

export type GeneratedImageBase64 = {
  dataUrl: string
  modelName: string
  extension: string
}

export async function generateImageFromText(
  text: string,
  origin: string,
  brief?: ImageBrief,
): Promise<GeneratedImageBase64> {
  const json = await parseResponse(
    client(origin).generate.image.$post({
      json: { text, brief },
      header: {
        'x-api-key': env.TRPFROG_FUNCTIONS_SECRET,
      },
    }),
  )
  return {
    dataUrl: `data:image/${json.extension};base64,${json.base64}`,
    extension: json.extension,
    modelName: json.modelName,
  }
}
