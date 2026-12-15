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
  it('preserves optional language, dated passages and memory dates in both contracts', () => {
    const source = {
      ...sampleArchive(),
      language: 'id',
      chapters: {
        ...sampleArchive().chapters,
        colors: [
          {
            title: 'Synthetic note',
            dateLabel: '12 Januari 2030',
            paragraphs: ['First paragraph', 'Second paragraph'],
          },
        ],
      },
      memories: [
        {
          id: 'dated',
          title: 'Synthetic memory',
          dateLabel: '13 Januari 2030',
          caption: 'First paragraph\n\nSecond paragraph',
        },
      ],
    }
    expect(archiveSchema.parse(source)).toEqual(source)
    expect(sourceArchiveSchema.parse(source)).toEqual(source)
  })
  it('rejects malformed passages and placeholders in every new personal field', () => {
    const personal = {
      ...sampleArchive(),
      mode: 'personal',
      greeting: 'Synthetic greeting',
      chapters: {
        thanks: ['Thanks'],
        colors: ['Colors'],
        growth: ['Growth'],
        closing: ['Closing'],
      },
    }
    for (const schema of [archiveSchema, sourceArchiveSchema]) {
      for (const note of [
        { title: 'Title', paragraphs: [] },
        { title: '[REQUIRED]', paragraphs: ['Text'] },
        { dateLabel: 'TBD', paragraphs: ['Text'] },
        { paragraphs: ['PLACEHOLDER'] },
        { paragraphs: ['Text'], html: '<b>Text</b>' },
      ])
        expect(
          schema.safeParse({ ...personal, chapters: { ...personal.chapters, colors: [note] } })
            .success,
        ).toBe(false)
      expect(schema.safeParse({ ...personal, language: 'unknown' }).success).toBe(false)
      expect(
        schema.safeParse({
          ...personal,
          memories: [{ id: 'one', title: 'Title', dateLabel: '[DATE_REQUIRED]', caption: 'Text' }],
        }).success,
      ).toBe(false)
    }
  })
  it('supports separate deck and film collections without changing legacy memories', () => {
    const memories = [
      { id: 'deck', title: 'Deck title', caption: 'Deck caption' },
      { id: 'film', title: 'Film title', caption: 'Film caption', collection: 'film' },
    ]
    expect(archiveSchema.parse({ ...sampleArchive(), memories }).memories).toEqual(memories)
    expect(sourceArchiveSchema.parse({ ...sampleArchive(), memories }).memories).toEqual(memories)
    expect(
      archiveSchema.safeParse({
        ...sampleArchive(),
        memories: [{ ...memories[0], collection: 'unknown' }],
      }).success,
    ).toBe(false)
  })
  it('rejects sharing one photograph between the deck and film in source and encrypted content', () => {
    const memories = [
      { id: 'deck', title: 'Deck', caption: 'Caption', photoId: 'same' },
      { id: 'film', title: 'Film', caption: 'Caption', photoId: 'same', collection: 'film' },
    ]
    expect(
      sourceArchiveSchema.safeParse({
        ...sampleArchive(),
        memories,
        photos: [{ id: 'same', source: 'photo.jpg', alt: 'Synthetic image' }],
      }).success,
    ).toBe(false)
    expect(
      archiveSchema.safeParse({
        ...sampleArchive(),
        memories,
        photos: [
          {
            id: 'same',
            file: 'a'.repeat(32) + '.bin',
            thumbnailFile: 'b'.repeat(32) + '.bin',
            mime: 'image/webp',
            width: 10,
            height: 10,
            alt: 'Synthetic image',
          },
        ],
      }).success,
    ).toBe(false)
  })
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
