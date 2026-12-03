import { defineConfig } from 'vite'

// base './' keeps every asset path relative, so the build works from a
// GitHub Pages subfolder as well as from a domain root.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
  },
})
