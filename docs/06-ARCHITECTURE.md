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

`ArchiveContent`: schemaVersion 1; mode `demo | personal`; greeting string; chapters object with `thanks`, `colors`, `growth`, `closing` paragraph arrays; memories array; wishes array; photos array. `Memory`: id, title, caption, optional photoId. `Wish`: id, title, paragraphs. `Photo`: id, file, thumbnailFile, MIME, width, height, alt. Public photo filenames are opaque and only referenced in the encrypted manifest. Source authoring schema replaces encrypted photo descriptors with contained local source paths. Every reference must resolve uniquely.

## Runtime API

`decryptArchive(envelope, password)` resolves `{ archive, key }` after GCM and schema checks. `decryptAsset(bytes, key, publicationId, file)` authenticates a binary media record. Session state is locked/loading/unlocked/error and keeps keys outside serializable reactive state. Generation counters discard old async results. Media cache revokes URLs on eviction/lock.

## Presentation and navigation

One document, six private chapter sections after the entrance. Native hash links need no Vue Router or server rewrite. Generic IDs disclose no personal data. The shell dynamically loads the archive view only after unlock. Rendering uses text bindings, never v-html. Error states distinguish unavailable payload, unsupported format, authentication failure, and recoverable media failure without leaking private details.

## Build and dependencies

Vite + Vue plugin + Tailwind Vite plugin, strict TS, npm. Zod justifies a shared runtime schema; Sharp and secure prompt tooling are CLI-only; axe and Lighthouse are QA-only. No runtime services, analytics, remote fonts, animation framework, or state library. Development sample machinery belongs to Vite's Node configuration and cannot enter production imports. Production with no publication builds the public unavailable shell; release validation rejects it.

## Performance

Initial JS budget 150 KB gzip. Load archive code after unlock; lazy-decrypt media, limit retained images, reserve aspect ratios. Avoid whole-gallery buffers and base64 media. Encryption files remain binary. No service worker; network loss only supports already loaded resources. Measure both locked and unlocked state using synthetic content.
