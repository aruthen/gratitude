# Testing strategy

## Automated layers

Vitest covers content validation, encryption roundtrip, wrong/empty password handling, modified ciphertext/tag, unsupported versions, bounded KDF input, nonce freshness, context substitution, path containment, publishing rollback, and session race cleanup. Use synthetic text and runtime-generated passphrases. Browser E2E supplies cross-runtime coverage: Node encrypts, browser decrypts.

Playwright checks R01–R11: locked DOM, show/hide, empty/wrong/correct password, corrupt/missing payload, gallery/letters, chapter links, lock, reload, back-forward restoration, missing media retry, reduced motion, keyboard, no browser storage, no external network, and loaded-content behavior when offline. Test root and project base paths against builds as well as development.

Use axe for automated accessibility and manual keyboard/screen-reader checks for remaining semantics. Automated scans do not prove WCAG conformance. Capture only synthetic screenshots.

## Viewports and visual review

320×568, 375×667, 390×844, 430×932, 768×1024, 1440×900. Check horizontal overflow, text wrapping, safe areas, 44px controls, image crops, layout shifts, focus visibility, zoom, empty/error/loading states. Inspect mobile and desktop screenshots and perform at least one documented improvement iteration.

## Budgets

Initial JS ≤150 KB gzip. Lighthouse goals: performance ≥90, accessibility ≥95, best practices ≥95. Run locked and synthetic-unlocked states; record actual scores and test conditions. Measure PBKDF2 on a physical representative mobile device before release. Emulation is not physical-device evidence.

## Build and privacy

Run `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, `npm run audit:privacy`, and `npm audit`. Test the auditor with planted forbidden paths and plaintext canaries. Inspect production import boundaries and runtime requests. Test release-check refusal for absent/demo content. Real release verification happens locally; CI has no real passphrase.

## Manual release acceptance

VoiceOver/Safari on a physical phone; desktop keyboard and browser zoom; real-device KDF latency; owner tone/content review; decrypted image orientation and alt text; passphrase exchange and backup; actual HTTPS/base-path deployment. Record unavailable checks as pending, never passed. CI artifacts and visual reports must contain synthetic data only.

## Measured QA, 2026-11-17

- Chromium, Firefox, and iPhone-emulated WebKit passed unlock, locking, reload, corruption, missing assets, gallery, disclosures, keyboard/reduced-motion, and axe checks. The six-width matrix is captured once in Chromium; duplicate runs on the other two engines are intentionally skipped.
- Production root and `/gratitude/` smoke checks passed in all three engines, including actual built JS, encrypted photo decryption, CSP execution, no external requests, and no production demo endpoint. All built JS together measured approximately 60 KB gzip, below the 150 KB initial budget.
- Initial design Lighthouse (before ADR 013, not remeasured for the revision) locked navigation: Performance 100, Accessibility 100, Best Practices 96. Synthetic unlocked snapshot: Accessibility 100, Best Practices 100. Unlocked interaction timespan: total blocking time 0ms, cumulative layout shift 0. Snapshot/timespan modes do not supply a meaningful navigation performance score.
- Synthetic local unlock measured 153ms end-to-end in Chromium on this Mac, including input/submit and reading-view load. This is not physical-mobile PBKDF2 timing or a universal latency guarantee.
- Inspected mobile/desktop entrance, complete chapter composition, and decrypted gallery screenshots. Improvement pass fixed a narrow-screen placeholder overflow, film-number contrast, loading-status semantics, text-only memory rendering, and persistent close access.
- Focused tests verify media URL revocation, late media response rejection after lock, bounded streaming reads, pagehide/pageshow restoration, and actual browser back navigation.
- Workflow YAML parsed locally with Ruby; all five Action SHA pins were checked against upstream tag refs. GitHub-hosted workflows have not run because no remote exists.

Reports and screenshots live in ignored `reports/`. No real personal content was used. Physical-phone, VoiceOver, owner-content review, and live-host verification remain pending. See handoff for final command counts and completion boundaries.

## Design delivery gate

- PASS — Purpose and visual direction: the owner-selected designer reference and keepsake brief drive the reversible note, photo deck, film strip, paper letters and varied chapter composition; no marketing templates, stock imagery, fabricated memories, analytics, or reply requests.
- PASS — Functional controls and states: tested password/show-hide, empty/wrong/corrupt/unavailable states, chapter links, gallery controls, letters, restart, close, failed view loading, and missing-media retry.
- PASS — Responsive/accessibility automation: six-width overflow checks, keyboard/reduced motion, visible focus styling, 44px primary controls, and zero axe violations in tested locked/unlocked states. Physical screen-reader and real zoom review remain an explicit release gate.
- PASS — Evidence and resilience: real production builds, three browser engines, inspected screenshots, source/artifact audits, and bounded in-memory media cleanup. Scores and results reported from actual runs; no certification or absolute-secrecy claims.
- PASS — Consistency: centralized white/ink/blue tokens (ADR 013), one light theme, licensed local typography, restrained finite motion, image dimensions reserved, no dead navigation. Screenshot capture uses reduced motion for stable visual evidence.

## Reference revision verification

The final 51-case browser matrix has 46 passes and five intentional skips: two duplicate viewport matrices, two non-Chromium cases for CDP-only native touch input, and the desktop-mouse case on the iPhone project. All engines additionally run the original touch-event/gallery flow. New coverage verifies note-face accessible descriptions, keyboard turning/reset, native pointer/touch ordering, bounded mouse/keyboard navigation, and focus retention across photo-free memories. All three independently reviewed regressions failed before their fixes and pass afterward. The complete check command (42 unit/integration tests, lint, format, types, build, privacy audit) and six production engine/base-path scenarios passed after the final UI changes. Current JS total is approximately 61 KB gzip.
