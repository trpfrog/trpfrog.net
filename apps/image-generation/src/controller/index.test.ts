import { testClient } from 'hono/testing'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vite-plus/test'

import { createApp } from '.'
import { createImageMetadataRepoMock } from '../infra/repos/mocks/imageMetadataRepoMock'
import { createImageStoreRepoMock } from '../infra/repos/mocks/imageStoreRepoMock'
import { createImageUpdateStatusRepoMock } from '../infra/repos/mocks/imageUpdateStatusRepoMock'
import { prepareUsecasesBuilder } from '../wire'

const createDefaultDeps = () =>
  ({
    imageMetadataRepo: createImageMetadataRepoMock([
      {
        id: '1',
        createdAt: new Date('2000-10-17'),
        imageUri: 'http://example.com',
        prompt: { author: 'test', text: 'test', translated: 'test' },
        modelName: 'test',
      },
    ]),
    imageStoreRepo: createImageStoreRepoMock(),
    imageUpdateStatusRepo: createImageUpdateStatusRepoMock(),
    textToImage: async () => ({
      image: new ArrayBuffer(0),
      extension: '.png',
      modelName: 'model',
    }),
    jsonChatbot: vi.fn<Parameters<typeof prepareUsecasesBuilder>[0]['jsonChatbot']>(async () => ({
      response: {
        final: {
          prompt: 'prompt',
        },
        translated: 'translated',
      },
      modelName: 'model',
    })),
    generateSeedWords: async () => ['word1', 'word2'],
    assetsRepo: {
      fetch: async () => new Response(new ArrayBuffer(0)),
    },
  }) satisfies Parameters<typeof prepareUsecasesBuilder>[0]

type DepBuilder = ReturnType<typeof prepareUsecasesBuilder>

function createMockedClient(
  overrides: Partial<ReturnType<typeof createDefaultDeps>> = {},
  inject: (injector: DepBuilder) => DepBuilder = x => x,
) {
  // テスト間のステート汚染を防ぐため、毎回 fresh な Repo を用意する
  const ucsBuilder = prepareUsecasesBuilder({
    ...createDefaultDeps(),
    ...overrides,
  })
  const app = createApp(inject(ucsBuilder).build())
  return testClient(app)
}

describe('Image Generation App', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2000-10-17'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should return the current image', async () => {
    const app = createMockedClient()
    const res = await app.current.$get()
    expect(res.status).toBe(200)
    expect(await res.arrayBuffer()).toEqual(new ArrayBuffer(0))
  })

  it('also serves the API under /icongen for the api.trpfrog.net route', async () => {
    const app = createMockedClient()
    const res = await app.icongen.current.metadata.$get()
    expect(res.status).toBe(200)
  })

  it('should return the current metadata', async () => {
    const app = createMockedClient()
    const res = await app.current.metadata.$get()
    expect(res.status).toBe(200)

    const json = await res.json()
    expect(json).toMatchInlineSnapshot(`
      {
        "createdAt": "2000-10-17T00:00:00.000Z",
        "id": "1",
        "imageUri": "http://example.com",
        "modelName": "test",
        "prompt": {
          "author": "test",
          "text": "test",
          "translated": "test",
        },
      }
    `)
  })
  it('should update the image when force is true', async () => {
    const app = createMockedClient()
    const res = await app.update.$post({
      query: { force: 'true' },
      header: { 'x-api-key': 'valid-api-key' },
    })
    expect(res.status).toBe(202)
    const json = await res.json()
    expect(json).toEqual({ status: 'accepted' })
  })

  it('should wait for the update result when wait is true', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = createMockedClient({
      generateSeedWords: async () => {
        throw new Error('word API is down')
      },
    })
    const res = await app.update.$post({
      query: { force: 'true', wait: 'true' },
      header: { 'x-api-key': 'valid-api-key' },
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ updated: false })
    errorSpy.mockRestore()
  })

  it('should skip updating the image when force is false and image was already generated today', async () => {
    const app = createMockedClient()
    const res = await app.update.$post({
      query: {},
      header: { 'x-api-key': 'valid-api-key' },
    })
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json).toEqual({
      status: 'skipped',
      message: expect.any(String),
    })
    // @ts-expect-error - json.message is not typed
    expect(json.message).toMatchInlineSnapshot(`"Image was already generated today."`)
  })
})

describe('API key', () => {
  // Node では hono/adapter の env() が process.env を読む
  beforeEach(() => {
    vi.stubEnv('TRPFROG_FUNCTIONS_SECRET', 'secret-key')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('rejects a request with a wrong API key', async () => {
    const res = await createMockedClient().query.$get({
      query: {},
      header: { 'x-api-key': 'wrong-key' },
    })
    expect(res.status).toBe(401)
  })

  it('accepts a request with the right API key', async () => {
    const res = await createMockedClient().query.$get({
      query: {},
      header: { 'x-api-key': 'secret-key' },
    })
    expect(res.status).toBe(200)
  })
})

describe('Method Not Allowed', () => {
  const createMockedApp = () => createApp(prepareUsecasesBuilder(createDefaultDeps()).build())

  it.each(['/current', '/icongen/current'])(
    'returns 405 for an unsupported method on %s',
    async path => {
      const res = await createMockedApp().request(path, { method: 'PUT' })
      expect(res.status).toBe(405)
      expect(res.headers.get('Allow')).toBe('GET, HEAD')
    },
  )

  it('still returns 404 for an unknown path', async () => {
    const res = await createMockedApp().request('/unknown', { method: 'PUT' })
    expect(res.status).toBe(404)
  })
})
