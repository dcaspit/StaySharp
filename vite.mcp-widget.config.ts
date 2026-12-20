import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: resolve(import.meta.dirname, 'mcp/widget'),
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: resolve(import.meta.dirname, 'dist-mcp/widget'),
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'mcp/widget/index.html'),
    },
  },
})
