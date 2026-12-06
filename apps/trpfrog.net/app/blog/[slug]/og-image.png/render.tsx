import { ImageResponse } from 'next/og'
import { ImageResponseOptions } from 'next/server'

import consola from 'consola'

import type { BlogPost } from '@trpfrog.net/posts'

import { splitIntoPhrases } from '@/lib/budoux'
import { fetchFont } from '@/lib/fetchFont'

import {
  OgAttribute,
  OgAttributesWrapper,
  OgBody,
  OgGradientBackground,
  OgSubtitle,
  OgThumbnail,
  OgTitleWrapper,
  OgTrpFrogIcon,
  OgWhiteBackground,
  OgWindow,
} from './components'
import { ogFonts, ogpImageSize } from './variables'

/**
 * サムネイルを OG 画像の大きさに縮めた JPEG の URL にする。原寸の画像を埋め込むと
 * SVG が数 MB になり、描画が重くなるうえ sharp の XML パーサの上限も超える。
 */
function toOgThumbnailUrl(thumbnail: string | undefined): string | undefined {
  if (!thumbnail) return undefined
  const jpeg = thumbnail.replace(/\.webp$/, '.jpg')
  const { width, height } = ogpImageSize
  return jpeg.replace(
    'https://res.cloudinary.com/trpfrog/image/upload/',
    `https://res.cloudinary.com/trpfrog/image/upload/c_fill,w_${width},h_${height}/`,
  )
}

export type OgImagePost = Pick<BlogPost, 'title' | 'subtitle' | 'thumbnail' | 'tags' | 'date'>

export async function loadOgFonts(
  googleFontsApiKey: string | undefined,
): Promise<NonNullable<ImageResponseOptions['fonts']>> {
  const fonts = Object.values(ogFonts as Record<string, { name: string; weight: number }>)
  const results = await Promise.allSettled(
    fonts.map(font => fetchFont(font.name, font.weight, googleFontsApiKey)),
  )
  return results.flatMap((result, i) => {
    if (result.status === 'rejected') {
      consola.error('Failed to fetch font', result.reason)
      return []
    }
    return [{ name: fonts[i].name, data: result.value, style: 'normal' as const }]
  })
}

/**
 * 記事の OG 画像を描画する。Next の実行環境に依存しないので、ビルド前に
 * tools/exportBlogStaticFiles.ts から呼んで静的ファイルとして書き出せる。
 */
export async function renderOgImage(
  post: OgImagePost,
  options: Pick<ImageResponseOptions, 'headers' | 'fonts'>,
): Promise<ImageResponse> {
  const { title, subtitle, tags, date } = post
  const thumbnail = toOgThumbnailUrl(post.thumbnail)
  const Background = thumbnail ? OgGradientBackground : OgWhiteBackground

  return new ImageResponse(
    <OgBody>
      <OgWindow>
        <OgThumbnail src={thumbnail} />
        <Background>
          <OgTitleWrapper>
            <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
              {splitIntoPhrases(title).map((str, i) => (
                <span key={i}>{str}</span>
              ))}
            </span>
            {subtitle && <OgSubtitle>{subtitle}</OgSubtitle>}
          </OgTitleWrapper>
          <OgAttributesWrapper>
            <OgAttribute>{date}</OgAttribute>
            {tags.map(tag => (
              <OgAttribute key={tag}>#{tag}</OgAttribute>
            ))}
          </OgAttributesWrapper>
        </Background>
      </OgWindow>
      <OgTrpFrogIcon size={100} pos={{ x: 38, y: 38 }} />
    </OgBody>,
    {
      ...ogpImageSize,
      ...options,
    },
  )
}
