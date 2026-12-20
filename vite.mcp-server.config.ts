import { builtinModules } from 'node:module'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const nodeExternals = new Set([
  ...builtinModules,
  ...builtinModules.map((mod) => `node:${mod}`),
])

export default defineConfig({
  build: {
    outDir: resolve(import.meta.dirname, 'dist-mcp'),
    emptyOutDir: false,
    target: 'node22',
    ssr: resolve(import.meta.dirname, 'mcp/server.ts'),
    rollupOptions: {
      output: {
        entryFileNames: 'server.mjs',
        format: 'es',
      },
      external: (id) => {
        if (nodeExternals.has(id)) return true
        if (
          id.startsWith('@modelcontextprotocol/') ||
          id.startsWith('@babel/') ||
          id === 'zod' ||
          id.startsWith('zod/')
        ) {
          return true
        }
        return false
      },
    },
  },
})
