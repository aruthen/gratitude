import { resolve } from 'node:path'
import { build } from 'vite'
export async function buildLocalPreview(directory: string) {
  await build({
    configFile: resolve('vite.config.ts'),
    root: resolve('src/local-preview'),
    base: '/',
    publicDir: false,
    logLevel: 'silent',
    build: { outDir: directory, emptyOutDir: true },
  })
}
