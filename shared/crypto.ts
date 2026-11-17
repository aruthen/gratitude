import { z } from 'zod'
import { archiveSchema, assetFileSchema, type ArchiveContent } from './content.ts'

export const MAX_ENVELOPE_BYTES = 2_000_000
export const MAX_ASSET_BYTES = 25_000_000
export const KDF_ITERATIONS = 600_000
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const canonicalBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/
const base64 = z.string().max(MAX_ENVELOPE_BYTES).regex(canonicalBase64)
const saltSchema = base64.refine((value) => value.length === 44 && fromBase64(value).length === 32)
const ivSchema = base64.refine((value) => value.length === 16 && fromBase64(value).length === 12)
export const envelopeSchema = z
  .object({
    version: z.literal(1),
    publicationId: z.string().uuid(),
    mode: z.enum(['demo', 'personal']),
    kdf: z
      .object({
        name: z.literal('PBKDF2'),
        hash: z.literal('SHA-256'),
        iterations: z.number().int().min(KDF_ITERATIONS).max(2_000_000),
        salt: saltSchema,
      })
      .strict(),
    cipher: z.object({ name: z.literal('AES-GCM'), iv: ivSchema }).strict(),
    ciphertext: base64.min(24),
  })
  .strict()
export type EncryptedEnvelopeV1 = z.infer<typeof envelopeSchema>
export class CryptoError extends Error {
  constructor(public readonly code: 'format' | 'unsupported' | 'authentication' | 'content') {
    super(
      {
        format: 'Invalid encrypted format',
        unsupported: 'Unsupported encrypted format',
        authentication: 'Unable to unlock this archive',
        content: 'Invalid archive content',
      }[code],
    )
    this.name = 'CryptoError'
  }
}

type KeyContext = { mode: ArchiveContent['mode']; publicationId: string; usedIvs: Set<string> }
const contexts = new WeakMap<CryptoKey, KeyContext>()
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
export function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
}
export function parseEnvelope(value: unknown): EncryptedEnvelopeV1 {
  if (value && typeof value === 'object' && 'version' in value && value.version !== 1)
    throw new CryptoError('unsupported')
  try {
    if (JSON.stringify(value).length > MAX_ENVELOPE_BYTES) throw new Error()
    return envelopeSchema.parse(value)
  } catch {
    throw new CryptoError('format')
  }
}
function contextBytes(publicationId: string, mode: ArchiveContent['mode'], identity: string) {
  return encoder.encode(JSON.stringify(['gratitude', 1, publicationId, mode, identity]))
}
async function deriveKey(password: string, envelope: EncryptedEnvelopeV1) {
  const passwordBytes = encoder.encode(password)
  try {
    const material = await crypto.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, [
      'deriveKey',
    ])
    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: fromBase64(envelope.kdf.salt),
        iterations: envelope.kdf.iterations,
      },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
    contexts.set(key, {
      mode: envelope.mode,
      publicationId: envelope.publicationId,
      usedIvs: new Set([envelope.cipher.iv]),
    })
    return key
  } finally {
    passwordBytes.fill(0)
  }
}
function freshIv(key: CryptoKey) {
  const state = contexts.get(key)
  if (!state) throw new CryptoError('format')
  for (let attempt = 0; attempt < 8; attempt++) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encoded = toBase64(iv)
    if (!state.usedIvs.has(encoded)) {
      state.usedIvs.add(encoded)
      return iv
    }
  }
  throw new CryptoError('format')
}
export async function encryptArchive(content: ArchiveContent, password: string) {
  const parsed = archiveSchema.safeParse(content)
  if (!parsed.success) throw new CryptoError('content')
  const plaintext = encoder.encode(JSON.stringify(parsed.data))
  if (plaintext.length > 1_400_000) throw new CryptoError('content')
  const envelope: EncryptedEnvelopeV1 = {
    version: 1,
    publicationId: crypto.randomUUID(),
    mode: parsed.data.mode,
    kdf: {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: KDF_ITERATIONS,
      salt: toBase64(crypto.getRandomValues(new Uint8Array(32))),
    },
    cipher: { name: 'AES-GCM', iv: toBase64(crypto.getRandomValues(new Uint8Array(12))) },
    ciphertext: '',
  }
  const key = await deriveKey(password, envelope)
  try {
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: fromBase64(envelope.cipher.iv),
        additionalData: contextBytes(envelope.publicationId, envelope.mode, 'manifest'),
        tagLength: 128,
      },
      key,
      plaintext,
    )
    envelope.ciphertext = toBase64(new Uint8Array(ciphertext))
    return { envelope, key }
  } finally {
    plaintext.fill(0)
  }
}
export async function decryptArchive(
  value: unknown,
  password: string,
): Promise<{ archive: ArchiveContent; key: CryptoKey }> {
  const envelope = parseEnvelope(value)
  const key = await deriveKey(password, envelope)
  let plaintext: Uint8Array<ArrayBuffer>
  try {
    plaintext = new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: fromBase64(envelope.cipher.iv),
          additionalData: contextBytes(envelope.publicationId, envelope.mode, 'manifest'),
          tagLength: 128,
        },
        key,
        fromBase64(envelope.ciphertext),
      ),
    )
  } catch {
    throw new CryptoError('authentication')
  }
  try {
    const archive = archiveSchema.parse(JSON.parse(decoder.decode(plaintext)))
    if (archive.mode !== envelope.mode) throw new Error()
    return { archive, key }
  } catch {
    throw new CryptoError('content')
  } finally {
    plaintext.fill(0)
  }
}
export async function encryptAsset(
  bytes: Uint8Array,
  key: CryptoKey,
  publicationId: string,
  file: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const state = contexts.get(key)
  if (
    !state ||
    state.publicationId !== publicationId ||
    !assetFileSchema.safeParse(file).success ||
    bytes.length > MAX_ASSET_BYTES - 28
  )
    throw new CryptoError('format')
  const iv = freshIv(key)
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: contextBytes(publicationId, state.mode, file),
      tagLength: 128,
    },
    key,
    new Uint8Array(bytes),
  )
  const result = new Uint8Array(12 + ciphertext.byteLength)
  result.set(iv)
  result.set(new Uint8Array(ciphertext), 12)
  return result
}
export async function decryptAsset(
  bytes: Uint8Array,
  key: CryptoKey,
  publicationId: string,
  file: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const state = contexts.get(key)
  if (
    !state ||
    !assetFileSchema.safeParse(file).success ||
    bytes.length < 28 ||
    bytes.length > MAX_ASSET_BYTES
  )
    throw new CryptoError('format')
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: new Uint8Array(bytes.slice(0, 12)),
          additionalData: contextBytes(publicationId, state.mode, file),
          tagLength: 128,
        },
        key,
        new Uint8Array(bytes.slice(12)),
      ),
    )
  } catch {
    throw new CryptoError('authentication')
  }
}
