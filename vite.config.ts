import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [preact(), tailwindcss()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    cssMinify: true,
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/')
          if (normalized.includes('@firebase/auth') || normalized.includes('firebase/auth')) {
            return 'firebase-auth'
          }
          if (normalized.includes('@firebase/firestore') || normalized.includes('firebase/firestore')) {
            return 'firebase-firestore'
          }
          if (normalized.includes('@firebase/app') || normalized.includes('firebase/app')) {
            return 'firebase-app'
          }
          if (normalized.includes('@firebase/') || normalized.includes('node_modules/firebase')) {
            return 'firebase-vendor'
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
            !d.includes('PatientForm') &&
            !d.includes('patient-page') &&
            !d.includes('lightbox') &&
            !d.includes('patient-form'),
        )
      },
    },
  },
})
