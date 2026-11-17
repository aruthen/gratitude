import { z } from 'zod'

const text = z
  .string()
  .min(1)
  .max(12_000)
  .refine((value) => value.trim().length > 0, 'Text is required')
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/)
const paragraphs = z.array(text).min(1).max(40)
export const assetFileSchema = z.string().regex(/^[a-f0-9]{32}\.bin$/)
const memorySchema = z.object({ id, title: text, caption: text, photoId: id.optional() }).strict()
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
const base = {
  schemaVersion: z.literal(1),
  mode: z.enum(['demo', 'personal']),
  greeting: text,
  chapters: z
    .object({ thanks: paragraphs, colors: paragraphs, growth: paragraphs, closing: paragraphs })
    .strict(),
  memories: z.array(memorySchema).max(200),
  wishes: z.array(wishSchema).max(100),
}

type ContentForChecks = {
  mode: 'demo' | 'personal'
  greeting: string
  chapters: Record<string, string[]>
  memories: z.infer<typeof memorySchema>[]
  wishes: z.infer<typeof wishSchema>[]
  photos: { id: string; alt: string; file?: string; thumbnailFile?: string }[]
}
function validateRelations(content: ContentForChecks, context: z.RefinementCtx) {
  const invalid = (message: string) => context.addIssue({ code: 'custom', message })
  for (const collection of [content.memories, content.wishes, content.photos]) {
    if (new Set(collection.map((entry) => entry.id)).size !== collection.length)
      invalid('Duplicate identifiers')
  }
  const photoIds = new Set(content.photos.map((photo) => photo.id))
  if (content.memories.some((memory) => memory.photoId && !photoIds.has(memory.photoId)))
    invalid('Unresolved photo reference')
  const files = content.photos.flatMap((photo) =>
    photo.file && photo.thumbnailFile ? [photo.file, photo.thumbnailFile] : [],
  )
  if (new Set(files).size !== files.length) invalid('Duplicate asset filenames')
  if (content.mode === 'personal') {
    const values = [
      content.greeting,
      ...Object.values(content.chapters).flat(),
      ...content.memories.flatMap((memory) => [memory.title, memory.caption]),
      ...content.wishes.flatMap((wish) => [wish.title, ...wish.paragraphs]),
      ...content.photos.map((photo) => photo.alt),
    ]
    if (values.some((value) => /\[[^\]]*\]|\b(?:TODO|TBD|PLACEHOLDER)\b/i.test(value)))
      invalid('Personal content contains placeholders')
  }
}

export const archiveSchema = z
  .object({ ...base, photos: z.array(photoSchema).max(200) })
  .strict()
  .superRefine(validateRelations)
export const sourceArchiveSchema = z
  .object({ ...base, photos: z.array(sourcePhotoSchema).max(200) })
  .strict()
  .superRefine(validateRelations)
export type ArchiveContent = z.infer<typeof archiveSchema>
export type SourceArchive = z.infer<typeof sourceArchiveSchema>
export type Photo = z.infer<typeof photoSchema>
export type Memory = z.infer<typeof memorySchema>
export type Wish = z.infer<typeof wishSchema>
