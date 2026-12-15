import { randomBytes } from 'node:crypto'
import { createDemo } from './demo'
import { encryptArchive, encryptAsset, decryptArchive, decryptAsset } from '../shared/crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export async function syntheticMedia() {
  const directory = await mkdtemp(join(tmpdir(), 'gratitude-synthetic-av-'))
  try {
    const audio = join(directory, 'tone.m4a'),
      video = join(directory, 'clip.mp4')
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=5',
      '-c:a',
      'aac',
      audio,
    ])
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=gray:s=64x48:d=5',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=330:duration=5',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-shortest',
      video,
    ])
    return { audio: await readFile(audio), video: await readFile(video) }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export async function createMediaDemo(remainingPhotos = 0) {
  const fixture = await createDemo({ birthday: true, remainingPhotos })
  const data = await syntheticMedia()
  const name = () => randomBytes(16).toString('hex') + '.bin'
  fixture.archive.soundtracks = ['gratitude', 'birthday'].map((letter) => ({
    letter: letter as 'gratitude' | 'birthday',
    title: `Synthetic ${letter} tone`,
    artist: 'Synthetic author',
    file: name(),
    duration: 5,
    mime: 'audio/mp4',
  }))
  fixture.archive.videos = [
    {
      id: 'video',
      title: 'Synthetic video',
      caption: 'A synthetic square with an electronic tone.',
      file: name(),
      mime: 'video/mp4',
      duration: 5,
      width: 64,
      height: 48,
    },
  ]
  const old = await decryptArchive(fixture.envelope, fixture.password)
  const next = await encryptArchive(fixture.archive, fixture.password)
  for (const [file, bytes] of fixture.assets)
    fixture.assets.set(
      file,
      Buffer.from(
        await encryptAsset(
          await decryptAsset(new Uint8Array(bytes), old.key, fixture.envelope.publicationId, file),
          next.key,
          next.envelope.publicationId,
          file,
        ),
      ),
    )
  for (const media of [...fixture.archive.soundtracks, ...fixture.archive.videos])
    fixture.assets.set(
      media.file,
      Buffer.from(
        await encryptAsset(
          new Uint8Array(media.mime === 'video/mp4' ? data.video : data.audio),
          next.key,
          next.envelope.publicationId,
          media.file,
        ),
      ),
    )
  fixture.envelope = next.envelope
  return fixture
}
