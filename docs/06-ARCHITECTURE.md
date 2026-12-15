# Architecture

## Boundaries

```mermaid
flowchart LR
  P[Private source outside Git] --> V[Local schema and image validation]
  V --> E[Local Web Crypto encryption]
  E --> C[Public ciphertext publication]
  C --> G[GitHub Actions: no password]
  G --> H[GitHub Pages static shell and ciphertext]
  H --> B[Browser: password-derived key]
  B --> M[Authenticated content in memory]
  M --> U[Vue chapters and blob images]
  U --> L[Lock: clear references and revoke URLs]
```

`shared/content.ts` owns schemas/types; `shared/crypto.ts` owns format and Web Crypto. CLI and browser consume these same modules. `src/` owns components/composables; `scripts/` owns offline authoring, development fixture server, release and privacy checks. Public non-sensitive assets include local fonts and generic shell artwork only.

## Content contract

`ArchiveContent`: schemaVersion 1; mode `demo | personal`; greeting string; chapters object with `thanks`, `colors`, `growth`, `closing` paragraph arrays; memories array; wishes array; photos array. `Memory`: id, title, caption, optional dateLabel, optional photoId, optional collection (`deck | film`). Missing collection means deck. Photo IDs cannot be shared across deck and film; existing archives remain valid without modification (ADR 020). `Wish`: id, title, paragraphs. `Photo`: id, file, thumbnailFile, MIME, width, height, alt. Public photo filenames are opaque and only referenced in the encrypted manifest. Source authoring schema replaces encrypted photo descriptors with contained local source paths. Every reference must resolve uniquely.

## Runtime API

`decryptArchive(envelope, password)` resolves `{ archive, key }` after GCM and schema checks. `decryptAsset(bytes, key, publicationId, file)` authenticates a binary media record. Session state is locked/loading/unlocked/error and keeps keys outside serializable reactive state. Generation counters discard old async results. Media cache revokes URLs on eviction/lock.

## Presentation and navigation

One document with a password entrance and an authenticated LetterCollection owning an ephemeral picker/gratitude/birthday choice. LetterPicker renders one or two semantic paper envelopes without receiving photo records or the archive session (ADR 031). It owns only temporary press/tilt state and focus; the chooser makes no media requests. ArchiveView retains the six gratitude chapters; BirthdayLetter renders the separate structured letter. Inactive screens unmount to release media and motion. Every unlock clears old chapter fragments and starts at the picker; opening and returning restore appropriate heading/button focus. Native hash links need no Vue Router or server rewrite. Generic IDs disclose no personal data. The shell dynamically loads LetterCollection only after unlock. Rendering uses text bindings, never v-html. Error states distinguish unavailable payload, unsupported format, authentication failure, and recoverable media failure without leaking private details.

ColorNote receives an existing paragraph/index and retains useSwingCard for bounded pointer input and finite Web Animations. KeepsakeNote uses useHangingCard with explicit card/scene refs: native pointer capture, fixed SVG anchor and connected cord path, grab-offset continuity, viewport constraints and requestAnimationFrame scheduling. A pure hangingMotion module integrates damped translation/rotation and tests momentum, frame-rate consistency and settling independently of Vue. The controller removes observers/listeners and cancels capture/frames on unmount. All state is ephemeral; content, session and cryptography contracts are unaffected.

MemoryGallery filters deck and film entries and owns only deck selection/caption and bounded gallery arrow-key navigation. MemoryFilm renders the independent film collection in a pull-out canister and owns only film-local colour/caption state. useFilmRoll accepts an explicit element ref and collection count, handling bounded pointer pull, touch-only axis arbitration, capture, frame-step keyboard navigation, focus visibility, responsive sizing and lifecycle cancellation. Pointer deltas retain arbitrary offsets without release quantization or track transitions, and resize preserves fractional extension. Mouse/pen deltas apply immediately regardless of vertical travel; interruptions retain the current offset, and unchanged ResizeObserver notifications leave active grabs intact (ADR 023). CSS zoom/inversion applies only to the image; its frame and inset caption remain fixed. The film has no outer panel, and the canister shows region keyboard focus. There are no selection events or state connecting the film to the deck. No visible lower navigation buttons remain. PhotoDeck renders the active full image, at most two thumbnail previews and one temporary outgoing full image. It preserves keyed PrivateImage instances during handoff, avoiding a second fetch/decryption of the outgoing photograph. PrivateImage's optional retainWhenHidden is used only on that temporary layer so IntersectionObserver clipping cannot blank it mid-animation; ordinary image loading/visibility behavior remains unchanged. Its watch sources compare photo ID, thumbnail mode and visibility individually. Finishing or cancelling removes the layer and revokes its URL through the existing session API; lock/unmount still revokes every issued URL. The optional memory collection field is validated by the shared schema; cryptography APIs remain unchanged.

