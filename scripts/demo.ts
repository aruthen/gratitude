import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { encryptArchive, encryptAsset } from '../shared/crypto.ts'
import type { ArchiveContent } from '../shared/content'

export async function createDemo(
  options: { birthday?: boolean; mixedRatios?: boolean; remainingPhotos?: number } = {},
) {
  const password = randomBytes(32).toString('base64url')
  const photos = Array.from({ length: 6 + (options.remainingPhotos ?? 0) }, (_, index) => ({
    id: `photo-${index}`,
    file: `${randomBytes(16).toString('hex')}.bin`,
    thumbnailFile: `${randomBytes(16).toString('hex')}.bin`,
    mime: 'image/webp' as const,
    width: options.mixedRatios && index % 2 ? 700 : 900,
    height: options.mixedRatios && index % 2 ? 900 : 700,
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
    memories: photos.slice(0, 6).map((photo, index) => ({
      id: `memory-${index}`,
      title:
        index < 3
          ? ['A place for a little moment', 'Something worth remembering', 'An ordinary day'][
              index
            ]!
          : `Film study ${index - 2}`,
      caption:
        '[MEMORY_PHOTO_REQUIRED] This is a synthetic illustration, not a shared memory. Add an owner-supplied photograph and its true caption here.',
      photoId: photo.id,
      ...(index >= 3 ? { collection: 'film' as const } : {}),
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
    ...(options.birthday
      ? {
          birthday: {
            title: '[Synthetic birthday]',
            opening: ['[Synthetic birthday opening]'],
            appreciation: ['[Synthetic appreciation of the recipient]'],
            writing: [
              {
                quote: '[Synthetic quotation; replace with an approved excerpt]',
                author: '[Synthetic author]',
                sourceUrl: 'https://example.com/synthetic-writing',
                response: ['[Synthetic personal response]'],
              },
            ],
            encouragement: ['[Synthetic encouragement]'],
            closing: ['[Synthetic birthday wish]'],
            photoId: photos[0]!.id,
          },
        }
      : {}),
  }
  const { envelope, key } = await encryptArchive(archive, password)
  const assets = new Map<string, Buffer>()
  const palettes = [
    ['#c4bfab', '#e8dfcd', '#8a947c'],
    ['#d0b1a1', '#efe2cc', '#a57867'],
    ['#a8b4b4', '#dedfce', '#768d8c'],
  ]
  for (const [index, photo] of photos.entries()) {
    const [ground, paper, shape] = palettes[index % palettes.length]!
    const motif =
      index < 3
        ? `<circle cx="450" cy="300" r="125" fill="${shape}"/><path d="M230 550L450 330L670 550Z" fill="${ground}"/>`
        : `<rect x="220" y="210" width="230" height="310" rx="100" fill="${shape}"/><circle cx="570" cy="390" r="125" fill="${ground}"/>`
    const svg = `<svg width="900" height="700" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="700" fill="${ground}"/><rect x="150" y="105" width="600" height="490" fill="${paper}"/>${motif}<text x="450" y="640" text-anchor="middle" font-family="sans-serif" font-size="16" letter-spacing="4" fill="#35332f">SAMPLE ILLUSTRATION ${index + 1}</text></svg>`
    const full = await sharp(Buffer.from(svg))
      .resize(photo.width, photo.height)
      .webp({ quality: 80 })
      .toBuffer()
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
