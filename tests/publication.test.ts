import { mkdtemp, mkdir, readFile, readdir, rm, rename, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import * as childProcess from 'node:child_process'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  promotePublication,
  publishArchive,
  validateSource,
  verifyPublication,
} from '../scripts/publication'
import { decryptArchive, decryptAsset } from '../shared/crypto'
import * as cryptoModule from '../shared/crypto'

vi.mock('node:child_process', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:child_process')>()
  return { ...original, execFileSync: vi.fn(original.execFileSync) }
})

const directories: string[] = []
afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  )
})
async function setup() {
  const directory = await mkdtemp(join(tmpdir(), 'gratitude-synthetic-'))
  directories.push(directory)
  const source = join(directory, 'archive.json')
  const archive = {
    schemaVersion: 1,
    mode: 'demo',
    language: 'id',
    greeting: '[Synthetic greeting]',
    chapters: {
      thanks: ['[Synthetic]'],
      colors: [
        {
          title: '[Synthetic title]',
          dateLabel: '12 January 2030',
          paragraphs: ['[Synthetic first]', '[Synthetic second]'],
        },
      ],
      growth: ['[Synthetic]'],
      closing: ['[Synthetic]'],
    },
    memories: [
      {
        id: 'one',
        title: '[Synthetic]',
        caption: '[Synthetic]',
        dateLabel: '12 January 2030',
        photoId: 'photo',
        collection: 'film',
      },
    ],
    wishes: [],
    photos: [{ id: 'photo', source: 'image.png', alt: '[Synthetic pixels]' }],
  }
  await sharp({ create: { width: 16, height: 12, channels: 3, background: '#ddd' } })
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD0: { Artist: 'Synthetic metadata marker' } })
    .png()
    .toFile(join(directory, 'image.png'))
  await writeFile(source, JSON.stringify(archive))
  return {
    directory,
    source,
    archive,
    output: join(directory, 'published'),
    password: crypto.randomUUID() + crypto.randomUUID(),
  }
}

