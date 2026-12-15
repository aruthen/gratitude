# Design system

The owner requested restoring the original ivory/ink/rose palette on 2026-11-17 (ADR 015), superseding ADR 013's white/blue colors. The keepsake composition and content interactions inspired by [naufaldsalim.com, designer view](https://naufaldsalim.com/?view=designer) remain. Original core color values come directly from the first implementation commit, b360631.

Design read: a private collection of letters and keepsakes; ENERGY 2 / RHYTHM 3 / MOTION 2. Ivory paper and dark ink support a warm, readable letter; restrained rose identifies controls and emphasis. The reference's portfolio content, identity, photographs, robot and unrelated tools are not part of this archive.

## Tokens

| Token              | Value / role                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| paper              | #F7F3EB, page                                                                                                         |
| surface            | #EEE9DF, object stages                                                                                                |
| card               | #FFFDF7, note surface                                                                                                 |
| ink                | #35332F, headings/body                                                                                                |
| accent             | #805149, links/focus/primary controls                                                                                 |
| accent-hover       | #68413B, pressed-object emphasis                                                                                      |
| muted              | #686157, secondary text                                                                                               |
| line               | #D8D0C3, decorative separators                                                                                        |
| control-line       | #918575, accessible input boundary                                                                                    |
| sand / sage / rose | #DDD3C2 / #938A78 / #A7746B, supporting paper colors                                                                  |
| warm paper         | #FFFDF6, photographic prints and letters                                                                              |
| measure            | 65ch maximum prose                                                                                                    |
| radius             | 3–5px paper, 8px controls, 15–16px stages/cards                                                                       |
| motion             | 160ms feedback, 260ms reveal, 650ms authenticated envelope, 900ms color-note sway; momentum-based hanging-card spring |

Central CSS variables and Tailwind theme mappings define the palette. The three pastel note surfaces distinguish paragraphs in the colors chapter; they are decorative paper treatments, not claimed personal associations. Film perforations and layered photo shadows support the photo-strip/deck metaphor. Shadow is limited to physical paper objects.

## Typography and layout

Local Source Sans 3 provides readable body copy and compact semibold headings; Cormorant Garamond adds selective italic emphasis and letter/card typography. Existing OFL font licenses remain bundled. No remote fonts or new dependencies.

Body 18px/1.75, fluid primary headings about 45–75px. The long development greeting remains smaller sans-serif. Maximum page width 1220px including desktop gutters; inner measure 1092px. Breakpoints at 640px and 960px. Mobile uses 24px gutters, natural document height and stacked objects. Desktop pairs prose with a note, photographs with captions, and growth text with its heading. Wishes form a collection of independently opening letters, becoming a single column on mobile.

## Objects and interactions

- Hanging keepsake (ADR 018): entrance and opening-chapter notes have a brown flexible SVG cord with a fixed upper anchor in the scene. The lower end follows the card's socket through translation and rotation. Mouse/pen can pull in any direction, with resistance beyond 160px and viewport limits. Release retains momentum and settles through a damped spring; grabbing mid-swing preserves position. Tap/Enter/Space gives an impulse; Escape stops it. One always-readable face, original colors and no pressed toggle. Touch preserves vertical scrolling before a horizontal drag is established.
- Photo deck (ADR 019): stacked Polaroids with up to two thumbnail previews. Drag the front card left or right, or click/tap/Enter/Space, to cycle to the next memory; the last cycles to the first. The outgoing card travels sideways, drops behind the stack and settles while the new front rises with restrained overshoot. Short/cancelled pulls return without selecting. Focused gallery Left/Right keys retain bounded chronological navigation. There are no lower arrow buttons; photo-free entries can advance by tapping the note (ADR 020). Caption/selection update immediately. Decorative backs and outgoing media are inert and hidden from assistive technology; retain the existing outgoing image only until the 620ms transition finishes. Reduced motion makes selection instantaneous.
- Film roll (ADR 022/023): a fixed ink/sand canister and curved leader directly on the page, without an enclosing border, panel or stage background. Pull continuously in either direction and stop at the exact release position; no frame snapping, spring resistance or transition lag. Mouse/pen follows the first horizontal delta even on diagonal paths, and interruptions retain the current extension. Only touch classifies direction to preserve vertical page scrolling. Frames stay stationary on hover while only the clipped photo zooms 6% and changes from original colour to negative. The short caption sits 12px from the photo's left/bottom edges on 75% black, unaffected by zoom or inversion; complete text remains below and accessible. Keyboard/touch alternatives and independent deck/film collections remain. Reduced motion retains inversion without zoom. Keyboard focus outlines the canister. The surrounding ADR 015 palette remains unchanged.
- Colored notes (ADR 017): every original paragraph remains on one visible face with natural content height. Their existing useSwingCard pull/sway behavior supports mouse, touch and keyboard; ADR 018 does not add hanging cords to color notes. Existing warm paper, sage and rose surfaces remain. Reduced motion disables displacement and sway; text stays readable.
- Wishes: native details/summary letter cards retain independent open/closed state, keyboard behavior and recoverable layout for long text.

