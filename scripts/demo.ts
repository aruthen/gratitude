import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { encryptArchive, encryptAsset } from '../shared/crypto.ts'
import type { ArchiveContent } from '../shared/content'

export async function createDemo() {
  const password = randomBytes(32).toString('base64url')
  const photos = [0, 1, 2].map((index) => ({
    id: `photo-${index}`,
    file: `${randomBytes(16).toString('hex')}.bin`,
    thumbnailFile: `${randomBytes(16).toString('hex')}.bin`,
    mime: 'image/webp' as const,
    width: 900,
    height: 700,
    alt: `Synthetic geometric illustration ${index + 1}; replace with an owner-supplied photograph.`,
  }))
  const archive: ArchiveContent = {
    schemaVersion: 1,
    mode: 'demo',
    greeting: '[PERSONAL_GREETING_REQUIRED]',
    chapters: {
      thanks: [
        '[PERSONAL_LETTER_REQUIRED]',
        'This is a space for your own words: what you appreciate, and why you wanted to keep these memories. No personal story has been added.',
      ],
      colors: [
        '[PERSONAL_LETTER_REQUIRED]',
        'Add a true reflection on the difference this person made. A small, specific observation is enough.',
      ],
      growth: [
        '[PERSONAL_LETTER_REQUIRED]',
        'Write in your own words about respect, individual growth, and wishing someone well, without asking for anything in return.',
      ],
      closing: [
        '[PERSONAL_CLOSING_REQUIRED]',
        'A final thank-you, in your own words. Nothing asked. Nothing owed.',
      ],
    },
    memories: photos.map((photo, index) => ({
      id: `memory-${index}`,
      title: ['A place for a little moment', 'Something worth remembering', 'An ordinary day'][
        index
      ]!,
      caption:
        '[MEMORY_PHOTO_REQUIRED] This is a synthetic illustration, not a shared memory. Add an owner-supplied photograph and its true caption here.',
      photoId: photo.id,
    })),
    wishes: [
      { id: 'wish-1', title: 'On difficult days', paragraphs: ['[PERSONAL_WISH_REQUIRED]'] },
      {
        id: 'wish-2',
        title: 'When you’re proud of yourself',
        paragraphs: ['[PERSONAL_WISH_REQUIRED]'],
      },
      {
        id: 'wish-3',
        title: 'When things feel uncertain',
        paragraphs: ['[PERSONAL_WISH_REQUIRED]'],
      },
    ],
    photos,
  }
  const { envelope, key } = await encryptArchive(archive, password)
  const assets = new Map<string, Buffer>()
  const palettes = [
    ['#c4bfab', '#e8dfcd', '#8a947c'],
    ['#d0b1a1', '#efe2cc', '#a57867'],
    ['#a8b4b4', '#dedfce', '#768d8c'],
  ]
  for (const [index, photo] of photos.entries()) {
    const [ground, paper, shape] = palettes[index]!
    const svg = `<svg width="900" height="700" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="700" fill="${ground}"/><rect x="150" y="105" width="600" height="490" fill="${paper}"/><circle cx="450" cy="300" r="125" fill="${shape}"/><path d="M230 550L450 330L670 550Z" fill="${ground}"/><text x="450" y="640" text-anchor="middle" font-family="sans-serif" font-size="16" letter-spacing="4" fill="#35332f">SAMPLE ILLUSTRATION ${index + 1}</text></svg>`
    const full = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer()
    const thumbnail = await sharp(full).resize({ width: 180 }).webp({ quality: 70 }).toBuffer()
    assets.set(
      photo.file,
      Buffer.from(
        await encryptAsset(new Uint8Array(full), key, envelope.publicationId, photo.file),
      ),
    )
    assets.set(
      photo.thumbnailFile,
      Buffer.from(
        await encryptAsset(
          new Uint8Array(thumbnail),
          key,
          envelope.publicationId,
          photo.thumbnailFile,
        ),
      ),
    )
  }
  return { password, envelope, assets, archive }
}
