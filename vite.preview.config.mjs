// Só para pré-visualizar a interface no navegador (com dados de mentira), sem abrir o Electron.
// Uso: npx vite --config vite.preview.config.mjs
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
export default defineConfig({
  root: resolve(import.meta.dirname, 'src/renderer'),
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src/renderer/src') } },
  plugins: [react()],
  server: { port: 5173 }
})
