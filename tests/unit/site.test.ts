import { describe, it, expect } from 'vitest'
import { absoluteUrl } from '../../app/utils/site'
import { cropStyle } from '../../app/utils/album'

describe('absoluteUrl', () => {
  it('joins a path to the site, with or without a trailing slash', () => {
    expect(absoluteUrl('/media/a.jpg', 'https://x.test')).toBe('https://x.test/media/a.jpg')
    expect(absoluteUrl('/media/a.jpg', 'https://x.test/')).toBe('https://x.test/media/a.jpg')
  })
  it('keeps query strings and leaves full addresses alone', () => {
    expect(absoluteUrl('/_vercel/image?url=%2Fa.jpg&w=1280', 'https://x.test')).toBe('https://x.test/_vercel/image?url=%2Fa.jpg&w=1280')
    expect(absoluteUrl('https://cdn.test/a.jpg', 'https://x.test')).toBe('https://cdn.test/a.jpg')
  })
})

describe('cropStyle', () => {
  it('fills the box from the top by default', () => {
    expect(cropStyle()).toMatchObject({ width: '100%', height: '100%', objectPosition: '50% 0%' })
  })
  it('zooms around the focus point without leaving a gap', () => {
    expect(cropStyle({ x: 1, y: 0.5, zoom: 2 })).toMatchObject({ width: '200%', left: '-100%', top: '-50%' })
  })
})
