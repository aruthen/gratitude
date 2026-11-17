# Design system

Current direction follows the owner's 2026-11-17 request to adapt [naufaldsalim.com, designer view](https://naufaldsalim.com/?view=designer). The live reference was inspected, including its clipped identity card, photo deck, film and small interaction studies. ADR 013 supersedes the palette and heading treatment in ADR 007.

Design read: a private collection of letters and keepsakes; ENERGY 2 / RHYTHM 3 / MOTION 2. Soft white space and blue controls establish hierarchy. Warm paper remains on physical keepsakes. The reference's portfolio content, identity, photographs, robot and unrelated tools are not part of this archive.

## Tokens

| Token        | Value / role                                                             |
| ------------ | ------------------------------------------------------------------------ |
| paper        | #FCFCFD, page                                                            |
| surface      | #F3F4FA, object stages                                                   |
| card         | #FFFFFF, note surface                                                    |
| ink          | #252A33, headings/body                                                   |
| accent       | #3450CE, links/focus/primary controls                                    |
| muted        | #626875, secondary text                                                  |
| line         | #E0E3EB, decorative separators                                           |
| control-line | #858B99, input boundary                                                  |
| warm paper   | #FFFDF6, photographic prints and letters                                 |
| measure      | 65ch maximum prose                                                       |
| radius       | 3–5px paper, 8px controls, 15–16px stages/cards; circular gallery arrows |
| motion       | 160ms feedback, 260ms reveal, 650ms authenticated envelope               |

Central CSS variables and Tailwind theme mappings define the palette. The three pastel note surfaces distinguish paragraphs in the colors chapter; they are decorative paper treatments, not claimed personal associations. Film perforations and layered photo shadows support the photo-strip/deck metaphor. Shadow is limited to physical paper objects.

## Typography and layout

Local Source Sans 3 provides readable body copy and compact semibold headings; Cormorant Garamond adds selective italic emphasis and letter/card typography. Existing OFL font licenses remain bundled. No remote fonts or new dependencies.

Body 18px/1.75, fluid primary headings about 45–75px. The long development greeting remains smaller sans-serif. Maximum page width 1220px including desktop gutters; inner measure 1092px. Breakpoints at 640px and 960px. Mobile uses 24px gutters, natural document height and stacked objects. Desktop pairs prose with a note, photographs with captions, and growth text with its heading. Wishes form a collection of independently opening letters, becoming a single column on mobile.

## Objects and interactions

- Keepsake note: native button, front/reverse generic text, `aria-pressed`, descriptive changing label. Tap/Enter/Space toggles the note. Blue paperclip visually anchors the card; hover tips it slightly. Text is fully opaque throughout.
- Photo deck: one decrypted image mounted at a time, with decorative paper backs. Mouse drag, horizontal touch swipe, focused Left/Right keys, previous/next and thumbnail controls all select the same bounded index. Vertical touch movement does not navigate. Pointer cancellation resets drag. Backing sheets never duplicate private images in the DOM.
- Film strip: horizontally scrolling thumbnail buttons with selected borders, descriptive labels and film numbering. Dark strip and perforations imply a physical roll without a new gesture requirement.
- Colored notes: every paragraph is readable immediately. No scroll-triggered hidden copy.
- Wishes: native details/summary letter cards retain independent open/closed state, keyboard behavior and recoverable layout for long text.

Persistent close control and generic hash navigation remain. Empty/media-error/loading states remain available. Reduced motion removes animated transitions, card tilt/drag transforms and smooth scrolling; the same controls and content still work. No autoplay, loops, particles, scroll-jacking, tracking or persistence.

## Verification

The revised interface passes the automated axe checks in Chromium, Firefox and iPhone-emulated WebKit and the six-width overflow matrix (320–1440px). Computed contrast: muted on stage 5.09:1, white on primary blue 6.59:1, input boundary on white 3.41:1 (non-text). Transient opacity on the note was removed after the first accessibility check detected low contrast during the reveal. These results do not replace the pending physical-device, zoom and screen-reader review.
