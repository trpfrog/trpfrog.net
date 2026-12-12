import {
  BlogSinglePageNumberSchema,
  type PostImageLocation,
  type PostPhotoId,
} from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

type Fixture = Omit<PostImageLocation, 'id' | 'key' | 'page'> & {
  id: string
  key?: string
  page?: number
}

export const photoLocation = ({ id, key = id, page = 1, ...rest }: Fixture): PostImageLocation => ({
  ...rest,
  id: id as PostPhotoId,
  key,
  page: validate(BlogSinglePageNumberSchema, page),
})
