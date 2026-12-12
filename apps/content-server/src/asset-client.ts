import { Context } from 'hono'
import { hc, parseResponse } from 'hono/client'
import { match } from 'ts-pattern'

import { devBlogServerClient } from '@trpfrog.net/dev-blog-server'
import { BlogPost, PostPhotoLocations } from '@trpfrog.net/posts'

import { getVars, Env } from './env'
import ssgTargetApp from './ssg' // This will be the target for SSG and can be accessed via ASSETS binding

interface AssetClient {
  fetchSlugs: () => Promise<string[]>
  fetchTags: () => Promise<string[]>
  fetchPosts: () => Promise<BlogPost[]>
  fetchContent: (slug: string) => Promise<string>
  fetchAllPhotoLocations: () => Promise<PostPhotoLocations[]>
  fetchPhotoLocations: (slug: string) => Promise<PostPhotoLocations>
}

type DevSsgAssetsRpc = (typeof devBlogServerClient)['ssg_assets']
type ProdAssetsRpc = ReturnType<typeof hc<typeof ssgTargetApp>>['assets']
type AssetsRpc = DevSsgAssetsRpc | ProdAssetsRpc

// Create an AssetClient from a client with the same shape as assets routes
function createAssetClientFromRPC(rpc: AssetsRpc): AssetClient {
  return {
    fetchSlugs: () => rpc.slugs.$get().then(parseResponse),
    fetchTags: () => rpc.tags.$get().then(parseResponse),
    fetchPosts: () => rpc.posts.$get().then(parseResponse),
    fetchContent: async (slug: string) => {
      const { content } = await rpc.posts[':slug'].$get({ param: { slug } }).then(parseResponse)
      return content
    },
    fetchAllPhotoLocations: () => rpc['photo-locations'].$get().then(parseResponse),
    fetchPhotoLocations: (slug: string) =>
      rpc['photo-locations'][':slug'].$get({ param: { slug } }).then(parseResponse),
  }
}

// If in development environment, get article data directly from dev-blog-server via RPC
const devAssetClient: AssetClient = createAssetClientFromRPC(devBlogServerClient.ssg_assets)

// If in production environment, get article data via ASSETS binding
const createProductionAssetClient = (c: Context<Env>): AssetClient => {
  const origin = new URL(c.req.url).origin
  const ssgTargetAppClient = hc<typeof ssgTargetApp>(origin, {
    // Append `.json` to the end of the URL to fetch via ASSETS binding
    fetch: (...params: Parameters<typeof fetch>) => {
      const [rawInput, ...rest] = params
      const url = new URL(rawInput instanceof Request ? rawInput.url : rawInput)
      url.pathname += '.json'
      const req = new Request(url.toString(), rawInput instanceof Request ? rawInput : undefined)
      return c.env.ASSETS.fetch(req, ...rest)
    },
  })
  return createAssetClientFromRPC(ssgTargetAppClient.assets)
}

export const createAssetsClient = (c: Context<Env>) =>
  match(getVars().TRPFROG_NET_CONTENT_SERVER_SOURCE_STRATEGY)
    .with('dev-realtime', () => devAssetClient)
    .with('static-generated', () => createProductionAssetClient(c))
    .exhaustive()
