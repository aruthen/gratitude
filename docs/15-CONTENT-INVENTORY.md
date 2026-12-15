# Content inventory

The previous dated Indonesian text-only publication (ADR 024) remains the installed ciphertext. Its replacement two-letter source has been prepared and validated privately (ADR 027), with five original photographs: one birthday portrait, two deck photographs and two separate film photographs. Hidden-prompt encryption and owner preview of the replacement remain pending. This inventory intentionally excludes actual prose, identifying filenames, dates, locations, and source paths. “Ignored private source” is a location category, not a real path. Update readiness only after owner review and encrypted verification.

| Chapter | ID                | Asset type                        | Content status   | Confidentiality | Encryption              | Source location           | Alt requirement                 | Publication readiness   |
| ------- | ----------------- | --------------------------------- | ---------------- | --------------- | ----------------------- | ------------------------- | ------------------------------- | ----------------------- |
| 00      | entrance          | Generic password shell copy       | Defined          | Public          | Not required            | Application               | Button label and pressed state  | Platform review pending |
| 01      | greeting          | Greeting                          | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| 01      | thanks            | Paragraphs                        | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| 02      | memories          | Memory records/captions           | Approved text    | Private         | Locally verified        | Ignored private source    | No photos yet                   | Text verified locally   |
| 02      | photos            | Raster photographs                | Optional, absent | Private         | Pending                 | Ignored private source    | Required descriptive text       | Not reviewed            |
| 03      | colors            | Paragraphs                        | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| 04      | growth            | Paragraphs                        | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| 05      | wishes            | Letters                           | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| 06      | closing           | Paragraphs                        | Approved         | Private         | Locally verified        | Ignored private source    | N/A                             | Verified locally        |
| All     | synthetic-example | Explicit placeholders/test shapes | Development only | Public-safe     | Runtime demo encryption | examples and test helpers | Explicit test-image description | Never recipient release |

Personal readiness requires truthful owner-supplied text, respectful tone, meaningful alt text, no required placeholders, metadata-stripped image derivatives, verified encrypted bundle, and no plaintext in Git/dist.

Chapter 02 has two independent collections (ADR 020). Memories without `collection`, or with `collection: "deck"`, appear in the stack. Memories with `collection: "film"` appear only in the film. Supply distinct photo IDs and truthful captions/alt text for each collection. Existing owner material is not automatically redistributed or republished. The development preview contains three deck illustrations and three different film illustrations, all explicitly synthetic.

Current prose was approved in conversation and encrypted through the owner-operated hidden passphrase prompt. Local browser unlock and dates were verified. Photo selection, actual-device/accessibility review and authorization for recipient release remain pending. No personal wording, identifying dates, names or source filenames are recorded here.

ADR 025: the owner approved temporary generic photo slots in chapter 02. A wholly photo-free archive without explicit film entries now shows one main-photo deck slot and one detail-photo film slot per existing story, linked by its authored title/date/message while controls remain independent. No photograph or event has been invented, and no private source/publication was changed. Actual photo selection and recipient-release review remain pending. Replace these slots through deliberate authoring of separate main/detail assets; do not assume a photograph was taken on the story date.

## Installed replacement (ADR 027)

The owner published and verified the five-photo replacement, then entered the password directly for local preview. Its ten encrypted assets remain installed while the expanded source is prepared. No personal wording, names, source filenames or image artifacts are recorded here.

## Expanded source readiness (ADR 028/029)

| Material                 | Current evidence                                                                                                           | Remaining gate                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 77 original photographs  | Downloaded, exact duplicates removed, factual alt text and representative crops visually reviewed                          | Owner review of newly published content                                                     |
| Main deck / film         | Six different photos per sequence, short thematic captions, no repeated photo IDs                                          | Owner caption/crop review                                                                   |
| Birthday portrait        | Existing solo portrait retained inside birthday; chooser has no photograph                                                 | Owner preview                                                                               |
| Bottom gallery           | 64 remaining photographs; no overlap with authored memories or birthday portrait                                           | Owner preview                                                                               |
| Five edited videos       | First meal clip excluded at owner request; original camera/Live Photo companions and duplicates excluded; preview verified | Owner listens to original edits and reviews captions                                        |
| Two supplied soundtracks | Local files complete; AAC normalization passes, assigned to the two letters                                                | Actual personal playback on owner's device                                                  |
| Expanded publication     | Current source validated; authenticated temporary preview prepared and verified                                            | Owner enters passphrase in local publisher; authenticated encryption/verification and build |

All expanded source material, contact sheets, curation notes and launch scripts remain in strictly ignored authoring storage. The owner-operated launcher performs atomic encryption with built-in verification, followed by build/privacy/release checks. No expanded ciphertext publication or deployment is claimed before that completes. The existing encrypted publication is preserved in the meantime.

ADR 030: the expanded collection is now available in the separate local owner preview without password entry. Real chooser, letters, one edited-video playback and the full-photo viewer were inspected. This temporary authenticated preview does not replace or release the recipient publication.

ADR 031/032: the chooser is photo-free, the first meal clip is excluded from the five-video selection, and full-photo viewing omits visible captions while retaining image alternative text. All original source media remains in ignored storage. The regenerated local preview was inspected; final recipient publication remains owner-deferred.

## Final password publication (ADR 033)

The owner entered the final passphrase directly in the hidden local prompt. Atomic publication and authenticated verification passed for 77 photographs, five videos and two soundtracks: 161 encrypted assets and one manifest. The build copies match every installed ciphertext file. The selected content had already been inspected in the isolated owner preview. GitHub deployment is authorized and being completed; physical-device, listening and owner-operated live unlock checks remain separate.
