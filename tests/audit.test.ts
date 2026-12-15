import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { auditDirectory, auditPaths } from '../scripts/audit'
import { checkRelease } from '../scripts/release'
import { createDemo } from '../scripts/demo'
const directories: string[] = []
async function directory() {
  const path = await mkdtemp(join(tmpdir(), 'gratitude-audit-'))
  directories.push(path)
  return path
}
afterEach(async () => {
  await Promise.all(directories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})
describe('publication safety gates', () => {
  it('rejects accidentally tracked private sources and environment files', () => {
    expect(auditPaths(['src/main.ts', '.private/archive.json', '.env.local'])).toHaveLength(2)
  })
  it('detects synthetic plaintext planted in a production bundle', async () => {
    const root = await directory()
    await mkdir(join(root, 'assets'))
    await writeFile(join(root, 'assets', 'app.js'), 'const x="[PERSONAL_GREETING_REQUIRED]"')
    expect(await auditDirectory(root)).not.toEqual([])
  })
  it('rejects the local owner preview entry in a recipient build', async () => {
    const root = await directory()
    await mkdir(join(root, 'assets'))
    await writeFile(join(root, 'assets', 'app.js'), "fetch('/__preview/session')")
    expect(await auditDirectory(root)).not.toEqual([])
  })
  it('rejects unencrypted media or unexpected files in publication artifacts', async () => {
    const root = await directory()
    await mkdir(join(root, 'content'))
    await writeFile(join(root, 'content', 'photo.jpg'), Buffer.from([255, 216, 255]))
    expect(await auditDirectory(root)).not.toEqual([])
  })
  it('refuses absent and synthetic publications at release time', async () => {
    const root = await directory()
    await expect(checkRelease(root)).rejects.toThrow()
    const demo = await createDemo()
    await writeFile(join(root, 'archive.json'), JSON.stringify(demo.envelope))
    await expect(checkRelease(root)).rejects.toThrow('personal')
  })
})
