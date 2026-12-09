import { ImageResponse } from 'next/og'
import { ImageResponseOptions } from 'next/server'

import { mediaImageUrl } from '@trpfrog.net/constants'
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

const CLOUDINARY_UPLOAD_URL = 'https://res.cloudinary.com/trpfrog/image/upload/'

/**
 * サムネイルを OG 画像の大きさに縮めた JPEG の URL にする。原寸の画像を埋め込むと
 * SVG が数 MB になり、描画が重くなるうえ sharp の XML パーサの上限も超える。
 */
export function toOgThumbnailUrl(thumbnail: string | undefined): string | undefined {
  if (!thumbnail) return undefined
  const { width, height } = ogpImageSize
  // 移行前の記事を返す content-server でもビルドできるよう Cloudinary の画像は Cloudinary で縮める
  if (thumbnail.startsWith(CLOUDINARY_UPLOAD_URL)) {
    return thumbnail
      .replace(/\.webp$/, '.jpg')
      .replace(CLOUDINARY_UPLOAD_URL, `${CLOUDINARY_UPLOAD_URL}c_fill,w_${width},h_${height}/`)
  }
  return mediaImageUrl(thumbnail, { width, height, fit: 'cover', format: 'jpeg' })
}

export type OgImagePost = Pick<BlogPost, 'title' | 'subtitle' | 'thumbnail' | 'tags' | 'date'>

export async function loadOgFonts(
  googleFontsApiKey: string | undefined,
): Promise<NonNullable<ImageResponseOptions['fonts']>> {
  const fonts = Object.values(ogFonts as Record<string, { name: string; weight: number }>)
  return Promise.all(
    fonts.map(async font => ({
      name: font.name,
      data: await fetchFont(font.name, font.weight, googleFontsApiKey),
      style: 'normal' as const,
    })),
  )
}

/**
 * 記事の OG 画像を描画する。tools/exportBlogStaticFiles.ts がビルド前に呼び、静的ファイルとして書き出す。
 */
export async function renderOgImage(
  post: OgImagePost,
  fonts: NonNullable<ImageResponseOptions['fonts']>,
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
      fonts,
    },
  )
}
