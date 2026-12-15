import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { inspectMedia, prepareMedia, verifyMedia } from './av-media'
import {
  archiveSchema,
  sourceArchiveSchema,
  type ArchiveContent,
  type SourceArchive,
} from '../shared/content'
import {
  decryptArchive,
  decryptAsset,
  encryptArchive,
  encryptAsset,
  MAX_ASSET_BYTES,
  MAX_ENVELOPE_BYTES,
  parseEnvelope,
} from '../shared/crypto'

const MAX_SOURCE_BYTES = 2_000_000
const MAX_SOURCE_IMAGE_BYTES = 40_000_000
const MAX_PREPARED_BYTES = 150_000_000
const allowedFormats = new Set(['jpeg', 'png', 'webp', 'avif', 'heif', 'tiff', 'gif'])
const contained = (directory: string, target: string) => {
  const path = relative(directory, target)
  return path !== '' && !path.startsWith(`..${sep}`) && path !== '..' && !isAbsolute(path)
}
async function resolveProspectivePath(path: string): Promise<string> {
  try {
    return await realpath(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || dirname(path) === path) throw error
    return join(await resolveProspectivePath(dirname(path)), basename(path))
  }
}
async function publicationDestination(path: string): Promise<string> {
  const output = resolve(path)
  try {
    const info = await lstat(output)
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  return resolveProspectivePath(output)
}
async function boundedRead(path: string, maximum: number) {
  const info = await stat(path)
  if (!info.isFile() || info.size > maximum) throw new Error()
  const bytes = await readFile(path)
  if (bytes.byteLength > maximum) throw new Error()
  return bytes
}
async function containedPhoto(sourceDirectory: string, path: string) {
  const resolved = await realpath(resolve(sourceDirectory, path))
  if (!contained(sourceDirectory, resolved)) throw new Error()
  return resolved
}
function inspectGit(directory: string, args: string[]): string {
  const environment = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  )
  const pathspecOptions = args[0] === 'ls-files' ? ['--literal-pathspecs'] : []
  return execFileSync('git', [...pathspecOptions, '-C', directory, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...environment,
      LC_ALL: 'C',
      GIT_OPTIONAL_LOCKS: '0',
      GIT_DISCOVERY_ACROSS_FILESYSTEM: '1',
    },
  })
}
async function assertPrivateSource(path: string) {
  let worktree: string
  try {
    worktree = inspectGit(dirname(path), ['rev-parse', '--show-toplevel']).replace(/\r?\n$/, '')
  } catch (error) {
    const failure = error as { status?: number; stderr?: string }
    if (
      failure.status === 128 &&
      typeof failure.stderr === 'string' &&
      failure.stderr.startsWith(
        'fatal: not a git repository (or any of the parent directories): .git',
      )
    )
      return
    throw error
  }
  const root = await realpath(worktree)
  if (!contained(root, path)) throw new Error()
  const local = relative(root, path)
  if (inspectGit(root, ['ls-files', '-z', '--', local]).length !== 0) throw new Error()
  inspectGit(root, ['check-ignore', '--quiet', '--no-index', '--', local])
}
async function sourceEntry(path: string): Promise<string> {
  return join(await realpath(dirname(resolve(path))), basename(path))
}
async function readSource(sourcePath: string) {
  const absoluteSource = await realpath(sourcePath)
  const directory = dirname(absoluteSource)
  const source = sourceArchiveSchema.parse(
    JSON.parse((await boundedRead(absoluteSource, MAX_SOURCE_BYTES)).toString('utf8')),
  )
  const paths = [absoluteSource, await sourceEntry(sourcePath)]
  for (const photo of [...source.photos, ...(source.videos ?? []), ...(source.soundtracks ?? [])]) {
    paths.push(
      await containedPhoto(directory, photo.source),
      await sourceEntry(resolve(directory, photo.source)),
    )
  }
  for (const path of new Set(paths)) await assertPrivateSource(path)
  return { source, directory, absoluteSource, sourcePaths: paths }
}
async function readRaster(directory: string, source: string) {
  const bytes = await boundedRead(await containedPhoto(directory, source), MAX_SOURCE_IMAGE_BYTES)
  const metadata = await sharp(bytes, {
    limitInputPixels: 60_000_000,
    failOn: 'warning',
  }).metadata()
  if (!metadata.format || !allowedFormats.has(metadata.format) || (metadata.pages ?? 1) > 1)
    throw new Error()
  return bytes
}
export async function validateSource(sourcePath: string): Promise<SourceArchive> {
  try {
    const { source, directory } = await readSource(sourcePath)
    for (const photo of source.photos) await readRaster(directory, photo.source)
    for (const video of source.videos ?? [])
      await inspectMedia(await containedPhoto(directory, video.source), 'video')
    for (const track of source.soundtracks ?? [])
      await inspectMedia(await containedPhoto(directory, track.source), 'audio')
    return source
  } catch {
    throw new Error('Source validation failed')
  }
}

