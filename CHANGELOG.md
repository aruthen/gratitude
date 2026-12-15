# Changelog

All notable changes are recorded here using Keep a Changelog conventions.

## [Unreleased]

### Added

- Published the owner-authorized encrypted archive at https://aruthen.github.io/gratitude/ after all release gates passed. Verified the live password entrance, all 162 ciphertext files and nine hosted synthetic browser flows.

- Owner-only loopback preview that opens the latest private letters without password entry, using a separate temporary authenticated bundle and the existing media/session lifecycle. Recipient publishing is unchanged.

- Final private photo canvas for remaining photographs, with independent drag/pan/zoom, fit/reset, keyboard and touch controls, fullscreen and a focus-managed full-image viewer.

- Optional encrypted letter soundtracks and native video players with exclusive audio focus, autoplay fallback, in-memory cleanup and verified local FFmpeg normalization.

- Authenticated two-letter chooser and separate birthday view with validated quotations, responses and optional encrypted portrait; legacy archives retain a gratitude-only choice.

- Reversible color-note cards with independent keyboard/touch flip, bounded elastic pulling, drag/click separation, cancellation, stable content height and reduced-motion behavior. Existing personal paragraphs and original palette retained.
- Documentation foundation for the private editorial archive.
- Approved implementation and security contracts, acceptance backlog, and deployment boundaries.
- Seven-experience Vue archive with editorial typography, local fonts, keyboard/touch controls, reduced motion, and explicit synthetic preview.
- Shared validated Web Crypto format, encrypted binary photos, hidden-prompt offline publishing, metadata stripping, and verified atomic publication.
- In-memory session locking, URL cleanup, streaming bounds, and recoverable network/asset errors.
- Unit, browser, privacy, accessibility, production-path, and performance verification tools.
- Read-only CI and manual, gated GitHub Pages deployment workflows.

### Changed

- Pace raw native-touch test phases to model finger gestures on Linux Chromium, retaining every tap, swipe and scrolling assertion. This resolves the two reproduced failures that blocked the first Pages deployment.

- Completed the owner-password publication of 77 photos, five selected videos and two soundtracks. Prepared the explicitly authorized aruthen/gratitude GitHub Pages release with FFmpeg in the deployment workflow and patched cross-spawn/minimatch development dependencies; dependency audit is clean.

- Removed supplementary chooser sentences and decorative private-section labels. Full-photo viewing now omits the visible caption while keeping image alternative text. Excluded the first selected meal video from the private draft, retaining five videos and the original files.

- Replaced the chooser photograph and boxed choices with standalone paper envelopes, positioned left/right with fold, lift and pointer-tilt feedback. Added spatial keyboard navigation and preserved native touch scrolling, readable labels and reduced motion.

- Curated six representative photographs per deck/film sequence with distinct photo IDs and thematic captions. Expanded private sources contain 77 photos, five selected videos and two soundtracks after the owner exclusion; final passphrase entry and verified replacement encryption are complete; GitHub deployment is authorized.

- Deck photographs share a fixed 4:5 frame; existing fixed film frames and proportional crops are retained. The former hanging chooser portrait is superseded by the photo-free envelope design (ADR 031).

- The public entrance focuses on the password. Its earlier relocation of the hanging keepsake into the chooser is superseded by ADR 031; the interior gratitude note remains. Letter returns restore focus and release inactive media.
- Prepared replacement personal letters, short captions and five original photographs in ignored private sources. The owner completed and verified that publication; a larger media replacement is now being prepared.

- Restored the photo deck and film for photo-free drafts with clearly labelled main/detail placeholders linked to existing story titles, dates and paragraphs. Preserved independent gestures, original palette and unchanged encrypted content/passphrase.

- Integrated the owner-approved dated Indonesian draft through private authoring and a locally verified encrypted publication. Added backward-compatible grouped passages, date labels, language metadata and preserved caption paragraphs; personal photographs remain unselected.
- Included visible note text in accessible names and expanded WCAG label checks. Blocked private authoring files from Vite development file serving, including filesystem/raw-query routes.

- Removed the film drag direction gate for mouse/pen so tiny and diagonal movements respond immediately. Interrupted pulls retain their current position; touch keeps vertical page scrolling.

- Made film dragging continuous with exact release positions, seamless re-grabbing and immediate reversal at roll endpoints. Removed the surrounding film panel. Frames stay fixed while photos zoom slightly from original colour to negative on hover/focus/tap; inset captions use a 75% black background.

- Replaced the plain film strip with a fixed canister and pull-out leader, perforated frames, rightward unrolling/leftward rewinding, and colour/lift feedback on hover, focus or tap. Kept film photos independent from the deck, the original palette, full captions and no lower navigation buttons. Added keyboard, touch, cancellation, resize and reduced-motion checks.

- Removed the lower photo navigation buttons and separated the deck and film into independent photo collections. Film frames scroll without changing the deck. Optional memory collection tags preserve older archives; shared photo IDs across collections are rejected. Original palette and spring card gestures retained.

- Adapted chapter 02 to a spring-inspired Polaroid deck: drag either way or click to cycle, with a sideways exit and return behind thumbnail-backed cards. Caption and film selection remain immediate; outgoing decoded media is retained through the short transition and revoked afterward.

- Added fixed upper anchors and flexible brown cords to the two hanging keepsakes. Free dragging preserves the grab point, release momentum drives a damped return, and mid-swing re-grabbing stays continuous. Original palette and color-note behavior retained.

- Replaced flip behavior with single-sided cards in the entrance, opening chapter and colors section. Shared elastic dragging and finite damped sway support mouse, touch and keyboard; text stays visible and the original palette remains.

- Restored the original ivory/ink/rose palette from the initial implementation, including matching warm surfaces, paperclip and control hover colors; retained the content micro-interactions and current layout.
- Refined content micro-interactions: the front photo follows mouse/touch drag against stationary backing paper, previous/next motion is directional, and the film strip keeps the selected frame visible without moving the reading position. Vertical gestures, cancellation and reduced motion retain usable navigation.
- Applied the owner-selected designer reference: soft white/blue surfaces, compact sans headings with serif emphasis, reversible clipped notes, draggable photo deck, perforated film strip, colored paper paragraphs and letter disclosures.
- Added mouse and keyboard gallery navigation, reduced-motion behavior and regression coverage while retaining encrypted media and session cleanup.

### Fixed

- Repaired Firefox accessibility-audit crashes using the official fixed browser via an exact dev-only Playwright prerelease pin. Preserved all audit rules and accessible markup; added a regression for ARIA references across role locators and page evaluation.
- Fixed film leader activation leaving the empty-caption prompt visible when no photograph was hovered. The visible frame now supplies its message immediately, without altering motion, palette, dates or approved prose.

### Security

- Reject tracked/unignored private sources, unsafe paths, output/source overlaps, altered ciphertext, stale asynchronous state, and incomplete/demo releases.
- Keep real content, credentials, screenshots, and generated test output outside tracked/deployed assets.