## Build and dependencies

Vite + Vue plugin + Tailwind Vite plugin, strict TS, npm. Zod justifies a shared runtime schema; Sharp and secure prompt tooling are CLI-only; axe and Lighthouse are QA-only. No runtime services, analytics, remote fonts, animation framework, or state library. Development sample machinery belongs to Vite's Node configuration and cannot enter production imports. Production with no publication builds the public unavailable shell; release validation rejects it.

## Performance

Initial JS budget 150 KB gzip. Load archive code after unlock; lazy-decrypt media, limit retained images, reserve aspect ratios. Avoid whole-gallery buffers and base64 media. Encryption files remain binary. No service worker; network loss only supports already loaded resources. Measure both locked and unlocked state using synthetic content.

ADR 024 adds optional archive language (`id | en`) and dated chapter passages. Each existing chapter array accepts strings or strict `{ title?, dateLabel?, paragraphs }` objects; wishes retain their existing paragraph arrays. StoryPassage renders grouped prose, ColorNote renders one whole passage per card, and memory captions preserve blank-line paragraph boundaries. Human-readable date labels are limited to 160 characters. All new fields stay inside the encrypted manifest and participate in placeholder validation. Personal text containers carry their language independently of the English shell. Development Vite file serving denies ignored private sources explicitly.

ADR 025 adds a computed presentation fallback in MemoryGallery only when gratitude photo references and explicit film entries are absent and deck memories exist. The same immutable memory records supply main-photo deck slots and detail-photo film slots, with independent local navigation. PhotoDeck accepts optional media and snapshots the date label with the outgoing title; PhotoPlaceholder supplies generic text without media requests. No archive/session schema mutation or publishing work is required. Existing actual-photo and mixed-gallery paths remain in place.

ADR 027 adds optional strict birthday content with bounded paragraph groups, one or two attributed quotations/responses, safe HTTPS source links, optional quotation language, and an optional validated photo ID. Shared validation and publishing retain the unchanged v1 cryptography. Legacy archives offer gratitude only; malformed birthday never silently falls back. A birthday-only portrait does not suppress gratitude photo slots. No separate About Us page, router, date gate or persistence is introduced.

ADR 028 adds strict optional video and soundtrack records. `LetterCollection` provides a playback coordinator; `LetterMusic` mounts only for the active letter, and `PrivateVideo` loads its encrypted file on demand. `usePrivateMedia` shares loading, playback and URL cleanup. The CLI normalizes and inspects audiovisual assets through `av-media.ts`; raw media never enters public staging. CSP permits only same-origin/blob media. FFmpeg is a local authoring/test dependency, not a browser dependency.

ADR 029 adds `PhotoCanvas`, `PhotoViewer` and `usePhotoCanvas`. `ArchiveView` computes unused photo records from existing validated relationships. The gallery uses `PrivateImage` for lazy thumbnails and full-image cleanup; it never creates a second media or crypto path. Positions, viewport transform and dialog selection live only in the mounted component. The manifest and v1 envelope are unchanged.

ADR 030 adds an isolated authoring preview: `scripts/local-preview.ts` prepares a temporary authenticated publication, `local-preview-build.ts` builds `src/local-preview/`, and `local-preview-server.ts` binds loopback with an exact resource allowlist. The preview entry uses the existing `createSession` and `LetterCollection`. The normal `src/main.ts` dependency graph never imports this entry, and the preview build never copies `public/`. Both use the same presentation and media lifecycle.
