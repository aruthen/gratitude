# Task backlog

Status vocabulary: TODO, IN_PROGRESS, BLOCKED, DONE. DONE requires evidence in handoff or test report.

| ID  | Title / description                               | Priority | Dependencies               | Acceptance                                                                                                           | Status  |
| --- | ------------------------------------------------- | -------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------- |
| T00 | Inspect environment and isolate repository        | P0       | none                       | Empty project inspected; independent local repository, no parent edits                                               | DONE    |
| T01 | Create and cross-check all documentation          | P0       | T00                        | 19 requested files with requirements, interfaces, gates, ADRs                                                        | DONE    |
| T02 | Configure Vue toolchain and quality commands      | P0       | T01                        | Reproducible install; strict types and runnable tests/build                                                          | DONE    |
| T03 | Implement shared content validation and crypto    | P0       | T02                        | R08 negative/roundtrip tests, bounded input, unique nonces                                                           | DONE    |
| T04 | Build private authoring CLI                       | P0       | T03                        | Validated raster processing, hidden prompt, atomic verified publication, unsafe paths rejected                       | DONE    |
| T05 | Implement unlock and cleanup lifecycle            | P0       | T03                        | R01/R09; no storage, stale work discarded, URL revocation                                                            | DONE    |
| T06 | Build editorial design and six private chapters   | P1       | T02,T05                    | R02–R07, tokens/local fonts, explicit placeholders                                                                   | DONE    |
| T07 | Finish accessible gallery and letter interactions | P1       | T06                        | Buttons/swipe, captions, missing image retry, disclosures, reduced motion                                            | DONE    |
| T08 | Add privacy/release gates and CI workflows        | P0       | T04                        | R11, absent/demo release blocked, no CI secrets, pinned Actions                                                      | DONE    |
| T09 | Run comprehensive QA and visual improvement       | P0       | T07,T08                    | Recorded unit/E2E/build/a11y/responsive/performance results                                                          | DONE    |
| T10 | Integrate owner personal material                 | P0       | T04, owner material        | Tone review, alt text, no placeholders, encrypted personal bundle                                                    | BLOCKED |
| T11 | Physical mobile and screen-reader release review  | P1       | T09, device access         | Actual device results including KDF timing                                                                           | BLOCKED |
| T12 | Authorized remote deployment and smoke test       | P0       | T09,T10,T11, authorization | Observed live HTTPS project path and flows                                                                           | BLOCKED |
| T13 | Final documentation and handoff reconciliation    | P0       | T09                        | Commands/contracts match code; limitations and next step accurate                                                    | DONE    |
| T14 | Adapt owner-selected designer reference           | P1       | T09, owner direction       | Reversible note, tactile photo deck/film, letters, responsive/a11y review and regression checks; evidence in handoff | DONE    |
