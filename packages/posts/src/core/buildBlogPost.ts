import * as v from 'valibot'

import { validate, validateUnknown, InferSchemaInput } from '@trpfrog.net/utils'
import { vNarrowInputType } from '@trpfrog.net/utils/valibot'

import {
  computeReadTimeSecondFrom,
  ReadTimeOptionSchema,
} from '../time/computeReadTimeSecondFrom.ts'
import {
  BLOG_PAGE_NUMBER__1,
  BlogFrontMatterSchema,
  BlogPageNumber,
  BlogPageNumberSchema,
  BlogPost,
} from './blogPost.ts'
import { parseFrontMatter, stringifyFrontMatter } from './frontMatter.ts'
import { preprocess } from './preprocess.ts'

const BlogPostBuildOptionSchema = v.object({
  pagePos1Indexed: v.optional(
    vNarrowInputType<BlogPageNumber>(BlogPageNumberSchema),
    BLOG_PAGE_NUMBER__1,
  ),
  showPreviewCheckpoint: v.optional(v.boolean(), false),
  previewContentId: v.optional(v.string()),
  metadataOnly: v.optional(v.boolean(), false),
  readTimeOption: v.optional(ReadTimeOptionSchema),
})

export class InvalidPagePositionError extends Error {
  constructor(pagePosition: unknown) {
    super(`Invalid page position: ${String(pagePosition)}`)
  }
}

export type BlogPostBuildOption = InferSchemaInput<typeof BlogPostBuildOptionSchema>

export function buildBlogPost(
  slug: string,
  markdownString: string,
  _options?: BlogPostBuildOption,
): BlogPost {
  const options = validate(BlogPostBuildOptionSchema, _options ?? {})

  const { attrs, body } = parseFrontMatter(markdownString)

  const frontMatter = validateUnknown(BlogFrontMatterSchema, attrs)
  // 地図のある記事をタグから探せるようにする
  const tags =
    frontMatter.minimap === 'enabled' && !frontMatter.tags.includes('ミニマップ')
      ? [...frontMatter.tags, 'ミニマップ']
      : frontMatter.tags

  const numberOfPhotos = body.split('\n').filter(e => /^(!\[)|(<img)|(image[234]?:)/.test(e)).length

  const pageContent = options?.metadataOnly ? [] : preprocess(body, options.pagePos1Indexed)

  const pageBreakRegex = /<!--+ page break --+>/g
  const numberOfPages = body.split(pageBreakRegex).length

  if (typeof options.pagePos1Indexed === 'number' && options.pagePos1Indexed > numberOfPages) {
    throw new InvalidPagePositionError(options.pagePos1Indexed)
  }

  const post = {
    slug,
    ...frontMatter,
    tags,
    content: pageContent,
    numberOfPages,
    currentPage: options.pagePos1Indexed,
    readTime: computeReadTimeSecondFrom(body, options.readTimeOption),
    numberOfPhotos,
    previewContentId: options?.previewContentId,
    // temporary, will be overwritten below
    markdown: '',
  }
  // Compose markdown from front matter + current content
  post.markdown = blogPostToMarkdown(post)

  return post
}

export const blogPostToMarkdown = (blogPost: BlogPost) => {
  const { content, ...rest } = blogPost
  const frontMatter = {
    ...validate(BlogFrontMatterSchema, rest),
    page: blogPost.currentPage as BlogPageNumber | undefined,
  }
  if (blogPost.currentPage === 'all') {
    delete frontMatter.page
  }
  return stringifyFrontMatter(content.join('\n\n<!-- page break -->\n\n'), frontMatter)
}
