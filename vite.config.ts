import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { demoPlugin } from './scripts/demo-plugin.ts'

export default defineConfig(({ command }) => ({
  base: process.env.BASE_PATH || '/',
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        '**/.private/**',
      ],
    },
  },
  plugins: [
    vue(),
    tailwindcss(),
    ...(command === 'serve' ? [demoPlugin()] : []),
    {
      name: 'production-security-policy',
      transformIndexHtml:
        command === 'build'
          ? () => [
              {
                tag: 'meta',
                attrs: {
                  'http-equiv': 'Content-Security-Policy',
                  content:
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'",
                },
                injectTo: 'head-prepend',
              },
            ]
          : undefined,
    },
  ],
  build: { sourcemap: false },
}))
