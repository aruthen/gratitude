# A Little Place for You

Private, mobile-first memory archive. Gratitude over longing. Preserve respect, boundaries, and warmth. Never invent personal events, recipient details, photographs, or obligations to reply.

## Required workflow

1. Read this contract, docs/12-TASKS.md, docs/14-HANDOFF.md, and relevant architecture/decision documents.
2. Inspect implementation before changing it. Keep changes scoped to this independent repository.
3. Write meaningful tests first for crypto, validation, publishing, and state transitions.
4. Run relevant checks, inspect the actual output, then update tasks, handoff, and changelog. Never silently override an ADR or mark an unverified task DONE.

## Stack and structure

Vue 3 Composition API, strict TypeScript, Vite, Tailwind CSS, native Web Crypto, npm lockfile, Vitest, Playwright, ESLint, Prettier. `src/` contains presentation and composables; `shared/` contains content and cryptography contracts; `scripts/` contains local authoring and audits; `tests/` contains synthetic-only checks; `public/` contains non-sensitive assets and encrypted publications; `docs/` contains the numbered documentation system.

Use small components, descriptive types, explicit dependencies, and composables for reusable state. Avoid `any`, hidden side effects, giant components, and duplicated encryption logic. Comments explain intent. No router, backend, analytics, remote fonts, CMS, service worker, or HTML content injection.

## Design and accessibility

Keepsake design with the original ivory/ink/rose palette restored (ADR 015): warm paper, dark ink, restrained rose controls, compact sans headings with selective serif emphasis, and tactile notes/photo decks. Follow docs/04-DESIGN-SYSTEM.md. Use centralized tokens. Content determines height; no scroll-jacking. All controls work with touch and keyboard, have names and visible focus, and remain usable with reduced motion. Target WCAG 2.2 AA. Never hide readable text until an animation ends. No fabricated content, decorative stock photos, particles, generic marketing grids, or emotional pressure.

## Security invariants

- Only generic shell and ciphertext may be deployed. Private plaintext stays outside Git or in strictly ignored `.private/`.
- AES-256-GCM authenticated encryption and PBKDF2-SHA-256 are shared between CLI/browser. Fresh publication salt and unique IV per encryption. Do not invent cryptography.
- Unlock requires successful authenticated decryption AND schema validation. No hardcoded passwords, comparison gates, or Vite/CI secrets.
- Passwords/keys/content remain in browser memory only. Revoke object URLs and invalidate pending work on lock. Reload/page restoration locks.
- No real private fixtures, screenshot artifacts, logs, source names, passwords, or keys in commits. Runtime-generated synthetic test passwords only.
- Never render untrusted HTML. Reject unsafe paths and external media. Never deploy or create/change remotes without explicit authorization.
- Client encryption is not server authentication. Offline guessing, compromised code, imperfect memory erasure, and retained historical ciphertext remain risks.

## Definition of done

Documented requirements implemented; lint/format/types/unit/E2E/build/privacy checks pass with evidence; responsive, accessibility and visual reviews recorded; encrypted content lifecycle verified; tasks and handoff current. Keep unavailable manual checks, missing personal content, and deployment visibly pending. Platform completion does not imply recipient-release readiness.
