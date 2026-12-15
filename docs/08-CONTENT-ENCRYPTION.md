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

In each memory, omit `collection` (or set it to `"deck"`) for the spring photo stack. Set `"collection": "film"` for a separate film frame. Assign different `photoId` values to deck and film entries; validation rejects a photo reused across these collections. Titles, captions and alt text remain private and are encrypted as before. The updated reader accepts older publications without a collection field, showing their entries only in the deck. Film stays absent until explicitly authored; existing photos are never automatically duplicated or reassigned. Publish newly authored collection fields with this updated reader, since older strict readers do not recognize the field.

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

## Dated prose and local personal preview (ADR 024)

Optional `language: "id"` marks Indonesian personal prose. Chapter arrays accept plain strings or objects such as `{ "title": "Example note", "dateLabel": "12 January 2030", "paragraphs": ["First example paragraph", "Second example paragraph"] }`. A structured color entry stays one card. Memories may also carry `dateLabel`; separate caption paragraphs with blank lines. All fields remain literal encrypted text. Preserve owner-authored dates rather than guessing missing dates; older publications without these fields still open.

After authoring, the owner enters the passphrase into the existing hidden CLI prompt. The command authenticates and verifies the complete source before publishing locally. Run build and privacy checks, then `npm run preview -- --port 4173 --strictPort` to inspect the built personal version. Enter the chosen passphrase directly in the browser. Only ciphertext belongs in `public/content/`; never alter the synthetic demo provider to serve real prose or a personal passphrase. Vite denies `.private/` through both direct and filesystem URLs. Local publication and a passing structural release check do not authorize deployment or replace physical-device review.

ADR 025 photo slots are generic presentation-only placeholders for photo-free drafts. Existing private source and ciphertext remain unchanged; no re-encryption or new passphrase is required. When actual photographs are selected, add main photos to deck memories and separate detail photos to explicit film records with distinct photo IDs, truthful captions and descriptive alt text, then use the existing verified publisher. No real image is duplicated automatically across collections.

## Two-letter authoring (ADR 027)

The optional strict `birthday` object contains `title`, `opening`, `appreciation`, `writing`, `encouragement`, `closing`, and optional `photoId`. Paragraph groups are bounded arrays of plain strings. `writing` contains one or two objects with `quote`, `author`, `sourceUrl`, `response` paragraphs, and optional quotation `language` (`id | en`). HTTPS attribution URLs must have no credentials, whitespace or control characters. Quote language applies to the excerpt; responses inherit the archive language. Every text participates in personal-placeholder rejection; any portrait ID must resolve in `photos`. The existing publisher preserves this object in its validated roundtrip.

An absent birthday preserves legacy archives and offers only gratitude. A malformed present birthday rejects the complete archive. Pair the updated reader and new publication; older strict readers reject the extension. Ciphertext stays format v1. Source validation and synthetic roundtrips do not prove that the currently published personal archive contains both letters. Owner-entered hidden-prompt encryption, verification and a local unlock of the new package remain necessary.

## Optional audiovisual sources (ADR 028)

Install FFmpeg and ffprobe on PATH before validating/publishing audio or video. Source `soundtracks` entries contain `letter` (`gratitude` or `birthday`), `title`, `artist`, and a contained relative `source` path. Source `videos` entries contain `id`, `title`, `caption`, and `source`. All files follow the same ignored/private source checks as photographs. Invalid present collections reject the publication; absent collections remain compatible.

Only local containers are accepted; playlists and network input protocols are rejected. Audio is normalized to AAC/M4A and video to H.264/AAC MP4 with bounded dimensions, duration and encrypted size. Original metadata is stripped, then authenticated decryption and normalized media metadata are verified before atomic promotion. Public output still contains only opaque encrypted binaries and the encrypted manifest. The publisher retains the existing 25 MB per-asset and 150 MB preparation bounds.

## Owner preview before choosing a publication password

`npm run preview:local -- --source <private JSON>` starts a separate local-only owner preview (ADR 030). It generates a temporary random credential in memory, prepares verified encrypted assets outside `public/`, and opens the letter chooser without asking the owner to type a password. The credential is delivered only to the loopback preview page, with no-store responses and origin/host restrictions; it is not a recipient password and is never a Vite environment variable, fixture, saved file or log. Stopping the ready server removes its temporary bundle. The release command still requires the owner's password and authenticated verification. The production entry never has this shortcut.
