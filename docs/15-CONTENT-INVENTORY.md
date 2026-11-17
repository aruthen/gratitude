# Content inventory

No personal content is supplied. This inventory intentionally excludes actual prose, identifying filenames, dates, locations, and source paths. “External private source” is a location category, not a real path. Update readiness only after owner review and encrypted verification.

| Chapter | ID                | Asset type                        | Content status   | Confidentiality | Encryption              | Source location           | Alt requirement                 | Publication readiness   |
| ------- | ----------------- | --------------------------------- | ---------------- | --------------- | ----------------------- | ------------------------- | ------------------------------- | ----------------------- |
| 00      | entrance          | Generic shell copy/CSS envelope   | Defined          | Public          | Not required            | Application               | Decorative hidden               | Platform review pending |
| 01      | greeting          | Greeting                          | Required         | Private         | Pending                 | External private source   | N/A                             | Blocked                 |
| 01      | thanks            | Paragraphs                        | Required         | Private         | Pending                 | External private source   | N/A                             | Blocked                 |
| 02      | memories          | Memory records/captions           | Optional, absent | Private         | Pending                 | External private source   | Per photo                       | Not reviewed            |
| 02      | photos            | Raster photographs                | Optional, absent | Private         | Pending                 | External private source   | Required descriptive text       | Not reviewed            |
| 03      | colors            | Paragraphs                        | Required         | Private         | Pending                 | External private source   | N/A                             | Blocked                 |
| 04      | growth            | Paragraphs                        | Required         | Private         | Pending                 | External private source   | N/A                             | Blocked                 |
| 05      | wishes            | Letters                           | Optional, absent | Private         | Pending                 | External private source   | N/A                             | Not reviewed            |
| 06      | closing           | Paragraphs                        | Required         | Private         | Pending                 | External private source   | N/A                             | Blocked                 |
| All     | synthetic-example | Explicit placeholders/test shapes | Development only | Public-safe     | Runtime demo encryption | examples and test helpers | Explicit test-image description | Never recipient release |

Personal readiness requires truthful owner-supplied text, respectful tone, meaningful alt text, no required placeholders, metadata-stripped image derivatives, verified encrypted bundle, and no plaintext in Git/dist.
