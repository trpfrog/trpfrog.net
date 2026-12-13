import * as v from 'valibot'

import { type InferSchemaOutput, safeValidateUnknown } from '@trpfrog.net/utils'

/** 徒歩ルートでの例外 exclude はルートに含めず break は一つ前の地点とつながない */
const RouteOptionSchema = v.picklist(['exclude', 'break'])

/** 撮影地点 direction は真北から時計回りの度数 */
export interface ArticleImageLocation {
  lat: number
  lng: number
  direction?: number
  /** なければ前後の地点とつなぐ */
  route?: InferSchemaOutput<typeof RouteOptionSchema>
}

/** 記事の画像構文に書く src で 大きさと ThumbHash と撮影地点をクエリに持つ */
export interface ArticleImageSrc {
  key: string
  width?: number
  height?: number
  thumbHash?: string
  location?: ArticleImageLocation
}

// 約 1m の精度
const coordinateFractionDigits = 5

/** 掛け算で切り捨てると誤差で最後の桁がずれるので文字列で切る */
function truncateCoordinate(degrees: number) {
  const [integer, fraction = ''] = degrees.toFixed(10).split('.')
  return Number(`${integer}.${fraction.slice(0, coordinateFractionDigits)}`)
}

/** parseArticleImageSrc の逆 記事に貼る src を組み立てる */
export function formatArticleImageSrc({
  key,
  width,
  height,
  thumbHash,
  location,
}: ArticleImageSrc) {
  const params = new URLSearchParams()
  if (width) params.set('w', String(width))
  if (height) params.set('h', String(height))
  if (thumbHash) params.set('th', thumbHash)
  if (location) {
    params.set('lat', String(truncateCoordinate(location.lat)))
    params.set('lng', String(truncateCoordinate(location.lng)))
    if (location.direction !== undefined) params.set('dir', String(location.direction))
    if (location.route) params.set('route', location.route)
  }
  const query = params.toString()
  return `/${key}${query ? `?${query}` : ''}`
}

/** クエリの文字列を度数にする */
const DegreesSchema = v.pipe(v.string(), v.decimal(), v.toNumber())

/** 緯度経度が正しくなければ全体を捨て 向きやルートの指定だけが正しくなければその値を捨てる */
const LocationQuerySchema = v.pipe(
  v.object({
    lat: v.pipe(DegreesSchema, v.minValue(-90), v.maxValue(90)),
    lng: v.pipe(DegreesSchema, v.minValue(-180), v.maxValue(180)),
    dir: v.fallback(v.optional(DegreesSchema), undefined),
    route: v.fallback(v.optional(RouteOptionSchema), undefined),
  }),
  v.transform(({ lat, lng, dir, route }): ArticleImageLocation => ({
    lat,
    lng,
    direction: dir,
    route,
  })),
)

/** 記事に書かれた src を画像の key と付加情報に分ける */
export function parseArticleImageSrc(src: string): ArticleImageSrc {
  const [path = '', query] = src.split('?')
  const params = new URLSearchParams(query)
  const location = safeValidateUnknown(LocationQuerySchema, Object.fromEntries(params))
  const toNumber = (value: string | null) => parseInt(value ?? '', 10) || undefined
  return {
    key: path.replace(/^\/+/, ''),
    width: toNumber(params.get('w')),
    height: toNumber(params.get('h')),
    thumbHash: params.get('th') ?? undefined,
    location: location.success ? location.output : undefined,
  }
}
