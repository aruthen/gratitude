import passwordPrompt from '@inquirer/password'
import { resolve } from 'node:path'
import { publishArchive, validateSource, verifyPublication } from './publication'

async function main() {
  const [command, ...arguments_] = process.argv.slice(2)
  const output = resolve('public/content')
  if (command === 'verify') {
    if (arguments_.length !== 0) throw new Error('Usage: content:verify (no password arguments)')
    const password = await passwordPrompt({ message: 'Publication passphrase:' })
    const result = await verifyPublication(output, password)
    console.log(`Verified ${result.photos} photos and ${result.assets} encrypted assets.`)
    return
  }
  if (
    (command !== 'validate' && command !== 'encrypt') ||
    arguments_.length !== 2 ||
    arguments_[0] !== '--source' ||
    !arguments_[1]
  )
    throw new Error('Usage: content:validate or content:encrypt -- --source <private JSON>')
  const source = await validateSource(arguments_[1])
  if (command === 'validate') {
    console.log(
      `Validated ${source.photos.length} photos, ${source.videos?.length ?? 0} videos and ${source.soundtracks?.length ?? 0} soundtracks.`,
    )
    return
  }
  const password = await passwordPrompt({
    message: 'New high-entropy passphrase (at least 16 characters):',
  })
  if (password.length < 16) throw new Error('Passphrase must contain at least 16 characters')
  const confirmation = await passwordPrompt({ message: 'Confirm passphrase:' })
  if (password !== confirmation) throw new Error('Passphrase confirmation did not match')
  const result = await publishArchive(arguments_[1], password, output)
  console.log(
    `Published and verified ${result.photos} photos and ${result.assets} encrypted assets.`,
  )
}

main().catch((error: unknown) => {
  const safeMessages = [
    'Source validation failed',
    'Publication could not be created',
    'Publication verification failed',
    'Passphrase must contain at least 16 characters',
    'Passphrase confirmation did not match',
  ]
  const message = error instanceof Error ? error.message : ''
  console.error(
    safeMessages.includes(message) || message.startsWith('Usage:')
      ? message
      : 'Content operation cancelled or failed',
  )
  process.exitCode = 1
})
