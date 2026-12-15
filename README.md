# A Little Place for You

An interactive memory archive, made with gratitude. A static Vue application with password-derived, authenticated encryption for personal text and photographs. The application shell is public; private content is encrypted locally before publication.

## Local use

Use Git, Node 26 LTS, npm, and FFmpeg (including ffprobe) on PATH. FFmpeg is needed for local audio/video publishing and synthetic audiovisual checks. Run `npm ci`, then `npm run dev`. Development offers an explicitly synthetic sample archive through “Open sample archive”. Synthetic sample content is generated for development and tests; original personal material is never committed. The sample credential is generated in server memory and never printed or saved. An existing personal publication takes priority and disables the sample endpoint.

Commands:

`npm run test:production` verifies built root/project paths in three browser engines. `npm run test:performance` measures the locked page and synthetic unlocked interactions; it writes local-only reports. Neither command publishes anything.

| Command                                                               | Purpose                                          |
| --------------------------------------------------------------------- | ------------------------------------------------ |
| `npm run dev`                                                         | Local development with synthetic preview         |
| `npm run lint` / `npm run format:check`                               | Code and formatting checks                       |
| `npm run typecheck`                                                   | Strict TypeScript/Vue checks                     |
| `npm test`                                                            | Unit/integration tests                           |
| `npm run test:e2e`                                                    | Browser acceptance checks                        |
| `npm run build` / `npm run preview`                                   | Production shell build and local serving         |
| `npm run audit:privacy`                                               | Repository and production artifact audit         |
| `npm run content:validate -- --source /absolute/private/archive.json` | Validate author input                            |
| `npm run content:encrypt -- --source /absolute/private/archive.json`  | Prompt locally, encrypt and verify publication   |
| `npm run content:verify`                                              | Prompt locally and verify encrypted publication  |
| `npm run release:check`                                               | Refuse absent/demo publication before deployment |

Install Playwright browsers using `npx playwright install`. See [authoring](docs/08-CONTENT-ENCRYPTION.md), [deployment](docs/10-DEPLOYMENT.md), and [handoff](docs/14-HANDOFF.md).

## Private authoring and recovery

Keep original content and photographs outside this repository. Start with the public-safe schema example; replace placeholders locally. Never paste a real passphrase into source, arguments, environment files, GitHub Actions, or chat. Use a long randomly generated passphrase, shared separately with the intended recipient.

Back up original content on encrypted storage and retain the passphrase in a password manager. There is no reset service: losing the passphrase requires re-encrypting the original content. Rotation creates an entirely new encrypted publication; it cannot revoke copies of older ciphertext. Do not restore a compromised-key publication during rollback.

Live site: [A Little Place for You](https://aruthen.github.io/gratitude/). Future GitHub Pages releases use the gated manual workflow. A build without personal content reports that the archive is unavailable when unlocking is attempted; release checks block its publication. No real secrets are required in CI.

## Security limits and maintenance

Client encryption is not server authentication or absolute secrecy. Attackers can download ciphertext and guess passwords offline. A compromised browser or deployed JavaScript can access unlocked content. JavaScript cannot promise complete memory erasure. Artifact scanners are safeguards, not proof that arbitrary plaintext is absent.

Review dependency updates and Actions pins regularly, rerun checks after upgrades, keep encrypted backups, and follow the incident procedure in [security](docs/07-SECURITY-PRIVACY.md). Do not commit private screenshots or test with personal data in CI.

To review private authoring material locally before choosing a publication password, run `npm run preview:local -- --source <private JSON>`. The command prepares a separate temporary encrypted bundle and serves a password-free owner preview at `http://127.0.0.1:4175`. Open the printed link; stop with Ctrl+C when finished. This does not replace `public/content` or enable a public preview. The normal publishing workflow still requires a passphrase.