Persistent close control and generic hash navigation remain. Empty/media-error/loading states remain available. Reduced motion removes animated transitions, card tilt/drag transforms and smooth scrolling; the same controls and content still work. No automatic visual loops, particles, scroll-jacking, tracking or persistence. Optional letter audio follows ADR 028.

The owner's follow-up limits further reference adaptation to micro-interactions within content (ADR 014). Typography and page composition are retained; ADR 015 restores only colors. Front-photo drag provides direct manipulation; thumbnail backs establish depth; the finite outward-and-behind motion explains deck cycling (ADR 019); pulling the film out explores a separate collection (ADR 021). These remain within the existing ENERGY 2 / RHYTHM 3 / MOTION 2 direction.

## Verification

Palette verification is recorded in the current handoff. Transient opacity on the note was removed during the earlier reference revision after accessibility checks detected low contrast during the reveal. Automated checks do not replace pending physical-device, zoom and screen-reader review.

ADR 024 supports owner-approved Indonesian text with small muted date labels beneath memory/note titles. Paragraph spacing remains explicit, and each color reflection remains one content-height card. Missing dates are omitted. No palette or motion changes. The closing heading reads “A little note for you.” Personal photographs are not replaced with synthetic imagery; photo-free stories use the existing readable note layout.

ADR 025 supersedes the wholly photo-free note layout when no film collection is authored. Warm, plain slots clearly state that photographs have not been chosen. The stack reserves a main photograph per story; film reserves a different detail photograph tied to the same title, date and message. Titles and dates accompany the main card and full prose; film titles retain the inset 75% black caption. No invented imagery or palette changes. Mixed galleries retain the existing note fallback for entries without photos.

## Private letter chooser (ADR 027/031)

The public entrance remains a centered password composition. The authenticated chooser contains only its main heading and two physical paper envelopes, with no photograph or hanging keepsake (ADR 031 supersedes the chooser portions of ADR 027/028). Desktop places slightly opposing envelopes left and right; narrow screens stagger them left and right vertically. Layered paper, diagonal folds and a small rose seal form each whole control without an outer button panel. Hover, focus and press lift the envelope, open its flap and reveal lined paper; mouse movement adds bounded tilt. Labels remain readable and activation reveals the letter immediately. Reduced motion removes decorative transforms while preserving controls and focus. Birthday retains its optional encrypted portrait, attributed quotation and short prose. Return controls restore focus to the originating envelope.

## Authenticated media (ADR 028)

The earlier chooser portrait is removed by ADR 031; the portrait remains inside the birthday letter. Deck images use a uniform 4:5 crop; film exposures keep their fixed dimensions. Source dimensions never change those frames, including during loading and deck transitions. Music controls use the existing paper/ink/rose tokens and reserve bottom space for unobstructed reading. Video frames retain the whole clip with contain fitting.

## Remaining-photo canvas (ADR 029)

After the closing letter, remaining photographs sit on a dotted warm-paper field in a deterministic staggered arrangement, with restrained rotation and uniform Polaroid windows. The surface is bounded within the document. Small rose/ink controls offer sequential viewing, zoom, fit, reset and supported fullscreen. Dragged/focused cards rise above neighbouring cards without delayed motion. The native dialog shows an uncropped full photograph, counter, previous/next and close/lock controls. Alternative text stays on the image for assistive technology, without a visible caption (ADR 032). No background decorative photographs or copied reference assets are introduced. Mobile controls wrap and remain at least 44px; all new movement is direct manipulation rather than animation.

ADR 032 removes decorative small section labels and numbered chapter markers from the private letters, gallery and chooser. Keep the actual headings, functional chapter navigation, authored memory captions and controls. The chooser has no introductory sentence or bottom hint.
