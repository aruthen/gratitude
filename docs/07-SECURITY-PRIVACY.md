# Security and privacy

## Threat model

Protect personal letters, captions, photos, alt text, and identifying metadata from public repository/hosting readers without the passphrase. Attackers may download all ciphertext and code, modify local inputs, inspect history, and attempt offline guessing. The owner machine, recipient browser, reviewed deployed application, and dependency toolchain are trusted. A malicious deployed script or compromised device defeats this model.

Client-side encryption is not server-side authentication. The static host cannot enforce reliable rate limits. High-entropy passphrases matter more than UI delays. Public bundle size, number of files, site existence, and update timing remain observable. No absolute secrecy or secure JavaScript memory erasure is promised.

## Controls

PBKDF2-SHA-256 and AES-256-GCM only; random publication salt and unique nonce per encryption. Authenticate context. Bound untrusted format parameters before deriving keys. Private manifest contains asset semantics; public names are random. Strip EXIF/GPS before encrypting photographs. Never trust filename extensions alone.

Vue escaped text, strict schema/asset paths, and production CSP reduce injection risk. Avoid v-html, third-party runtime code, SVG/private HTML uploads, dynamic executable content, and external media URLs. No browser persistence for keys, passwords, or private text. Lock/pagehide invalidates async work and revokes URLs, but copies/screenshots/devtools and garbage-collector memory are outside control.

## Source and delivery

Private inputs live outside Git; `.private/` is only an ignored convenience. Audit tracked paths and generated artifacts, prohibit private-source imports, and test leak detection with synthetic canaries. Scanning cannot recognize every arbitrary secret; owner review remains necessary. Do not force-add ignored content. CI uses synthetic examples only, no real passphrase. Review dependency advisories and pin Actions to commit hashes; do not use pull_request_target for untrusted code.

Production meta CSP permits same-origin scripts/styles/fonts/fetch and blob images, denies objects and arbitrary connections. GitHub Pages cannot supply arbitrary per-project response headers; meta CSP does not enforce frame-ancestors. HTTPS is required outside localhost. noindex discourages indexing but is not confidentiality.

## Incident procedure

1. Stop publishing and remove compromised public artifacts where possible; preserve non-sensitive diagnostics.
2. Treat any committed plaintext or leaked passphrase as exposed, including old Git objects and cached copies.
3. Repair the source of leakage, review dependencies/build, and rerun security checks.
4. Re-encrypt all original content with a new high-entropy passphrase, fresh salt/nonces and opaque filenames; share passphrase separately.
5. Owner decides history rewriting, repository/settings changes, and recipient notification. Never perform those destructive/external actions silently.
6. Explain that deleting history or rotating keys cannot revoke downloaded old ciphertext or plaintext.

Back up source on encrypted storage with separate password-manager recovery. No password-reset service exists. Rollback may restore a known-good shell, but must not restore compromised content keys.
