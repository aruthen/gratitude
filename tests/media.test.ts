import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { archiveSchema, sourceArchiveSchema } from '../shared/content'
import { decryptArchive } from '../shared/crypto'
import { publishArchive, validateSource, verifyPublication } from '../scripts/publication'
import { inspectMedia } from '../scripts/av-media'

const base = {
  schemaVersion: 1,
  mode: 'personal',
  greeting: 'Synthetic greeting',
  chapters: { thanks: ['Thanks'], colors: ['Colors'], growth: ['Growth'], closing: ['Closing'] },
  memories: [],
  wishes: [],
  photos: [],
}
const soundtrack = {
  letter: 'gratitude',
  title: 'Synthetic tone',
  artist: 'Synthetic author',
  source: 'tone.wav',
}
const video = {
  id: 'clip',
  title: 'Synthetic clip',
  caption: 'A synthetic moving square with a tone.',
  source: 'clip.mp4',
}

describe('private audiovisual media', () => {
  it('accepts local media, rejects unsafe sources and duplicate letter soundtracks', () => {
    const source = { ...base, soundtracks: [soundtrack], videos: [video] }
    expect(sourceArchiveSchema.safeParse(source).success).toBe(true)
    for (const path of ['https://example.com/a.mp4', '../escape.mp4', '/tmp/clip.mp4'])
      expect(
        sourceArchiveSchema.safeParse({ ...source, videos: [{ ...video, source: path }] }).success,
      ).toBe(false)
    expect(
      sourceArchiveSchema.safeParse({ ...source, soundtracks: [soundtrack, soundtrack] }).success,
    ).toBe(false)
    expect(
      sourceArchiveSchema.safeParse({ ...source, videos: [{ ...video, caption: 'TODO' }] }).success,
    ).toBe(false)
    expect(sourceArchiveSchema.safeParse({ ...source, videos: [video, video] }).success).toBe(false)
  })
  it('rejects external encrypted references, wrong MIME and cross-media file collisions', () => {
    const file = 'a'.repeat(32) + '.bin'
    const track = {
      letter: 'gratitude',
      title: 'Synthetic tone',
      artist: 'Synthetic author',
      file,
      mime: 'audio/mp4',
      duration: 1,
    }
    expect(archiveSchema.safeParse({ ...base, soundtracks: [track] }).success).toBe(true)
    for (const change of [
      { file: 'https://example.com/tone.mp3' },
      { mime: 'text/html' },
      { duration: -1 },
    ])
      expect(
        archiveSchema.safeParse({ ...base, soundtracks: [{ ...track, ...change }] }).success,
      ).toBe(false)
    expect(
      archiveSchema.safeParse({
        ...base,
        soundtracks: [track],
        videos: [
          {
            id: 'v',
            title: 'Clip',
            caption: 'Synthetic',
            file,
            mime: 'video/mp4',
            duration: 1,
            width: 32,
            height: 32,
          },
        ],
      }).success,
    ).toBe(false)
  })
  it('publishes authenticated normalized media, rejects tampering and preserves the previous bundle on bad input', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'gratitude-synthetic-media-'))
    try {
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:duration=1',
        join(directory, 'tone.wav'),
      ])
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=gray:s=64x48:d=1',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=440:duration=1',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-metadata',
        'title=Private synthetic metadata',
        '-shortest',
        join(directory, 'clip.mp4'),
      ])
      const source = join(directory, 'content.json'),
        output = join(directory, 'published')
      const playlist = join(directory, 'playlist.txt')
      await writeFile(playlist, "ffconcat version 1.0\nfile 'tone.wav'\nduration 1\n")
      await expect(inspectMedia(playlist, 'audio')).rejects.toThrow()
      const value = { ...base, soundtracks: [soundtrack], videos: [video] }
      await writeFile(source, JSON.stringify(value))
      await expect(validateSource(source)).resolves.toMatchObject(value)
      const password = randomBytes(32).toString('base64url')
      await expect(publishArchive(source, password, output)).resolves.toMatchObject({
        photos: 0,
        assets: 2,
      })
      const original = await readFile(join(output, 'archive.json'))
      const { archive } = await decryptArchive(JSON.parse(original.toString()), password)
      expect(archive.soundtracks?.[0]?.mime).toBe('audio/mp4')
      expect(archive.videos?.[0]).toMatchObject({ mime: 'video/mp4', width: 64, height: 48 })
      expect(await readdir(output)).toHaveLength(3)
      await expect(verifyPublication(output, password)).resolves.toMatchObject({ assets: 2 })
      await writeFile(join(directory, 'tone.wav'), 'not audio')
      await expect(publishArchive(source, password, output)).rejects.toThrow(
        'Publication could not be created',
      )
      expect(await readFile(join(output, 'archive.json'))).toEqual(original)
      const path = join(output, archive.videos![0]!.file)
      const bytes = await readFile(path)
      bytes[30] = bytes[30]! ^ 1
      await writeFile(path, bytes)
      await expect(verifyPublication(output, password)).rejects.toThrow(
        'Publication verification failed',
      )
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  }, 30_000)
})
