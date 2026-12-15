# Deployment and maintenance

## Hosting

Target GitHub Free public repository and GitHub Pages with HTTPS. Repository and assets are publicly downloadable; only offline encryption protects content. Never deploy plaintext inputs. This checkout is an independent repository. The owner explicitly authorized the aruthen/gratitude repository and its origin remote (ADR 033).

Owner must explicitly authorize repository creation, pushes, remote settings, and deployment. GitHub Actions is configured as the Pages source for this authorized repository. No real encryption passphrase is stored in GitHub secrets or variables.

Current verified release: [https://aruthen.github.io/gratitude/](https://aruthen.github.io/gratitude/), commit `5ada2efe6b60ac6ca235cb101729fda9557adf2d`, [successful workflow](https://github.com/aruthen/gratitude/actions/runs/49592389213). HTTPS, the locked entrance, all 162 ciphertext file hashes and nine hosted synthetic browser flows were verified. The owner-operated personal unlock and physical-device/VoiceOver/listening reviews remain pending; see the handoff.

## Base path

Use `/REPOSITORY/` for project Pages and `/` for a user site/custom domain. Derive repository name in workflow and pass a non-secret `BASE_PATH`; allow an explicit root override. Browser fetches and asset URLs use Vite's base URL. Hash chapter links require no server rewrites. Verify both `/` and `/gratitude/` locally.

## Workflows

CI on push/PR: checkout, supported Node, npm ci, FFmpeg installation, lint, format, types, unit tests, browser install/E2E, build, privacy audit, dependency audit. Read-only permissions. No pull_request_target. Synthetic preview output cannot become a Pages artifact.

Separate workflow_dispatch deployment: install FFmpeg, run checks, require personal publication through release gate, build with correct base, audit dist, configure Pages, upload only dist, deploy through github-pages environment. `pages: write` and `id-token: write` belong only to deploy job. Pin trusted Actions to full commit hashes with version comments. Concurrency prevents overlapping deployments.

## Verification and rollback

After an authorized deployment: verify HTTPS, locked entrance, JS/fonts under project path, successful local decryption, media, reload lock, and absence of private plaintext/third-party requests. Record URL and commit only after observing actual deployment.

Rollback rebuilds a previously verified code/content revision through the same checks. Never roll back to a leaked key or plaintext artifact. Missing assets require restoring an entire matching publication. Preserve encrypted backups independently of GitHub. Static files can migrate to another HTTPS host by adjusting base path; encryption format remains portable.

Review Node/dependencies/action pins regularly and rerun all checks after updates. Avoid undocumented automatic upgrades. Public noindex metadata is a courtesy, not access control.

References: [Vite static deployment](https://vite.dev/guide/static-deploy.html), [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
