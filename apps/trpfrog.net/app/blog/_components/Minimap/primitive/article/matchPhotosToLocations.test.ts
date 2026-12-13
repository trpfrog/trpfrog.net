import { describe, expect, it } from 'vite-plus/test'

import {
  BLOG_PAGE_NUMBER__1,
  BLOG_PAGE_NUMBER__ALL,
  BlogSinglePageNumberSchema,
} from '@trpfrog.net/posts'
import { validate } from '@trpfrog.net/utils'

import { photoLocation } from '../photoLocation.fixture'
import { matchPhotosToLocations } from './matchPhotosToLocations'

const page2 = validate(BlogSinglePageNumberSchema, 2)
// 緯度 0.001 度はおよそ 111m
const point = (id: string, lat: number, direction?: number, page = 1) =>
  photoLocation({ id, page, lat, lng: 139, direction })
const locations = [point('a', 35, 10), point('b', 35.001, 20), point('c', 35.5, 30)]

describe('matchPhotosToLocations', () => {
  const element = document.createElement('div')
  const figure = (key: string, top: number) => ({
    key,
    element,
    bounds: { top, bottom: top + 10 },
  })

  it('そのページの地点から順に対応づける', () => {
    const paged = [point('a', 35), point('b', 35, undefined, 2)]
    expect(matchPhotosToLocations(paged, page2, [figure('b', 100)])).toEqual([
      { element, bounds: { top: 100, bottom: 110 }, location: { id: 'b', index: 1 } },
    ])
    expect(
      matchPhotosToLocations(paged, BLOG_PAGE_NUMBER__1, [figure('a', 0), figure('b', 100)]).map(
        a => a.location?.index,
      ),
    ).toEqual([0, undefined])
  })

  it('同じ画像が 2 回出てきたら別の地点に割り当てる', () => {
    const twice = [point('a', 35), point('a', 35.001)]
    expect(
      matchPhotosToLocations(twice, BLOG_PAGE_NUMBER__ALL, [figure('a', 0), figure('a', 50)]).map(
        a => a.location?.index,
      ),
    ).toEqual([0, 1])
  })

  it('閉じた折りたたみの中の写真も 同じ画像の何回目かに数える', () => {
    const twice = [point('a', 35), point('a', 35.001)]
    const photos = [{ key: 'a', element }, figure('a', 50)]
    expect(matchPhotosToLocations(twice, BLOG_PAGE_NUMBER__ALL, photos)).toMatchObject([
      { bounds: undefined, location: { index: 0 } },
      { bounds: { top: 50 }, location: { index: 1 } },
    ])
  })

  it('撮影地点のない画像は location を持たずに残る', () => {
    expect(
      matchPhotosToLocations(locations, BLOG_PAGE_NUMBER__ALL, [
        figure('x', 0),
        figure('b', 50),
      ]).map(a => a.location?.index),
    ).toEqual([undefined, 1])
  })
})
