import { describe, expect, it } from 'vite-plus/test'

import {
  BLOG_PAGE_NUMBER__1,
  BLOG_PAGE_NUMBER__ALL,
  BlogSinglePageNumberSchema,
} from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { photoLocation } from '../photoLocation.fixture'
import { matchAnchors } from './photoAnchors'

const page2 = validate(BlogSinglePageNumberSchema, 2)
// 緯度 0.001 度はおよそ 111m
const point = (id: string, lat: number, direction?: number, page = 1) =>
  photoLocation({ id, page, lat, lng: 139, direction })
const locations = [point('a', 35, 10), point('b', 35.001, 20), point('c', 35.5, 30)]

describe('matchAnchors', () => {
  const figure = (key: string, top: number) => ({ key, top, bottom: top + 10 })

  it('そのページの地点から順に対応づける', () => {
    const paged = [point('a', 35), point('b', 35, undefined, 2)]
    expect(matchAnchors(paged, page2, [figure('b', 100)])).toEqual([
      expect.objectContaining({ index: 1, top: 100, bottom: 110 }),
    ])
    expect(
      matchAnchors(paged, BLOG_PAGE_NUMBER__1, [figure('a', 0), figure('b', 100)]).map(
        a => a.index,
      ),
    ).toEqual([0])
  })

  it('同じ画像が 2 回出てきたら別の地点に割り当てる', () => {
    const twice = [point('a', 35), point('a', 35.001)]
    expect(
      matchAnchors(twice, BLOG_PAGE_NUMBER__ALL, [figure('a', 0), figure('a', 50)]).map(
        a => a.index,
      ),
    ).toEqual([0, 1])
  })

  it('位置を持たない画像は飛ばす', () => {
    expect(
      matchAnchors(locations, BLOG_PAGE_NUMBER__ALL, [figure('x', 0), figure('b', 50)]).map(
        a => a.index,
      ),
    ).toEqual([1])
  })
})
