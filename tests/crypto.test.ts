import { describe, expect, it } from 'vitest'
import { archiveSchema } from '../shared/content'
import {
  decryptArchive,
  decryptAsset,
  encryptArchive,
  encryptAsset,
  toBase64,
} from '../shared/crypto'

const sample = () =>
  archiveSchema.parse({
    schemaVersion: 1,
    mode: 'demo',
    greeting: '[Synthetic greeting]',
    chapters: {
      thanks: ['[Synthetic]'],
      colors: ['[Synthetic]'],
      growth: ['[Synthetic]'],
      closing: ['[Synthetic]'],
    },
    memories: [],
    wishes: [],
    photos: [],
  })
const password = () => crypto.randomUUID() + crypto.randomUUID()
const file = 'a'.repeat(32) + '.bin'

describe('authenticated archive encryption', () => {
  it('roundtrips text and media with non-extractable keys and fresh salts/nonces', async () => {
    const secret = password()
    const first = await encryptArchive(sample(), secret)
    const second = await encryptArchive(sample(), secret)
    expect(first.envelope.kdf.salt).not.toBe(second.envelope.kdf.salt)
    expect(first.envelope.cipher.iv).not.toBe(second.envelope.cipher.iv)
    const unlocked = await decryptArchive(first.envelope, secret)
    expect(unlocked.archive).toEqual(sample())
    expect(unlocked.key.extractable).toBe(false)
    const bytes = new Uint8Array([0, 10, 255])
    const encrypted = await encryptAsset(bytes, first.key, first.envelope.publicationId, file)
    const again = await encryptAsset(bytes, first.key, first.envelope.publicationId, file)
    expect(again.slice(0, 12)).not.toEqual(encrypted.slice(0, 12))
    expect(await decryptAsset(encrypted, unlocked.key, first.envelope.publicationId, file)).toEqual(
      bytes,
    )
    await expect(
      decryptAsset(encrypted, unlocked.key, first.envelope.publicationId, 'b'.repeat(32) + '.bin'),
    ).rejects.toMatchObject({ code: 'authentication' })
    await expect(
      decryptAsset(encrypted, unlocked.key, second.envelope.publicationId, file),
    ).rejects.toMatchObject({ code: 'authentication' })
    encrypted[encrypted.length - 1] = encrypted[encrypted.length - 1]! ^ 1
    await expect(
      decryptAsset(encrypted, unlocked.key, first.envelope.publicationId, file),
    ).rejects.toMatchObject({ code: 'authentication' })
  })
  it('rejects wrong password, modified ciphertext, and context changes', async () => {
    const secret = password()
    const { envelope } = await encryptArchive(sample(), secret)
    await expect(decryptArchive(envelope, password())).rejects.toMatchObject({
      code: 'authentication',
    })
    await expect(decryptArchive({ ...envelope, mode: 'personal' }, secret)).rejects.toMatchObject({
      code: 'authentication',
    })
    const ciphertext =
      (envelope.ciphertext.startsWith('A') ? 'B' : 'A') + envelope.ciphertext.slice(1)
    await expect(decryptArchive({ ...envelope, ciphertext }, secret)).rejects.toMatchObject({
      code: 'authentication',
    })
  })
  it('requires valid content even after successful authenticated decryption', async () => {
    const secret = password()
    const { envelope, key } = await encryptArchive(sample(), secret)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: new TextEncoder().encode(
          JSON.stringify(['gratitude', 1, envelope.publicationId, envelope.mode, 'manifest']),
        ),
        tagLength: 128,
      },
      key,
      new TextEncoder().encode(JSON.stringify({ schemaVersion: 9 })),
    )
    await expect(
      decryptArchive(
        {
          ...envelope,
          cipher: { ...envelope.cipher, iv: toBase64(iv) },
          ciphertext: toBase64(new Uint8Array(encrypted)),
        },
        secret,
      ),
    ).rejects.toMatchObject({ code: 'content' })
  })
  it('preserves password whitespace and Unicode exactly', async () => {
    const secret = ' ' + password() + 'é '
    const { envelope } = await encryptArchive(sample(), secret)
    await expect(decryptArchive(envelope, secret.trim())).rejects.toMatchObject({
      code: 'authentication',
    })
    await expect(decryptArchive(envelope, secret.normalize('NFD'))).rejects.toMatchObject({
      code: 'authentication',
    })
    expect((await decryptArchive(envelope, secret)).archive).toEqual(sample())
  })
  it('rejects unsupported formats, oversized ciphertext, and unbounded KDF before derivation', async () => {
    await expect(decryptArchive({ version: 2 }, password())).rejects.toMatchObject({
      code: 'unsupported',
    })
    const { envelope } = await encryptArchive(sample(), password())
    for (const iterations of [0, 599999, 2000001, 1.5]) {
      await expect(
        decryptArchive({ ...envelope, kdf: { ...envelope.kdf, iterations } }, password()),
      ).rejects.toMatchObject({ code: 'format' })
    }
    await expect(
      decryptArchive({ ...envelope, ciphertext: 'A'.repeat(3_000_000) }, password()),
    ).rejects.toMatchObject({ code: 'format' })
  })
})
