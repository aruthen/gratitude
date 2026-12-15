import { execFileSync } from 'node:child_process'
import { lstat, readdir, readFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseEnvelope } from '../shared/crypto'

export function auditPaths(paths: string[]): string[] {
  return paths
    .filter((path) =>
      /(^|\/)(?:\.private|\.preview|reports|test-results|playwright-report|\.content-staging-[^/]+|content\.backup-[^/]+)(\/|$)|(^|\/)\.env(?:\.|$)|\.(?:pem|key|p12)$/.test(
        path,
      ),
    )
    .map(() => 'Private or generated source path is included in version control.')
}

export async function auditDirectory(directory: string): Promise<string[]> {
  const errors: string[] = []
  async function walk(path: string) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name),
        name = relative(directory, file).replaceAll('\\', '/')
      if (entry.isSymbolicLink()) {
        errors.push('Symbolic link in public output.')
        continue
      }
      if (entry.isDirectory()) {
        await walk(file)
        continue
      }
      const allowed =
        /^(?:index\.html|favicon\.svg|licenses\/(?:Cormorant-Garamond|Source-Sans-3)-OFL\.txt|assets\/[^/]+\.(?:js|css|woff2?)|content\/(?:archive\.json|[a-f0-9]{32}\.bin))$/.test(
          name,
        )
      if (!allowed) {
        errors.push('Unexpected file in public output.')
        continue
      }
      if (name === 'content/archive.json') {
        try {
          parseEnvelope(JSON.parse(await readFile(file, 'utf8')))
        } catch {
          errors.push('Invalid encrypted publication manifest.')
        }
      } else if (name.endsWith('.bin')) {
        const bytes = await readFile(file)
        if (
          bytes.length < 28 ||
          bytes.length > 25_000_000 ||
          bytes.subarray(0, 4).equals(Buffer.from('RIFF')) ||
          bytes.subarray(4, 8).equals(Buffer.from('ftyp')) ||
          bytes.subarray(0, 3).equals(Buffer.from('ID3')) ||
          bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
          bytes.subarray(0, 4).equals(Buffer.from([137, 80, 78, 71]))
        )
          errors.push('Invalid encrypted media record.')
      } else if (/\.(?:js|html)$/.test(name)) {
        const text = await readFile(file, 'utf8')
        if (
          /__(?:demo|preview)\/session|SAMPLE ILLUSTRATION|PERSONAL_GREETING_REQUIRED|Synthetic geometric illustration|sourceArchiveSchema/.test(
            text,
          )
        )
          errors.push('Development source or synthetic content leaked into public output.')
      }
    }
  }
  if (!(await lstat(directory)).isDirectory()) throw new Error('Build directory unavailable')
  await walk(directory)
  return errors
}

async function main() {
  const paths = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { encoding: 'utf8' },
  )
    .split('\0')
    .filter(Boolean)
  const errors = [...auditPaths(paths), ...(await auditDirectory('dist'))]
  if (errors.length) {
    console.error(
      `Privacy audit failed: ${errors.length} issue(s). ${[...new Set(errors)].join(' ')}`,
    )
    process.exitCode = 1
  } else
    console.log(
      'Privacy audit passed: source path safeguards and production artifact checks. Review remains required for arbitrary personal text.',
    )
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  main().catch(() => {
    console.error('Privacy audit could not run. Build first.')
    process.exitCode = 1
  })
