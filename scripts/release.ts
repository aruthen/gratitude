import { lstat, readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseEnvelope, MAX_ENVELOPE_BYTES, MAX_ASSET_BYTES } from '../shared/crypto'

export async function checkRelease(directory: string) {
  const manifest = join(directory, 'archive.json')
  const info = await lstat(manifest)
  if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_ENVELOPE_BYTES)
    throw new Error('Invalid publication')
  const envelope = parseEnvelope(JSON.parse(await readFile(manifest, 'utf8')))
  if (envelope.mode !== 'personal') throw new Error('Release requires a personal publication')
  for (const name of await readdir(directory)) {
    if (name === 'archive.json') continue
    if (!/^[a-f0-9]{32}\.bin$/.test(name)) throw new Error('Unexpected publication file')
    const info = await lstat(join(directory, name))
    if (!info.isFile() || info.isSymbolicLink() || info.size < 28 || info.size > MAX_ASSET_BYTES)
      throw new Error('Invalid publication media')
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkRelease('public/content')
    .then(() =>
      console.log(
        'Release structure checked. Owner must have verified decryption and content locally.',
      ),
    )
    .catch(() => {
      console.error('Release blocked: provide a locally verified personal encrypted publication.')
      process.exitCode = 1
    })
}
