import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [preact(), tailwindcss()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'firebase'
          }
        },
      },
    },
    modulePreload: {
      // Avoid preloading lazy route chunks on the home page
      resolveDependencies(filename, deps) {
        return deps.filter(
          (d) =>
            !d.includes('PatientPage') &&
            !d.includes('Lightbox') &&
            !d.includes('patient-page') &&
            !d.includes('lightbox'),
        )
      },
    },
  },
})
