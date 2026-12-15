import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'
import { MAX_ASSET_BYTES } from '../shared/crypto'

const exec = promisify(execFile)
// Playlists can reference files outside the validated private source directory.
const inputFormats = 'mov,mp3,wav,flac,ogg,matroska,webm,aac'
const probeSchema = z.object({
  format: z.object({
    duration: z.coerce.number().positive().max(3600),
    tags: z.record(z.string(), z.string()).optional(),
  }),
  streams: z.array(
    z.object({
      codec_type: z.string(),
      codec_name: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      tags: z.record(z.string(), z.string()).optional(),
    }),
  ),
})
export async function inspectMedia(path: string, kind: 'audio' | 'video', normalized = false) {
  const info = await stat(path)
  if (!info.isFile() || info.size > (normalized ? MAX_ASSET_BYTES - 28 : 2_000_000_000))
    throw new Error()
  const { stdout } = await exec(
    'ffprobe',
    [
      '-v',
      'error',
      '-protocol_whitelist',
      'file,pipe',
      '-format_whitelist',
      inputFormats,
      '-show_streams',
      '-show_format',
      '-of',
      'json',
      path,
    ],
    { timeout: 30_000, maxBuffer: 1_000_000 },
  )
  const data = probeSchema.parse(JSON.parse(stdout))
  const audio = data.streams.filter((stream) => stream.codec_type === 'audio')
  const video = data.streams.filter((stream) => stream.codec_type === 'video')
  if (!audio.length || (kind === 'video' && !video.length)) throw new Error()
  if (normalized) {
    if (
      audio.length !== 1 ||
      audio[0]!.codec_name !== 'aac' ||
      video.length !== (kind === 'video' ? 1 : 0) ||
      data.streams.length !== audio.length + video.length
    )
      throw new Error()
    if (
      video.some(
        (stream) =>
          stream.codec_name !== 'h264' ||
          !stream.width ||
          !stream.height ||
          stream.width > 1280 ||
          stream.height > 1280,
      )
    )
      throw new Error()
    // Only muxer-generated structural tags survive normalization.
    const allowed = new Set([
      'major_brand',
      'minor_version',
      'compatible_brands',
      'encoder',
      'language',
      'handler_name',
      'vendor_id',
    ])
    for (const tags of [data.format.tags, ...data.streams.map((stream) => stream.tags)])
      if (Object.keys(tags ?? {}).some((key) => !allowed.has(key))) throw new Error()
  }
  return { duration: data.format.duration, width: video[0]?.width, height: video[0]?.height }
}
export async function prepareMedia(path: string, kind: 'audio' | 'video') {
  const original = await inspectMedia(path, kind)
  const directory = await mkdtemp(join(tmpdir(), 'gratitude-private-av-'))
  try {
    const output = join(directory, kind === 'video' ? 'normalized.mp4' : 'normalized.m4a')
    const videoRate = Math.min(
      1_600_000,
      Math.floor((22_000_000 * 8) / original.duration) - 128_000,
    )
    if (kind === 'video' && videoRate < 80_000) throw new Error()
    await exec(
      'ffmpeg',
      [
        '-v',
        'error',
        '-nostdin',
        '-protocol_whitelist',
        'file,pipe',
        '-format_whitelist',
        inputFormats,
        '-i',
        path,
        '-map',
        '0:a:0',
        ...(kind === 'video'
          ? [
              '-map',
              '0:v:0',
              '-vf',
              "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
              '-c:v',
              'libx264',
              '-preset',
              'fast',
              '-pix_fmt',
              'yuv420p',
              '-crf',
              '25',
              '-maxrate',
              String(videoRate),
              '-bufsize',
              String(videoRate * 2),
            ]
          : ['-vn']),
        '-c:a',
        'aac',
        '-b:a',
        kind === 'video' ? '96k' : '160k',
        '-ac',
        '2',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        '-movflags',
        '+faststart',
        output,
      ],
      { timeout: 300_000, maxBuffer: 1_000_000 },
    )
    const metadata = await inspectMedia(output, kind, true)
    return { ...metadata, bytes: new Uint8Array(await readFile(output)) }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
export async function verifyMedia(bytes: Uint8Array, kind: 'audio' | 'video') {
  const directory = await mkdtemp(join(tmpdir(), 'gratitude-private-av-'))
  try {
    const path = join(directory, kind === 'video' ? 'verified.mp4' : 'verified.m4a')
    await writeFile(path, bytes, { mode: 0o600 })
    return await inspectMedia(path, kind, true)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