export async function promotePublication(
  staging: string,
  output: string,
  move: typeof rename = rename,
): Promise<void> {
  const backup = `${output}.backup-${crypto.randomUUID()}`
  let previousMoved = false
  try {
    try {
      await lstat(output)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      await move(staging, output)
      return
    }
    await move(output, backup)
    previousMoved = true
    await move(staging, output)
  } catch {
    if (previousMoved) await rename(backup, output)
    throw new Error('Publication promotion failed')
  }
  // Backup cleanup is not part of the commit: the new verified bundle is already live.
  await rm(backup, { recursive: true, force: true }).catch(() => undefined)
}

export async function publishArchive(
  sourcePath: string,
  password: string,
  outputDirectory: string,
): Promise<{ photos: number; assets: number }> {
  let staging: string | undefined
  const prepared: { file: string; bytes: Uint8Array<ArrayBuffer> }[] = []
  try {
    const { source, directory, sourcePaths } = await readSource(sourcePath)
    const actualOutput = await publicationDestination(outputDirectory)
    if (sourcePaths.some((path) => path === actualOutput || contained(actualOutput, path))) {
      throw new Error()
    }
    const actualParent = dirname(actualOutput)
    await mkdir(actualParent, { recursive: true })
    staging = await mkdtemp(join(actualParent, '.content-staging-'))
    const photos: ArchiveContent['photos'] = []
    let preparedBytes = 0
    for (const photo of source.photos) {
      const original = await readRaster(directory, photo.source)
      try {
        const full = await sharp(original, { limitInputPixels: 60_000_000, failOn: 'warning' })
          .rotate()
          .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 84 })
          .toBuffer({ resolveWithObject: true })
        const thumbnail = await sharp(original, { limitInputPixels: 60_000_000, failOn: 'warning' })
          .rotate()
          .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 76 })
          .toBuffer()
        preparedBytes += full.data.length + thumbnail.length
        if (preparedBytes > MAX_PREPARED_BYTES) throw new Error()
        const file = crypto.randomUUID().replaceAll('-', '') + '.bin'
        const thumbnailFile = crypto.randomUUID().replaceAll('-', '') + '.bin'
        photos.push({
          id: photo.id,
          alt: photo.alt,
          file,
          thumbnailFile,
          mime: 'image/webp',
          width: full.info.width,
          height: full.info.height,
        })
        prepared.push(
          { file, bytes: new Uint8Array(full.data) },
          { file: thumbnailFile, bytes: new Uint8Array(thumbnail) },
        )
        full.data.fill(0)
        thumbnail.fill(0)
      } finally {
        original.fill(0)
      }
    }
    const videos: ArchiveContent['videos'] = source.videos ? [] : undefined
    const soundtracks: ArchiveContent['soundtracks'] = source.soundtracks ? [] : undefined
    for (const [entries, kind] of [
      [source.videos ?? [], 'video'],
      [source.soundtracks ?? [], 'audio'],
    ] as const) {
      for (const entry of entries) {
        const media = await prepareMedia(await containedPhoto(directory, entry.source), kind)
        const file = crypto.randomUUID().replaceAll('-', '') + '.bin'
        prepared.push({ file, bytes: media.bytes })
        preparedBytes += media.bytes.byteLength
        if (preparedBytes > MAX_PREPARED_BYTES) throw new Error()
        if ('id' in entry)
          videos!.push({
            id: entry.id,
            title: entry.title,
            caption: entry.caption,
            file,
            mime: 'video/mp4',
            duration: media.duration,
            width: media.width!,
            height: media.height!,
          })
        else
          soundtracks!.push({
            letter: entry.letter,
            title: entry.title,
            artist: entry.artist,
            file,
            mime: 'audio/mp4',
            duration: media.duration,
          })
      }
    }
    const archive = archiveSchema.parse({
      ...source,
      photos,
      ...(videos ? { videos } : {}),
      ...(soundtracks ? { soundtracks } : {}),
    })
    const { envelope, key } = await encryptArchive(archive, password)
    for (const asset of prepared) {
      const encrypted = await encryptAsset(asset.bytes, key, envelope.publicationId, asset.file)
      const checked = await decryptAsset(encrypted, key, envelope.publicationId, asset.file)
      try {
        if (!Buffer.from(checked).equals(asset.bytes)) throw new Error()
      } finally {
        checked.fill(0)
      }
      await writeFile(join(staging, asset.file), encrypted, { flag: 'wx' })
      asset.bytes.fill(0)
    }
    await writeFile(join(staging, 'archive.json'), JSON.stringify(envelope), { flag: 'wx' })
    const result = await verifyPublication(staging, password, archive)
    await promotePublication(staging, actualOutput)
    staging = undefined
    return result
  } catch {
    throw new Error('Publication could not be created')
  } finally {
    for (const asset of prepared) asset.bytes.fill(0)
    if (staging) await rm(staging, { recursive: true, force: true })
  }
}

