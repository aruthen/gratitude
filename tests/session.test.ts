import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSession, limitedBody } from '../src/composables/session'
import type { ArchiveContent } from '../shared/content'
import { encryptArchive, encryptAsset } from '../shared/crypto'

afterEach(() => vi.restoreAllMocks())

const archive: ArchiveContent = {
  schemaVersion: 1,
  mode: 'demo',
  greeting: 'Synthetic test',
  chapters: { thanks: ['Test'], colors: ['Test'], growth: ['Test'], closing: ['Test'] },
  memories: [],
  wishes: [],
  photos: [],
}

describe('private session', () => {
  it('revokes issued media URLs on lock and drops decrypted references', async () => {
    const password = crypto.randomUUID()
    const { envelope, key } = await encryptArchive(archive, password)
    const file = 'a'.repeat(32) + '.bin'
    const bytes = await encryptAsset(new Uint8Array([1, 2, 3]), key, envelope.publicationId, file)
    const session = createSession({ readEnvelope: async () => envelope })
    await session.unlock(password)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(bytes))
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    const url = await session.media(file, 'image/webp')
    expect(url).toMatch(/^blob:/)
    session.lock()
    expect(revoke).toHaveBeenCalledWith(url)
    expect(session.archive.value).toBeNull()
    await expect(session.media(file, 'image/webp')).rejects.toThrow('Locked')
  })

  it('never issues an object URL when a pending media fetch completes after lock', async () => {
    const password = crypto.randomUUID()
    const { envelope, key } = await encryptArchive(archive, password)
    const file = 'b'.repeat(32) + '.bin'
    const bytes = await encryptAsset(new Uint8Array([1, 2, 3]), key, envelope.publicationId, file)
    const session = createSession({ readEnvelope: async () => envelope })
    await session.unlock(password)
    let complete!: (response: Response) => void
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = resolve
        }),
    )
    const create = vi.spyOn(URL, 'createObjectURL')
    const pending = session.media(file, 'image/webp')
    const rejected = expect(pending).rejects.toThrow()
    session.lock()
    complete(new Response(bytes))
    await rejected
    expect(create).not.toHaveBeenCalled()
  })

  it('bounds streamed bodies even when the server omits a content length', async () => {
    const response = new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(8))
          controller.enqueue(new Uint8Array(8))
          controller.close()
        },
      }),
    )
    await expect(limitedBody(response, 10)).rejects.toThrow('too large')
  })
  it('never asks for a payload with an empty passphrase', async () => {
    const readEnvelope = vi.fn()
    const session = createSession({ readEnvelope })
    await session.unlock('')
    expect(readEnvelope).not.toHaveBeenCalled()
    expect(session.status.value).toBe('locked')
    expect(session.error.value).toContain('passphrase')
  })

  it('discards a successful decryption that finishes after locking', async () => {
    let finish!: (value: { archive: ArchiveContent; key: CryptoKey }) => void
    const decrypt = vi.fn(
      () =>
        new Promise<{ archive: ArchiveContent; key: CryptoKey }>((resolve) => {
          finish = resolve
        }),
    )
    const session = createSession({ readEnvelope: async () => ({}), decrypt })
    const pending = session.unlock(crypto.randomUUID())
    await vi.waitFor(() => expect(decrypt).toHaveBeenCalled())
    session.lock()
    finish({ archive, key: {} as CryptoKey })
    await pending
    expect(session.status.value).toBe('locked')
    expect(session.archive.value).toBeNull()
  })

  it('does not mount content when decryption fails', async () => {
    const decrypt = vi.fn(async () => {
      throw new Error('private error')
    })
    const session = createSession({ readEnvelope: async () => ({}), decrypt })
    await session.unlock(crypto.randomUUID())
    expect(decrypt).toHaveBeenCalledOnce()
    expect(session.error.value).toContain('could not be opened')
    expect(session.status.value).toBe('locked')
    expect(session.archive.value).toBeNull()
    expect(session.error.value).not.toContain('private error')
  })
})
