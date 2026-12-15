import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publishArchive } from './publication'
import { buildLocalPreview } from './local-preview-build'
import { startLocalPreview } from './local-preview-server'

async function main() {
  const [, , flag, source, ...extra] = process.argv
  if (flag !== '--source' || !source || extra.length)
    throw new Error('Usage: preview:local -- --source <private JSON>')
  const directory = await mkdtemp(join(tmpdir(), 'gratitude-owner-preview-'))
  const password = randomBytes(32).toString('base64url')
  let server: Awaited<ReturnType<typeof startLocalPreview>> | undefined
  let closing = false
  async function close() {
    if (closing) return
    closing = true
    await server?.close()
    await rm(directory, { recursive: true, force: true })
  }
  try {
    console.log('Preparing local preview media…')
    await publishArchive(source, password, join(directory, 'content'))
    await buildLocalPreview(join(directory, 'app'))
    server = await startLocalPreview({
      appDirectory: join(directory, 'app'),
      publicationDirectory: join(directory, 'content'),
      password,
      port: 4175,
    })
    console.log(`Local preview ready: ${server.url}`)
    console.log('No password entry is needed. Stop with Ctrl+C when finished.')
    process.once('SIGINT', () => {
      void close()
    })
    process.once('SIGTERM', () => {
      void close()
    })
  } catch (error) {
    await close()
    throw error
  }
}
main().catch((error: unknown) => {
  console.error(
    error instanceof Error && error.message.startsWith('Usage:')
      ? error.message
      : 'Local preview could not start.',
  )
  process.exitCode = 1
})
