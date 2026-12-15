import { z } from 'zod'

const text = z
  .string()
  .min(1)
  .max(12_000)
  .refine((value) => value.trim().length > 0, 'Text is required')
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const paragraphs = z.array(text).min(1).max(40)
const sourceUrl = z
  .string()
  .max(2_000)
  .refine((value) => {
    if (
      /\s/.test(value) ||
      Array.from(value).some(
        (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
      )
    )
      return false
    try {
      const url = new URL(value)
      return url.protocol === 'https:' && !url.username && !url.password
    } catch {
      return false
    }
  }, 'A safe HTTPS source is required')
const birthdaySchema = z
  .object({
    title: text,
    opening: paragraphs,
    appreciation: paragraphs,
    writing: z
      .array(
        z
          .object({
            quote: text,
            author: text,
            sourceUrl,
            language: z.enum(['id', 'en']).optional(),
            response: paragraphs,
          })
          .strict(),
      )
      .min(1)
      .max(2),
    encouragement: paragraphs,
    closing: paragraphs,
    photoId: id.optional(),
  })
  .strict()
const dateLabel = text.refine((value) => value.length <= 160, 'Date label is too long')
const passageSchema = z.union([
  text,
  z.object({ title: text.optional(), dateLabel: dateLabel.optional(), paragraphs }).strict(),
])
const passages = z.array(passageSchema).min(1).max(40)
export const assetFileSchema = z.string().regex(/^[a-f0-9]{32}\.bin$/)
const memorySchema = z
  .object({
    id,
    title: text,
    caption: text,
    dateLabel: dateLabel.optional(),
    photoId: id.optional(),
    collection: z.enum(['deck', 'film']).optional(),
  })
  .strict()
const wishSchema = z.object({ id, title: text, paragraphs }).strict()
const photoSchema = z
  .object({
    id,
    file: assetFileSchema,
    thumbnailFile: assetFileSchema,
    mime: z.literal('image/webp'),
    width: z.number().int().min(1).max(4096),
    height: z.number().int().min(1).max(4096),
    alt: text,
  })
  .strict()
const sourcePath = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) =>
      !value.startsWith('/') &&
      !/[\\:]/.test(value) &&
      Array.from(value).every((character) => character.charCodeAt(0) >= 32) &&
      value.split('/').every((part) => part !== '.' && part !== '..' && part.length > 0),
    'Contained local path required',
  )
const sourcePhotoSchema = z.object({ id, source: sourcePath, alt: text }).strict()
const soundtrackFields = { letter: z.enum(['gratitude', 'birthday']), title: text, artist: text }
const videoFields = { id, title: text, caption: text }
const duration = z.number().positive().max(3600)
const soundtrackSchema = z
  .object({ ...soundtrackFields, file: assetFileSchema, mime: z.literal('audio/mp4'), duration })
  .strict()
const videoSchema = z
  .object({
    ...videoFields,
    file: assetFileSchema,
    mime: z.literal('video/mp4'),
    duration,
    width: z.number().int().min(1).max(1280),
    height: z.number().int().min(1).max(1280),
  })
  .strict()
const sourceSoundtrackSchema = z.object({ ...soundtrackFields, source: sourcePath }).strict()
const sourceVideoSchema = z.object({ ...videoFields, source: sourcePath }).strict()
const base = {
  schemaVersion: z.literal(1),
  mode: z.enum(['demo', 'personal']),
  greeting: text,
  language: z.enum(['id', 'en']).optional(),
  chapters: z
    .object({ thanks: passages, colors: passages, growth: passages, closing: passages })
    .strict(),
  memories: z.array(memorySchema).max(200),
  wishes: z.array(wishSchema).max(100),
  birthday: birthdaySchema.optional(),
}