export async function verifyPublication(
  directory: string,
  password: string,
  expectedArchive?: ArchiveContent,
): Promise<{ photos: number; assets: number }> {
  try {
    const root = await realpath(directory)
    const envelope = parseEnvelope(
      JSON.parse(
        (await boundedRead(join(root, 'archive.json'), MAX_ENVELOPE_BYTES)).toString('utf8'),
      ),
    )
    const { archive, key } = await decryptArchive(envelope, password)
    if (expectedArchive && JSON.stringify(archive) !== JSON.stringify(expectedArchive)) {
      throw new Error()
    }
    const expected = new Set([
      'archive.json',
      ...archive.photos.flatMap((photo) => [photo.file, photo.thumbnailFile]),
      ...(archive.videos ?? []).map((video) => video.file),
      ...(archive.soundtracks ?? []).map((track) => track.file),
    ])
    const entries = await readdir(root)
    if (entries.length !== expected.size || entries.some((entry) => !expected.has(entry)))
      throw new Error()
    for (const photo of archive.photos) {
      for (const file of [photo.file, photo.thumbnailFile]) {
        const path = join(root, file)
        if ((await lstat(path)).isSymbolicLink()) throw new Error()
        const bytes = await decryptAsset(
          new Uint8Array(await boundedRead(path, MAX_ASSET_BYTES)),
          key,
          envelope.publicationId,
          file,
        )
        try {
          const metadata = await sharp(bytes, { limitInputPixels: 60_000_000 }).metadata()
          if (metadata.format !== 'webp' || metadata.exif || metadata.icc || metadata.xmp)
            throw new Error()
          if (
            file === photo.file &&
            (metadata.width !== photo.width || metadata.height !== photo.height)
          )
            throw new Error()
          if (
            file === photo.thumbnailFile &&
            ((metadata.width ?? 0) > 480 || (metadata.height ?? 0) > 480)
          )
            throw new Error()
        } finally {
          bytes.fill(0)
        }
      }
    }
    for (const media of [...(archive.videos ?? []), ...(archive.soundtracks ?? [])]) {
      const path = join(root, media.file)
      if ((await lstat(path)).isSymbolicLink()) throw new Error()
      const bytes = await decryptAsset(
        new Uint8Array(await boundedRead(path, MAX_ASSET_BYTES)),
        key,
        envelope.publicationId,
        media.file,
      )
      try {
        const metadata = await verifyMedia(bytes, media.mime === 'video/mp4' ? 'video' : 'audio')
        if (
          Math.abs(metadata.duration - media.duration) > 0.01 ||
          ('width' in media && (metadata.width !== media.width || metadata.height !== media.height))
        )
          throw new Error()
      } finally {
        bytes.fill(0)
      }
    }
    return { photos: archive.photos.length, assets: expected.size - 1 }
  } catch {
    throw new Error('Publication verification failed')
  }
}
