import { shallowRef } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import {
  CryptoError,
  decryptArchive,
  decryptAsset,
  MAX_ASSET_BYTES,
  MAX_ENVELOPE_BYTES,
} from '../../shared/crypto'

type Dependencies = {
  readEnvelope: (signal?: AbortSignal) => Promise<unknown>
  decrypt?: (
    envelope: unknown,
    password: string,
  ) => Promise<{ archive: ArchiveContent; key: CryptoKey }>
}

export function createSession(dependencies: Dependencies) {
  const status = shallowRef<'locked' | 'loading' | 'unlocked'>('locked')
  const archive = shallowRef<ArchiveContent | null>(null)
  const error = shallowRef('')
  let generation = 0
  let key: CryptoKey | null = null
  let publicationId = ''
  let controller = new AbortController()
  const urls = new Set<string>()

  async function unlock(password: string) {
    if (status.value === 'loading') return
    error.value = ''
    if (!password.length) {
      error.value = 'Please enter your passphrase.'
      return
    }
    if (!globalThis.crypto?.subtle) {
      error.value = 'This archive needs a secure connection and a browser with Web Crypto.'
      return
    }
    const attempt = ++generation
    status.value = 'loading'
    try {
      const envelope = await dependencies.readEnvelope(controller.signal)
      if (attempt !== generation) return
      const result = await (dependencies.decrypt ?? decryptArchive)(envelope, password)
      if (attempt !== generation) return
      key = result.key
      publicationId = (envelope as { publicationId: string }).publicationId
      archive.value = result.archive
      status.value = 'unlocked'
    } catch (cause) {
      if (attempt !== generation) return
      status.value = 'locked'
      if (cause instanceof ArchiveUnavailableError)
        error.value = 'This archive is not available yet. Please try again later.'
      else if (cause instanceof CryptoError && cause.code === 'unsupported')
        error.value = 'This archive needs a newer version of the website.'
      else error.value = 'The archive could not be opened. Check your passphrase and try again.'
    }
  }

  function release(url: string) {
    URL.revokeObjectURL(url)
    urls.delete(url)
  }
  function lock() {
    generation++
    controller.abort()
    controller = new AbortController()
    key = null
    publicationId = ''
    archive.value = null
    status.value = 'locked'
    error.value = ''
    urls.forEach((url) => URL.revokeObjectURL(url))
    urls.clear()
  }

  async function media(file: string, mime: string) {
    const attempt = generation
    const activeKey = key
    if (!activeKey || status.value !== 'unlocked') throw new Error('Locked')
    const response = await fetch(`${import.meta.env.BASE_URL}content/${file}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!response.ok) throw new Error('Media unavailable')
    const bytes = await limitedBody(response, MAX_ASSET_BYTES)
    const decrypted = await decryptAsset(bytes, activeKey, publicationId, file)
    if (attempt !== generation) throw new Error('Locked')
    const url = URL.createObjectURL(new Blob([new Uint8Array(decrypted)], { type: mime }))
    urls.add(url)
    return url
  }
  return { status, archive, error, unlock, lock, media, release }
}

export type ArchiveSession = ReturnType<typeof createSession>
export class ArchiveUnavailableError extends Error {}

export async function limitedBody(
  response: Response,
  limit: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(response.headers.get('content-length')) > limit) throw new Error('Asset too large')
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Empty response')
  const parts: Uint8Array[] = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.length
      if (length > limit) throw new Error('Asset too large')
      parts.push(value)
    }
  } catch (error) {
    await reader.cancel()
    throw error
  } finally {
    reader.releaseLock()
  }
  const result = new Uint8Array(length)
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

export async function readEnvelope(signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${import.meta.env.BASE_URL}content/archive.json`, {
    signal,
    cache: 'no-store',
  })
  if (!response.ok) throw new ArchiveUnavailableError()
  return JSON.parse(
    new TextDecoder().decode(await limitedBody(response, MAX_ENVELOPE_BYTES)),
  ) as unknown
}
