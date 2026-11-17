import { describe, expect, it } from 'vitest'
import { archiveSchema, sourceArchiveSchema } from '../shared/content'

export function sampleArchive() {
  return {
    schemaVersion: 1 as const,
    mode: 'demo' as const,
    greeting: '[Synthetic greeting]',
    chapters: {
      thanks: ['[Synthetic thanks]'],
      colors: ['[Synthetic colors]'],
      growth: ['[Synthetic growth]'],
      closing: ['[Synthetic closing]'],
    },
    memories: [],
    wishes: [],
    photos: [],
  }
}

describe('archive validation', () => {
  it('accepts explicit synthetic content', () =>
    expect(archiveSchema.parse(sampleArchive())).toEqual(sampleArchive()))
  it('rejects personal placeholders', () =>
    expect(archiveSchema.safeParse({ ...sampleArchive(), mode: 'personal' }).success).toBe(false))
  it('rejects duplicate IDs and unresolved photo references', () => {
    expect(
      archiveSchema.safeParse({
        ...sampleArchive(),
        memories: [{ id: 'one', title: 'Title', caption: 'Caption', photoId: 'missing' }],
      }).success,
    ).toBe(false)
    expect(
      archiveSchema.safeParse({
        ...sampleArchive(),
        wishes: [
          { id: 'one', title: 'Title', paragraphs: ['Text'] },
          { id: 'one', title: 'Title', paragraphs: ['Text'] },
        ],
      }).success,
    ).toBe(false)
  })
  it.each(['../secret', '/secret', 'https://example.com/photo', 'a/../../secret', 'a\\secret'])(
    'rejects unsafe source photo %s',
    (source) => {
      expect(
        sourceArchiveSchema.safeParse({
          ...sampleArchive(),
          photos: [{ id: 'photo', source, alt: 'Synthetic image' }],
        }).success,
      ).toBe(false)
    },
  )
  it('rejects external encrypted assets and unknown fields', () => {
    expect(archiveSchema.safeParse({ ...sampleArchive(), extra: 'no' }).success).toBe(false)
    expect(
      archiveSchema.safeParse({
        ...sampleArchive(),
        photos: [
          {
            id: 'photo',
            file: 'https://example.com/photo',
            thumbnailFile: 'x',
            mime: 'image/webp',
            width: 10,
            height: 10,
            alt: 'Synthetic',
          },
        ],
      }).success,
    ).toBe(false)
  })
})