type ContentForChecks = {
  mode: 'demo' | 'personal'
  greeting: string
  chapters: Record<string, Passage[]>
  memories: z.infer<typeof memorySchema>[]
  wishes: z.infer<typeof wishSchema>[]
  photos: { id: string; alt: string; file?: string; thumbnailFile?: string }[]
  birthday?: z.infer<typeof birthdaySchema>
  soundtracks?: { letter: string; title: string; artist: string; file?: string }[]
  videos?: { id: string; title: string; caption: string; file?: string }[]
}
function validateRelations(content: ContentForChecks, context: z.RefinementCtx) {
  const invalid = (message: string) => context.addIssue({ code: 'custom', message })
  for (const collection of [
    content.memories,
    content.wishes,
    content.photos,
    content.videos ?? [],
  ]) {
    if (new Set(collection.map((entry) => entry.id)).size !== collection.length)
      invalid('Duplicate identifiers')
  }
  const letters = content.soundtracks?.map((track) => track.letter) ?? []
  if (new Set(letters).size !== letters.length) invalid('Duplicate letter soundtracks')
  const photoIds = new Set(content.photos.map((photo) => photo.id))
  if (content.memories.some((memory) => memory.photoId && !photoIds.has(memory.photoId)))
    invalid('Unresolved photo reference')
  if (content.birthday?.photoId && !photoIds.has(content.birthday.photoId))
    invalid('Unresolved birthday photo reference')
  const deckPhotos = new Set(
    content.memories
      .filter((memory) => memory.collection !== 'film')
      .map((memory) => memory.photoId)
      .filter(Boolean),
  )
  if (
    content.memories.some(
      (memory) => memory.collection === 'film' && memory.photoId && deckPhotos.has(memory.photoId),
    )
  )
    invalid('Deck and film must use different photographs')
  const files = [
    ...content.photos.flatMap((photo) =>
      photo.file && photo.thumbnailFile ? [photo.file, photo.thumbnailFile] : [],
    ),
    ...[...(content.videos ?? []), ...(content.soundtracks ?? [])].flatMap((media) =>
      media.file ? [media.file] : [],
    ),
  ]
  if (new Set(files).size !== files.length) invalid('Duplicate asset filenames')
  if (content.mode === 'personal') {
    const values = [
      content.greeting,
      ...Object.values(content.chapters).flatMap((entries) =>
        entries.flatMap((entry) =>
          typeof entry === 'string'
            ? [entry]
            : [entry.title ?? '', entry.dateLabel ?? '', ...entry.paragraphs],
        ),
      ),
      ...content.memories.flatMap((memory) => [
        memory.title,
        memory.caption,
        memory.dateLabel ?? '',
      ]),
      ...content.wishes.flatMap((wish) => [wish.title, ...wish.paragraphs]),
      ...content.photos.map((photo) => photo.alt),
      ...(content.soundtracks ?? []).flatMap((track) => [track.title, track.artist]),
      ...(content.videos ?? []).flatMap((video) => [video.title, video.caption]),
      ...(content.birthday
        ? [
            content.birthday.title,
            ...content.birthday.opening,
            ...content.birthday.appreciation,
            ...content.birthday.writing.flatMap((writing) => [
              writing.quote,
              writing.author,
              writing.sourceUrl,
              ...writing.response,
            ]),
            ...content.birthday.encouragement,
            ...content.birthday.closing,
          ]
        : []),
    ]
    if (values.some((value) => /\[[^\]]*\]|\b(?:TODO|TBD|PLACEHOLDER)\b/i.test(value)))
      invalid('Personal content contains placeholders')
  }
}

export const archiveSchema = z
  .object({
    ...base,
    photos: z.array(photoSchema).max(200),
    soundtracks: z.array(soundtrackSchema).max(2).optional(),
    videos: z.array(videoSchema).max(100).optional(),
  })
  .strict()
  .superRefine(validateRelations)
export const sourceArchiveSchema = z
  .object({
    ...base,
    photos: z.array(sourcePhotoSchema).max(200),
    soundtracks: z.array(sourceSoundtrackSchema).max(2).optional(),
    videos: z.array(sourceVideoSchema).max(100).optional(),
  })
  .strict()
  .superRefine(validateRelations)
export type ArchiveContent = z.infer<typeof archiveSchema>
export type SourceArchive = z.infer<typeof sourceArchiveSchema>
export type Photo = z.infer<typeof photoSchema>
export type Memory = z.infer<typeof memorySchema>
export type Wish = z.infer<typeof wishSchema>
export type Passage = z.infer<typeof passageSchema>
export type Birthday = z.infer<typeof birthdaySchema>
export type Soundtrack = z.infer<typeof soundtrackSchema>
export type Video = z.infer<typeof videoSchema>
