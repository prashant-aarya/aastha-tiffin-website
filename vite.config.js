import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev only: lets the running page save rendered frames into this project
// (see tools/film.js). Never part of the production build.
const saveFrames = () => ({
  name: 'save-frames',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__save', (req, res) => {
      const name = new URL(req.url, 'http://x').searchParams.get('name') || ''
      if (req.method !== 'POST' || !/^(stills|film|check)\/[\w-]+\.(webp|jpg|json|bin)$/.test(name)) {
        res.statusCode = 400
        return res.end()
      }
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', async () => {
        const file = resolve(import.meta.dirname, name.startsWith('check') ? 'render' : 'public', name)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, Buffer.concat(chunks))
        res.end('ok')
      })
    })
  },
})

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), saveFrames()],
  server: { watch: { ignored: ['**/render/**', '**/public/stills/**', '**/public/film/**'] } },
  build: { chunkSizeWarningLimit: 900 },
})
