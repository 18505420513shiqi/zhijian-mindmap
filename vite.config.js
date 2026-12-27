import { build } from 'esbuild'
import { defineConfig } from 'vite'

// Inline a standalone viewer in downloads without fetching scripts at export time.
export default defineConfig({
  plugins: [{
    name: 'offline-viewer',
    resolveId(id) {
      if (id === 'virtual:viewer') return '\0' + id
    },
    async load(id) {
      if (id !== '\0virtual:viewer') return
      this.addWatchFile('src/view.js')
      this.addWatchFile('src/offline.js')
      const bundle = await build({
        entryPoints: ['src/offline.js'], bundle: true, write: false,
        format: 'iife', minify: true, target: 'es2020',
      })
      return 'export default ' + JSON.stringify(bundle.outputFiles[0].text)
    },
  }],
})
