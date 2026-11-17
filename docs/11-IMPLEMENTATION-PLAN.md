# Implementation plan

Goal: deliver the functioning, verified encrypted platform without inventing personal content or publishing remotely. Architecture: offline source → encrypted manifest/media → public static shell → authenticated browser memory. Stack: Vue 3, Vite, TS, Tailwind, Web Crypto, npm, Vitest, Playwright.

| Phase                  | Deliverables                                                                         | Depends on     | Verification/completion                                      | Risk                                 |
| ---------------------- | ------------------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------ | ------------------------------------ |
| 0 Discovery            | Empty directory, parent Git boundary, skills/tools assessed; own repository selected | none           | Inspection recorded                                          | Parent changes must remain untouched |
| 1 Documentation        | All 19 requested Markdown files, ADRs, requirement IDs, backlog                      | 0              | Files exist, useful content, cross-contract review           | Documentation drift                  |
| 2 Foundation           | npm config, Vue/Vite/TS/Tailwind, tests/lint/format                                  | 1              | Install/type/build/test harness                              | Compatibility                        |
| 3 Privacy              | Shared schema/crypto, offline CLI, session lifecycle, tests                          | 2              | Negative crypto and atomic publishing tests, browser decrypt | Plaintext leaks/races                |
| 4 Design               | Tokens, local fonts, responsive primitives                                           | 2              | Contrast and viewport review                                 | Generic design/inaccessible colors   |
| 5 Story                | All seven experiences, explicit synthetic fixtures                                   | 3,4            | User-flow E2E                                                | Fabricated memories                  |
| 6 Polish               | Envelope, gallery, film strip, disclosures, reduced motion                           | 5              | Touch/keyboard and interruption tests                        | Animation blocking content           |
| 7 Personal integration | Owner content review, photos, encrypted publication                                  | 3, owner input | Personal release validation + owner review                   | BLOCKED until supplied               |
| 8 QA                   | Unit/E2E/privacy/accessibility/visual/performance evidence                           | 6              | Actual commands/screenshots and improvement pass             | Physical checks unavailable          |
| 9 Delivery preparation | CI, manual Pages workflow, root/project paths, recovery docs                         | 8              | Workflow/build gates and local path tests                    | Remote publication not authorized    |

Work task-by-task with tests preceding security/state implementation. Review completed code for spec compliance then quality. No additional worktree needed: user chose a new independent repository with no existing project history. Branch is codex/initial-implementation. Do not mark phase 7 or remote deployment complete without actual content/authorization.

## Reference adaptation — 2026-11-17

1. Inspect the live designer reference and clarify implementation target (owner confirmed this repository).
2. Adapt tokens, headings and layout; add a generic reversible keepsake note, bounded pointer/keyboard photo-deck navigation, physical film strip and letter cards. Keep the content/encryption/session contracts.
3. Verify new state changes alongside existing security flows, six responsive widths, reduced motion, axe and production root/project paths. Review actual synthetic screenshots and address findings.
4. Reconcile ADR 013, design/interaction documentation, task status, changelog and handoff. No publication or personal-content generation.
