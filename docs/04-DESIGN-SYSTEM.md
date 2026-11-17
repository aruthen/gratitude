# Design system

Design read: private memory archive for one recipient, literary editorial stationery; ENERGY 1 / RHYTHM 3 / MOTION 1. Whitespace separates thoughts; folds and frames connect the interface to preserved letters. No marketing grid or stock imagery.

## Tokens

| Token   | Initial value / role                                   |
| ------- | ------------------------------------------------------ |
| paper   | #F7F3EB, page                                          |
| sand    | #DDD3C2, subtle borders/surfaces                       |
| sage    | #938A78, decoration only                               |
| rose    | #A7746B, decoration only                               |
| ink     | #35332F, body/headings                                 |
| accent  | #805149, readable accent/control                       |
| muted   | #686157, secondary readable text                       |
| spacing | 4, 8, 12, 16, 24, 32, 48, 64, 96px                     |
| measure | 65ch maximum prose                                     |
| radius  | 2px stationery, 4px controls; no pills                 |
| motion  | 150ms feedback, 300ms reveal, 650ms envelope; ease-out |

Implement CSS custom properties and Tailwind theme mappings centrally; contrast-test final pairings. Ink on paper leads. Focus uses a clearly separated solid outline; errors use text and icon/shape, never color alone. Small shadows only imply paper layering.

## Typography and layout

Locally hosted Cormorant Garamond editorial headings, Source Sans 3 body, valid OFL licenses retained. Use font-display swap and metric-conscious fallbacks. Body 18px/1.7; labels at least 14px; fluid headings around 40–80px. Italic is selective, never a whole letter. Avoid remote font requests.

Mobile starts with 20–24px gutters, safe-area padding, natural content height. Breakpoints at 640px and 960px reorganize layouts; maximum content width about 1120px. Desktop uses intentional asymmetry with aligned outer edges, never stretched mobile cards. No fixed screen-height prose.

## Components and states

Shell → entrance or archive → chapter → gallery/disclosure/text. Shared buttons, focus treatment, status messages, and media frames. Interactive controls have hover/pressed/disabled/focus states and at least 44px targets. Decorative envelope is hidden from assistive technology. Media reserves intrinsic aspect ratio. Test loading/error/empty states as composed layouts.

Light theme only, reflecting paper. Reduced motion removes transforms and smooth scrolling; content/functionality remain unchanged. No autoplay, loops, particles, scroll-jacking, or persistent decorative motion.

Implementation refinement: tiny editorial folios are decorative/supporting text; form labels and readable body controls remain legible. The local preview renders the long bracketed greeting in smaller sans-serif to distinguish an authoring placeholder from recipient prose. The archive masthead stays visible while scrolling, with heading offsets preserving focus visibility. A brief decorative envelope unfolds after authenticated unlock without delaying or covering reading.