describe('offline publication', () => {
  it('roundtrips both letters and a birthday photo reference without exposing their text', async () => {
    const context = await setup()
    const birthday = {
      title: 'Synthetic birthday private marker',
      opening: ['Synthetic opening'],
      appreciation: ['Synthetic appreciation'],
      writing: [
        {
          quote: 'Synthetic quotation',
          author: 'Synthetic author',
          sourceUrl: 'https://example.com/writing',
          response: ['Synthetic response'],
        },
      ],
      encouragement: ['Synthetic encouragement'],
      closing: ['Synthetic closing'],
      photoId: 'photo',
    }
    await writeFile(context.source, JSON.stringify({ ...context.archive, birthday }))
    await publishArchive(context.source, context.password, context.output)
    const ciphertext = await readFile(join(context.output, 'archive.json'), 'utf8')
    const result = await decryptArchive(JSON.parse(ciphertext), context.password)
    expect(result.archive.birthday).toEqual(birthday)
    expect(result.archive.chapters).toEqual(context.archive.chapters)
    expect(ciphertext).not.toContain(birthday.title)
    expect(ciphertext).not.toContain(birthday.writing[0]!.sourceUrl)
    expect(await verifyPublication(context.output, context.password)).toEqual({
      photos: 1,
      assets: 2,
    })
  })
  it('publishes opaque encrypted images with metadata removed and verifies every asset', async () => {
    const context = await setup()
    const originalMetadata = await sharp(join(context.directory, 'image.png')).metadata()
    expect(originalMetadata.exif).toBeDefined()
    await publishArchive(context.source, context.password, context.output)
    const envelope = JSON.parse(await readFile(join(context.output, 'archive.json'), 'utf8'))
    const { archive, key } = await decryptArchive(envelope, context.password)
    expect(archive.memories).toEqual(context.archive.memories)
    expect(archive.language).toBe(context.archive.language)
    expect(archive.chapters).toEqual(context.archive.chapters)
    expect(archive.photos).toHaveLength(1)
    const photo = archive.photos[0]!
    expect(photo.file).toMatch(/^[a-f0-9]{32}\.bin$/)
    const bytes = await decryptAsset(
      new Uint8Array(await readFile(join(context.output, photo.file))),
      key,
      envelope.publicationId,
      photo.file,
    )
    const metadata = await sharp(bytes).metadata()
    expect(metadata.format).toBe('webp')
    expect(metadata.exif).toBeUndefined()
    expect(metadata.width).toBe(photo.width)
    expect(metadata.width).toBe(12)
    expect(metadata.height).toBe(16)
    expect(metadata.orientation).toBeUndefined()
    expect(await verifyPublication(context.output, context.password)).toEqual({
      photos: 1,
      assets: 2,
    })
    const publicText = await readFile(join(context.output, 'archive.json'), 'utf8')
    expect(publicText).not.toContain('Synthetic greeting')
    await writeFile(join(context.output, photo.thumbnailFile), new Uint8Array([1, 2, 3]))
    await expect(verifyPublication(context.output, context.password)).rejects.toThrow(
      'Publication verification failed',
    )
  })
  it('rejects a valid encrypted manifest that differs from the prepared archive', async () => {
    const context = await setup()
    await publishArchive(context.source, context.password, context.output)
    const before = await readFile(join(context.output, 'archive.json'))
    const encrypt = cryptoModule.encryptArchive
    vi.spyOn(cryptoModule, 'encryptArchive').mockImplementationOnce((archive, password) =>
      encrypt({ ...archive, greeting: '[Synthetic substituted greeting]' }, password),
    )
    await expect(publishArchive(context.source, context.password, context.output)).rejects.toThrow(
      'Publication could not be created',
    )
    expect(await readFile(join(context.output, 'archive.json'))).toEqual(before)
    expect((await readdir(context.directory)).filter((entry) => entry.includes('staging'))).toEqual(
      [],
    )
  })
  it('retains the previous complete publication if preparation fails', async () => {
    const context = await setup()
    await publishArchive(context.source, context.password, context.output)
    const before = await readFile(join(context.output, 'archive.json'), 'utf8')
    await writeFile(
      join(context.directory, 'image.png'),
      '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    )
    await expect(publishArchive(context.source, context.password, context.output)).rejects.toThrow(
      'Publication could not be created',
    )
    expect(await readFile(join(context.output, 'archive.json'), 'utf8')).toBe(before)
    expect((await readdir(context.directory)).filter((name) => name.includes('staging'))).toEqual(
      [],
    )
  })
  it('rejects symlink escapes without including private paths in errors', async () => {
    const context = await setup()
    const outside = await mkdtemp(join(tmpdir(), 'gratitude-outside-'))
    directories.push(outside)
    await writeFile(
      join(outside, 'outside.png'),
      await readFile(join(context.directory, 'image.png')),
    )
    await symlink(join(outside, 'outside.png'), join(context.directory, 'linked.png'))
    await writeFile(
      context.source,
      JSON.stringify({
        ...context.archive,
        photos: [{ ...context.archive.photos[0], source: 'linked.png' }],
      }),
    )
    await expect(validateSource(context.source)).rejects.toThrow('Source validation failed')
    try {
      await validateSource(context.source)
    } catch (error) {
      expect(String(error)).not.toContain(context.directory)
    }
  })
  it('rolls back when the staged bundle cannot be promoted after moving the old bundle', async () => {
    const context = await setup()
    await mkdir(context.output)
    await writeFile(join(context.output, 'marker'), 'previous')
    const staged = join(context.directory, 'staged')
    await mkdir(staged)
    await writeFile(join(staged, 'marker'), 'new')
    await expect(
      promotePublication(staged, context.output, async (from, to) => {
        if (from === staged) throw new Error('Synthetic rename failure')
        await rename(from, to)
      }),
    ).rejects.toThrow('Publication promotion failed')
    expect(await readFile(join(context.output, 'marker'), 'utf8')).toBe('previous')
  })
  it.each(['direct', 'linked-target', 'linked-entry'] as const)(
    'preserves original photos when the output overlaps a source photo (%s)',
    async (placement) => {
      const context = await setup()
      await mkdir(context.output)
      const original = await readFile(join(context.directory, 'image.png'))
      let source = 'published/original.png'
      if (placement === 'linked-entry') {
        await symlink(join(context.directory, 'image.png'), join(context.output, 'original.png'))
      } else {
        await writeFile(join(context.output, 'original.png'), original)
        if (placement === 'linked-target') {
          await symlink(join(context.output, 'original.png'), join(context.directory, 'linked.png'))
          source = 'linked.png'
        }
      }
      await writeFile(
        context.source,
        JSON.stringify({
          ...context.archive,
          photos: [{ ...context.archive.photos[0], source }],
        }),
      )
      const before = await readdir(context.directory)
      await expect(
        publishArchive(context.source, context.password, context.output),
      ).rejects.toThrow('Publication could not be created')
      expect(await readFile(join(context.output, 'original.png'))).toEqual(original)
      expect(await readdir(context.directory)).toEqual(before)
      expect(await readdir(context.output)).toEqual(['original.png'])
    },
  )
  it('refuses to replace the private source file itself', async () => {
    const context = await setup()
    const before = await readFile(context.source)
    await expect(publishArchive(context.source, context.password, context.source)).rejects.toThrow(
      'Publication could not be created',
    )
    expect(await readFile(context.source)).toEqual(before)
  })
  it('rejects unignored sources in a Git worktree without exposing paths', async () => {
    const context = await setup()
    execFileSync('git', ['init', '--quiet', context.directory])
    await expect(validateSource(context.source)).rejects.toThrow('Source validation failed')
    await expect(publishArchive(context.source, context.password, context.output)).rejects.toThrow(
      'Publication could not be created',
    )
    expect(await readdir(context.directory)).not.toContain('published')
  })
  it('accepts ignored private sources in a Git worktree', async () => {
    const context = await setup()
    execFileSync('git', ['init', '--quiet', context.directory])
    await mkdir(join(context.directory, '.private'))
    await rename(context.source, join(context.directory, '.private/archive.json'))
    await rename(
      join(context.directory, 'image.png'),
      join(context.directory, '.private/image.png'),
    )
    await writeFile(join(context.directory, '.gitignore'), '.private/\n')
    const source = join(context.directory, '.private/archive.json')
    expect((await validateSource(source)).photos).toHaveLength(1)
    expect(await publishArchive(source, context.password, context.output)).toEqual({
      photos: 1,
      assets: 2,
    })
  })
  it.each(['archive.json', 'image.png'])(
    'rejects a force-tracked ignored private file (%s)',
    async (tracked) => {
      const context = await setup()
      execFileSync('git', ['init', '--quiet', context.directory])
      await mkdir(join(context.directory, '.private'))
      await rename(context.source, join(context.directory, '.private/archive.json'))
      await rename(
        join(context.directory, 'image.png'),
        join(context.directory, '.private/image.png'),
      )
      await writeFile(join(context.directory, '.gitignore'), '.private/\n')
      execFileSync('git', ['-C', context.directory, 'add', '--force', '--', '.private/' + tracked])
      const source = join(context.directory, '.private/archive.json')
      await expect(validateSource(source)).rejects.toThrow('Source validation failed')
      await expect(publishArchive(source, context.password, context.output)).rejects.toThrow(
        'Publication could not be created',
      )
    },
  )
  it('rejects an ignored photo symlink whose resolved target is unignored', async () => {
    const context = await setup()
    execFileSync('git', ['init', '--quiet', context.directory])
    await symlink(join(context.directory, 'image.png'), join(context.directory, 'linked.png'))
    await writeFile(join(context.directory, '.gitignore'), 'archive.json\nlinked.png\n')
    await writeFile(
      context.source,
      JSON.stringify({
        ...context.archive,
        photos: [{ ...context.archive.photos[0], source: 'linked.png' }],
      }),
    )
    await expect(validateSource(context.source)).rejects.toThrow('Source validation failed')
  })
  it('enables Git discovery across filesystem boundaries for external source files', async () => {
    const context = await setup()
    const calls = vi.spyOn(childProcess, 'execFileSync').mockClear()
    expect((await validateSource(context.source)).photos).toHaveLength(1)
    const discoveryModes = calls.mock.calls.map((call) => {
      const options = call[2] as { env?: Record<string, string | undefined> } | undefined
      return options?.env?.GIT_DISCOVERY_ACROSS_FILESYSTEM
    })
    expect(discoveryModes.length).toBeGreaterThan(0)
    expect(discoveryModes.every((mode) => mode === '1')).toBe(true)
  })
  it('fails closed when Git cannot inspect the source worktree', async () => {
    const context = await setup()
    await writeFile(join(context.directory, '.git'), 'invalid synthetic git metadata')
    await expect(validateSource(context.source)).rejects.toThrow('Source validation failed')
  })
  it('checks source photos independently when only the JSON is ignored', async () => {
    const context = await setup()
    execFileSync('git', ['init', '--quiet', context.directory])
    await writeFile(join(context.directory, '.gitignore'), 'archive.json\n')
    await expect(validateSource(context.source)).rejects.toThrow('Source validation failed')
  })
  it('refuses an output directory containing the private source', async () => {
    const context = await setup()
    await mkdir(join(context.directory, 'unused'))
    await expect(
      publishArchive(context.source, context.password, context.directory),
    ).rejects.toThrow('Publication could not be created')
    expect(await readFile(context.source, 'utf8')).toContain('Synthetic')
  })
})
