import { describe, expect, it } from 'vitest'
import { archiveSchema, sourceArchiveSchema } from '../shared/content'

const birthday = {
  title: 'Synthetic birthday',
  opening: ['Synthetic opening'],
  appreciation: ['Synthetic appreciation'],
  writing: [
    {
      quote: 'Synthetic quotation',
      author: 'Synthetic author',
      sourceUrl: 'https://example.com/synthetic-writing',
      response: ['Synthetic response'],
      language: 'en',
    },
  ],
  encouragement: ['Synthetic encouragement'],
  closing: ['Synthetic closing'],
}
const legacy = {
  schemaVersion: 1,
  mode: 'personal',
  greeting: 'Synthetic greeting',
  chapters: { thanks: ['Thanks'], colors: ['Colors'], growth: ['Growth'], closing: ['Closing'] },
  memories: [],
  wishes: [],
  photos: [],
}

describe('two-letter content', () => {
  for (const [name, schema] of [
    ['source', sourceArchiveSchema],
    ['encrypted', archiveSchema],
  ] as const) {
    it(`${name}: preserves birthday and accepts an unchanged legacy archive`, () => {
      expect(schema.parse(legacy)).toEqual(legacy)
      expect(schema.parse({ ...legacy, birthday })).toEqual({ ...legacy, birthday })
    })
    it(`${name}: rejects broken birthday instead of treating it as absent`, () => {
      for (const invalid of [
        null,
        {},
        { ...birthday, opening: [] },
        { ...birthday, writing: [] },
        { ...birthday, unexpected: true },
        { ...birthday, writing: [{ ...birthday.writing[0], language: 'invalid' }] },
        { ...birthday, photoId: 'missing' },
      ])
        expect(schema.safeParse({ ...legacy, birthday: invalid }).success).toBe(false)
    })
    it(`${name}: checks every birthday text field for personal placeholders`, () => {
      const variants = [
        { ...birthday, title: '[TITLE]' },
        ...(['opening', 'appreciation', 'encouragement', 'closing'] as const).map((key) => ({
          ...birthday,
          [key]: ['TODO'],
        })),
        ...(['quote', 'author', 'sourceUrl'] as const).map((key) => ({
          ...birthday,
          writing: [{ ...birthday.writing[0], [key]: '[TEXT]' }],
        })),
        { ...birthday, writing: [{ ...birthday.writing[0], response: ['PLACEHOLDER'] }] },
      ]
      for (const value of variants)
        expect(schema.safeParse({ ...legacy, birthday: value }).success).toBe(false)
    })
    it(`${name}: permits only safe source links and at most two quotations`, () => {
      for (const sourceUrl of [
        'javascript:alert(1)',
        'data:text/html,x',
        '//example.com',
        'https://user:secret@example.com',
        'https://example.com/\nunsafe',
      ])
        expect(
          schema.safeParse({
            ...legacy,
            birthday: { ...birthday, writing: [{ ...birthday.writing[0], sourceUrl }] },
          }).success,
        ).toBe(false)
      expect(
        schema.safeParse({
          ...legacy,
          birthday: { ...birthday, writing: Array(3).fill(birthday.writing[0]) },
        }).success,
      ).toBe(false)
    })
  }
  it('resolves a birthday portrait through the existing source photo collection', () => {
    const source = {
      ...legacy,
      birthday: { ...birthday, photoId: 'portrait' },
      photos: [{ id: 'portrait', source: 'portrait.png', alt: 'Synthetic portrait' }],
    }
    expect(sourceArchiveSchema.parse(source)).toEqual(source)
  })
})
