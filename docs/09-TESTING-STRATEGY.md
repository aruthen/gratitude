# Testing strategy

## Reference interaction inspection, 2026-11-17

Used live browser interaction on the owner-selected [designer view](https://naufaldsalim.com/?view=designer) and its [Interaction Lab](https://naufaldsalim.com/interactions), whose inventory lists 16 explorations. The following records representative primary interactions, not exhaustive permutations of all settings or a certification of the external site. No external code or photographs were imported.

| Exploration              | Action and observed result                                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A little pull            | Click changed the button to its greeting/feedback state.                                                                                                                |
| A little identity        | Click exposed the reverse; diagonal drag tilted the card and it returned without flipping.                                                                              |
| Moments in a little deck | Horizontal drag advanced the photograph and counter from 1 to 2.                                                                                                        |
| Between the lines        | Clicked a highlighted role; its explanatory floating card appeared.                                                                                                     |
| A different angle        | Activated the photography row; its preview entered the selected state.                                                                                                  |
| A weekend on film        | Pulled the film end; frames unrolled. Activated a visible frame; its animation state changed.                                                                           |
| A passing collection     | Dragged through the stage; a trail of transient photographs appeared.                                                                                                   |
| A different perspective  | Dragged the ribbon; the photo positions changed and the hovered frame appeared monochrome.                                                                              |
| Let it bloom             | Entered synthetic text; letters rendered with growing vine decoration.                                                                                                  |
| A little room to type    | Entered synthetic text, changed keyboard style and increased zoom from 90% to 100%.                                                                                     |
| Photobox                 | Switched booth, entered strip selection, selected a strip; the start control became enabled. Camera capture was not exercised because it requires device-camera access. |
| QR Wizard                | Used the public example.com URL, chose Wind and cast; the generated QR and altar controls appeared. No sharing or download performed.                                   |
| Pixel Village            | Opened the demo and invitation, selected a character and entered the scene. Sent a movement key; movement itself was not separately verified. No RSVP submitted.        |
| Kanji cards              | Revealed a reading and pressed Right; the recalled count became 1 of 3.                                                                                                 |
| Photo gallery            | Opened a photo, advanced the lightbox from 1 to 2 of 72 and closed it.                                                                                                  |
| 3D camera                | Dragged the rendered model; the viewing angle visibly changed.                                                                                                          |

Applied only the card interaction lessons requested for this archive: separate click and drag, resist large displacement, return on release, preserve readable text and keyboard alternatives. Full photobox capture and exhaustive game/settings coverage remain untested; the external site is not modified.

## Focused spring-study inspection, 2026-11-17

On the owner-provided [spring study](https://naufaldsalim.com/interactions?study=spring), the selected demo is “Moments in a little deck.” Live browser actions verified left drag 1→2, right drag 2→3, and click 3→4; the outgoing card changes depth and returns behind the next photograph. Applied to chapter 02 only. Reference photographs, captions and source code were not imported.

## Focused film-study inspection, 2026-11-17

Opened the owner-selected [Kodak film study](https://naufaldsalim.com/interactions?study=kodak-film). Live browser inspection observed a fixed canister with an empty curved film leader. Pulling the leader right exposed photographs and perforations; dragging it left rewound the frames to the empty end. Clicking a visible frame changed its appearance and checked state. Applied the physical roll and frame-response pattern, using our own warm palette and generic canister label. No reference photographs, private captions, branding or source code imported.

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

ADR 024 dated personal prose, 2026-11-18:

- PASS: legacy and structured chapter validation, human-readable date labels, private language metadata, nested placeholder rejection, encrypted publication roundtrip and source equality. Automated fixtures contain synthetic material only.
- PASS: dates and paragraphs remain grouped with their story; each reflection stays one color card; optional dates stay absent; personal text has Indonesian language metadata; lock removes decrypted content. The owner unlocked the actual built local publication and live review confirmed the seven story dates and readable grouped notes.
- PASS: 51 unit/integration tests, 98 E2E passes / 19 intentional skips, six production/base-path scenarios, lint/format/types/build/privacy. Three-engine axe includes WCAG 2.1 A label checks; six-width overflow regression and 390px/1440px synthetic dated-note visuals pass. Follow-up screenshot capture hides the sticky header only in the artifact to avoid obscuring the section; product behavior is unchanged.
- PASS: private source URLs are denied by development Vite, including direct, `/@fs` and raw-query access; normal source/media paths remain usable. Source text remains ignored and encrypted before browser publication. JS gzip: 67,406 bytes root / 67,410 project path. Lighthouse and physical-device/VoiceOver reviews were not rerun; recipient release remains pending.

ADR 023 relaxed film gesture arbitration:

- PASS, reproduced before fixing: the live preview rejected a 60px diagonal mouse drag; a mostly horizontal 90px drag worked. The new browser regression failed on a 2px horizontal / 14px vertical move (actual offset 0px).
- PASS, behavior: tiny and diagonal mouse movement follows exact horizontal deltas, reversal/re-grab remains continuous, and interruption retains the current position. Native touch still pulls, toggles negatives and scrolls vertically. The same live 60px diagonal drag now leaves exactly 60px extension.
- PASS, verification: 48 unit/integration tests, 95 full browser passes / 19 intentional skips, six production engine/base-path scenarios, lint/format/types/build/privacy. Three-engine axe and six-width overflow checks pass; existing mobile/desktop film screenshots refreshed. Built JS 66,968 bytes gzip at root and 66,973 at project path. No visual styling changed. Physical phone/VoiceOver and recipient release remain pending; Lighthouse was not rerun.

ADR 022 continuous pull and stationary negative-photo hover:

- PASS, direct manipulation: exact arbitrary release positions, multi-frame travel, re-grab continuity, immediate reversal after endpoint overshoot and fractional responsive sizing. No release snapping or track animations remain.
- PASS, visual behavior: original photos invert and zoom only inside their crop; frame and caption bounding rectangles stay identical. Caption has a 75% black background and inset left/bottom spacing. Native touch toggles negative on/off, reduced motion removes zoom, and keyboard focus/navigation stays usable.
- PASS, presentation: outer stage border/background removed; keyboard focus transferred to a canister outline. Inspected mobile normal and desktop negative screenshots, with refreshed rolled/open/negative captures at 390px/1440px. Independent content and original palette retained. Six-width overflow and three-engine axe pass.
- PASS, verification: 48 unit/integration tests, full 93 E2E passes / 18 intentional skips, final panel-removal matrix 20 passes / seven corresponding skips, six production engine/base-path scenarios, lint/format/types/build/privacy. Built JS 66,956 bytes gzip at root and 66,962 at project path. Physical phone/VoiceOver and recipient release remain pending; Lighthouse was not rerun for this revision.

ADR 021 pull-out film canister:

- PASS, behavior: stationary canister, bounded rightward pull/leftward rewind, frame settling, trailing-click suppression and cancellation. Independent deck state and distinct film photos remain. Native Chromium touch verifies pull, tap and vertical page scroll.
- PASS, keyboard/resilience: leader activation, arrow/Home/End navigation, offscreen frame focus reveal, leader focus rewind, pressed colour state and lock reset. Native WebKit Option+Tab traverses buttons. Live reduced-motion cancellation and responsive frame preservation pass; full captions remain accessible and immediate.
- PASS, visual: inspected rolled/open states at 390px and 1440px. Warm sand/ink canister, ivory stage and original palette retained; cylinder shading has a physical purpose. Six-width overflow and three-engine axe pass. No new personal content or reference photos.
- PASS, checks: 48 unit/integration tests, 89 browser passes / 16 intentional skips, six production/base-path scenarios, lint/format/types/build/privacy. Total built JS 66,928 bytes gzip (root), 66,935 (project). Physical-phone/VoiceOver release review remains pending; Lighthouse figures below describe the earlier ADR 020 run.

ADR 020 independent deck and film:

- PASS, interaction/content: lower arrow buttons and film buttons absent; deck and film have distinct photo IDs; deck cycling leaves film content/scroll unchanged; region-local keys scroll film without changing deck/page position. Film-only archives have no empty stack, older untagged memories remain in deck, and photo-free notes remain navigable with keyboard focus preserved across layout changes.
- PASS, validation/publication: optional collection tags accepted, unknown tags and cross-collection photo reuse rejected, old records preserved, and tags survive verified encrypted publication. Tests were observed failing before the schema and separation changes.
- PASS, improvement/visual: fixed film screen-reader text escaping the scroller and causing horizontal page overflow. Inspected complete film and gallery at 390px/1440px; original palette and distinct synthetic images retained. Six-width overflow and three-engine axe pass.
- PASS, checks: 48 unit/integration passes, 83 E2E passes / 13 intentional skips, six production root/project scenarios, full lint/format/types/build/privacy, and final screenshot capture. Lighthouse locked scores 100 performance / 100 accessibility / 96 best practices; unlocked snapshot 100 accessibility / 100 best practices. Gallery blocking 0ms, CLS 0.0272; local synthetic unlock 190ms. Physical device/VoiceOver and release remain pending.

ADR 019 spring photo deck:

- PASS, behavior: cyclic click/keyboard and left/right drags, short-drag return, direction-specific outward/depth motion, incoming settling, immediate caption/film state, rapid selection interruption and bounded explicit Previous/Next controls. Native Chromium touch checks both swipe directions and tap.
- PASS, media/accessibility: same outgoing decoded URL retained through the transition, revoked afterward; all collected URLs revoked on lock. Single-photo, photo-free memories, retry, keyboard focus, reduced-motion cancellation and three-engine axe pass. Preview/outgoing layers are inert and aria-hidden.
- PASS, visual identity: inspected normal-motion desktop/mobile stacks and updated gallery screenshots; original ivory/ink/rose, local fonts, natural text and other chapters preserved. ENERGY 2 / RHYTHM 3 / MOTION 2 retained; no autoplay or external imagery.
- PASS, checks: 80 E2E passes / 13 documented skips, 46 unit/integration passes, six production scenarios, lint/format/types/build/privacy and six-width overflow. Physical mobile/VoiceOver and personal release remain pending.

ADR 018 hanging-card delivery:

- PASS, behavior: fixed page-relative upper anchor (<0.5px displacement), lower cord/socket connection (<1px), large pulls in both axes, continuous re-grab, settling, cancellation and native horizontal-then-vertical touch in both keepsake locations. Native vertical scrolling remains available.
- PASS, lifecycle and resilience: measured zero pending frames at rest, reduced motion, simulated hidden document and lock. Resize resets motion; keyboard control and readable single-face content remain. Pure spring tests cover release momentum, four-second settling, display-rate consistency and stalled-frame bounds.
- PASS, visual identity: original palette and typography, single face and unchanged color notes. Inspected synthetic desktop/mobile pulled states and desktop return; recorded reports/hanging-motion.webm. ENERGY 2 / RHYTHM 3 / MOTION 2 retained; motion responds only to input and stops at rest.
- PASS, verification: 46 unit/integration tests, full 72 browser passes / 12 intentional skips, six production scenarios, lint/format/types/build/privacy. Six-width overflow and three-engine axe gates pass. Physical phone and VoiceOver remain pending.

ADR 017 single-sided swinging cards:

- PASS, behavior: entrance and opening-chapter cards follow actual mouse pulls, with clips inside the moving element. Color-note tests sample actual positive/negative rotation during the damped return, assert settling and cancellation, and verify independent Enter/Space nudges and reset on lock. Native Chromium touch verifies horizontal pull, vertical scroll and tap after scroll inertia settles.
- PASS, accessibility/resilience: all text stays visible on one face, no toggle semantics, stable height, long escaped content at 320px, Escape cancellation and live reduced-motion changes. Three-engine axe checks and six-width overflow matrix pass.
- PASS, purpose and visual identity: single-sided tactile notes follow the owner’s refined scope; no flip or new personal copy. Original ivory/ink/rose, typography and ENERGY 2 / RHYTHM 3 / MOTION 2 retained. Inspected refreshed entrance and color-section screenshots at 390px and 1440px.
- PASS, verification: full browser matrix 66 passed / nine intentional skips; final targeted card matrix 14 passed / four skips after the explicit ref typing correction. Full check includes 42 unit/integration tests, strict types, lint, formatting, build and privacy audit; six production scenarios pass. Physical phone, zoom and assistive-technology acceptance remain pending.

Historical delivery evidence follows; ADR 017 supersedes prior flip behavior.

ADR 016 color-card delivery:

- PASS, behavior: independent click/Enter/Space flips, drag/click separation, real pointer cancellation, native horizontal touch and vertical scrolling, Escape and lock reset verified by browser tests.
- PASS, accessibility/resilience: current-face descriptions, stable height, long literal text at 320px, reduced motion and zero axe violations on front/reverse states across three engines. Physical assistive-technology review remains pending.
- PASS, purpose and identity: bounded pull communicates direct manipulation; flip reveals the reverse of a note; ivory/ink/rose, existing type and ENERGY 2 / RHYTHM 3 / MOTION 2 retained under ADR 016. No invented personal content or external assets.
- PASS, visual/build evidence: inspected desktop/mobile screenshots and live local flip/drag; full 64 browser passes plus eight intentional skips, 42 unit/integration passes, six production scenarios and build/privacy checks.

ADR 015 palette restoration: PASS, original core colors verified against b360631. Targeted browser checks pass (10 passed, two duplicate viewport skips), including axe, six-width overflow, motion and film navigation. PASS, mobile entrance and desktop gallery screenshots visually inspected. PASS, measured text/control contrasts and build/privacy audit; typography, composition, behavior and content remain unchanged. The white/blue consistency evidence below describes the historical ADR 013 revision; current palette is ivory/ink/rose under ADR 015.

ADR 014 follow-up: PASS for scoped content interaction changes. Three new regressions pass across Chromium, Firefox and WebKit: horizontal drag/cancellation/vertical-axis lock, directional/reduced motion, and film visibility without page scroll or focus movement. Full results: 55 browser passes, five intentional skips, 42 unit/integration passes and six production scenarios. Updated decoded desktop/mobile gallery screenshots inspected. Existing six-width overflow and axe gates pass. No new palette, type, content or layout decisions; motion purpose and existing ENERGY 2 / RHYTHM 3 / MOTION 2 direction are recorded in the design system.

- PASS — Purpose and visual direction: the owner-selected designer reference and keepsake brief drive the reversible note, photo deck, film strip, paper letters and varied chapter composition; no marketing templates, stock imagery, fabricated memories, analytics, or reply requests.
- PASS — Functional controls and states: tested password/show-hide, empty/wrong/corrupt/unavailable states, chapter links, gallery controls, letters, restart, close, failed view loading, and missing-media retry.
- PASS — Responsive/accessibility automation: six-width overflow checks, keyboard/reduced motion, visible focus styling, 44px primary controls, and zero axe violations in tested locked/unlocked states. Physical screen-reader and real zoom review remain an explicit release gate.
- PASS — Evidence and resilience: real production builds, three browser engines, inspected screenshots, source/artifact audits, and bounded in-memory media cleanup. Scores and results reported from actual runs; no certification or absolute-secrecy claims.
- PASS — Consistency: centralized white/ink/blue tokens (ADR 013), one light theme, licensed local typography, restrained finite motion, image dimensions reserved, no dead navigation. Screenshot capture uses reduced motion for stable visual evidence.

## Reference revision verification

The final 51-case browser matrix has 46 passes and five intentional skips: two duplicate viewport matrices, two non-Chromium cases for CDP-only native touch input, and the desktop-mouse case on the iPhone project. All engines additionally run the original touch-event/gallery flow. New coverage verifies note-face accessible descriptions, keyboard turning/reset, native pointer/touch ordering, bounded mouse/keyboard navigation, and focus retention across photo-free memories. All three independently reviewed regressions failed before their fixes and pass afterward. The complete check command (42 unit/integration tests, lint, format, types, build, privacy audit) and six production engine/base-path scenarios passed after the final UI changes. Current JS total is approximately 61 KB gzip.

ADR 025 regression coverage uses synthetic-only encrypted photo-free prose: visible deck and film placeholders, matching titles/dates/paragraphs, independent selection, mouse deck cycling and arbitrary film pull/re-grab, stationary negative-hover frames, reduced motion, lock/reset, three-engine accessibility and narrow/wide screenshots. Existing encrypted-photo, mixed-note, film-only and native-touch regressions remain required.

ADR 026 pins @playwright/test 1.66.0-alpha-2026-11-17 for fixed Firefox build 1578; stable 1.65.1/build 1572 crashes on cross-world ARIA reference reflection. Install browser binaries with `npx playwright install chromium firefox webkit` after `npm ci`. A synthetic regression reads a section's ARIA references across role lookup, page evaluation and a full axe scan, then verifies subsequent interaction. No axe exclusions or browser-preference workarounds are used. Film leader activation is also tested with the pointer outside the roll, preventing a hover event from concealing an invalid caption index. Replace the temporary prerelease pin with a fixed stable version only after rerunning these checks.

## Two-letter regression coverage (ADR 027)

`tests/birthday.test.ts` exercises source and encrypted schemas, legacy omission, malformed-present rejection, placeholders, safe attribution links, quotation language and portrait references. Publisher roundtrip checks preserve both letters and opaque encrypted media. `tests/e2e/letters.spec.ts` covers the password-only entrance, relocated keepsake, chooser focus, keyboard/reduced motion, drag/cancel suppression, legacy choices, return/reload/restoration, blob URL revocation, portrait-independent empty-gallery fallback, axe and six viewport sizes. Existing card/film/deck tests now enter through the chooser. Synthetic production checks exercise both letters at root and project bases; performance measures authenticated entry to the chooser separately from reading navigation. No real photographs or prose belong in automated fixtures or screenshots.

## Audiovisual coverage (ADR 028)

Synthetic FFmpeg-generated tones and solid-color clips exercise source validation, strict manifest fields, file collisions, duplicate letter tracks, playlist rejection, normalization, authenticated roundtrip, tampering and failed-publication preservation. Browser checks cover per-letter selection, autoplay fallback, exclusive sound ownership, URL revocation on return/lock, and accessibility. The built root/project matrix plays encrypted audio/video under production CSP in all three engines. No real media enters test fixtures or screenshots. Physical phone playback and the actual personal clip soundtrack/caption review remain manual release checks.

ADR 029 gallery checks use 64 synthetic remaining images. Verify disjoint selection, placement after closing, lazy thumbnails/full-image viewing, modal accessibility/focus, URL revocation and lock; pointer drag versus click, pan/cancel, keyboard zoom/movement/reset, fit, narrow/wide layouts, reduced motion, and native Chromium touch drag/pinch/page scrolling. CDP touch tests are intentionally skipped in the other two engines; their pointer, keyboard, responsive and modal flows still run. Built root/project scenarios include the remaining-photo viewer under the production CSP.
