# Content encryption and authoring

## Format v1

Public `archive.json` contains version 1, publicationId, mode, KDF `{name: PBKDF2, hash: SHA-256, iterations, salt}`, cipher `{name: AES-GCM, iv}`, and base64 ciphertext including its 128-bit authentication tag. Salt is 32 random bytes; IV is 12 random bytes. Default iterations 600000; accepted range 600000–2000000. Enforce bounded manifest size before decoding/derivation. Each publication creates a new salt/key.

Authenticate a deterministic context containing version, publicationId, mode, and asset identity. Manifest uses identity `manifest`; media uses its opaque filename. For binary media, store 12-byte IV followed by ciphertext/tag. GCM context prevents exchanging records across identities/publications. Never reuse an IV under the same key; check generated IV uniqueness within a publication.

The decrypted `ArchiveContent` schema is defined in architecture and shared code. MIME, dimensions, alt text, captions, photo relationships, and original source names are never public manifest metadata. Only image/webp is emitted. Full images and thumbnails are encrypted separately.

## Workflow

The minimal example has empty optional collections. To add a photograph and its memory, use this shape in your external source file (all values below are placeholders):

```json
{
  "memories": [
    {
      "id": "memory-01",
      "title": "[MEMORY_TITLE_REQUIRED]",
      "caption": "[MEMORY_CAPTION_REQUIRED]",
      "photoId": "photo-01"
    }
  ],
  "photos": [
    { "id": "photo-01", "source": "photos/memory-01.jpg", "alt": "[PHOTO_DESCRIPTION_REQUIRED]" }
  ],
  "wishes": [
    { "id": "wish-01", "title": "On difficult days", "paragraphs": ["[PERSONAL_WISH_REQUIRED]"] }
  ]
}
```

Photo-free memories may omit `photoId`; their text remains readable without a fabricated image frame. Keep publication commands sequential. The CLI refuses to overwrite any original source file or photograph within its destination. Validation errors deliberately avoid printing private filenames or content.

1. Copy `examples/archive.example.json` outside any Git worktree, or into an explicitly ignored `.private/` directory. Author actual paragraphs and image paths there. The CLI rejects tracked or unignored source JSON and photos, including symlink targets; Git inspection failures stop publication safely. Paths resolve beneath that source directory; traversal, absolute asset paths, and symlink escapes are rejected.
2. Run `npm run content:validate -- --source /absolute/private/archive.json`. Review tone and alt text locally. Required personal fields cannot contain bracketed placeholders; optional collections may be empty.
3. Run `npm run content:encrypt -- --source /absolute/private/archive.json`. Enter and confirm a long high-entropy passphrase at the hidden prompt. Input is encoded as UTF-8 without trimming or Unicode normalization; whitespace is significant. Never supply it as an argument or build variable.
4. CLI validates, orients/re-encodes supported raster photos, strips metadata, creates full/thumbnail variants, encrypts text/media into staging, and decrypts every record to verify equality/schema.
5. Only after verification, promote the complete bundle into `public/content/`. Failure leaves the previous publication intact and removes staging. Output logs contain counts/status only, never private values or source paths.
6. Run `npm run content:verify`, build, privacy audit, and release check. Inspect the local encrypted preview. Inspect Git diff before publishing.

## Development and tests

Development has a Node-only synthetic fixture provider with a runtime-generated password. The visible sample action is available only in development. Never bundle sample source or fixture credentials into production. Browser tests use synthetic runtime credentials in process memory and test the same cryptographic paths. No real content in screenshots or CI.

## Rotation, backup, and failure

Rotation means re-running encryption from private originals with a new passphrase; replace every encrypted file together. Preserve encrypted backups of originals separately from the password manager. Wrong password and corrupt authentication tag cannot reliably be distinguished. Unsupported versions require supported tooling, not weakened validation. Missing files require restoring a complete matched publication. No partial bundle should be promoted.

## Publishing checklist

- Original sources outside Git; no private names/captions in tracked files or public filenames.
- All plaintext fields validated and owner-reviewed; no required placeholders.
- Fresh salt and unique IVs; authenticated local roundtrip passes for all records.
- No passwords in logs, arguments, env/build variables, fixtures, or browser storage.
- Production artifact and tracked-file audit pass; deployment contains no demo endpoint or sample source.
- Strong passphrase backed up and communicated separately; old-ciphertext limitations understood.

Baseline references: [OWASP PBKDF2](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Web Crypto AES-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams). Record physical-device KDF timing before recipient release; do not silently reduce security to meet a score.
