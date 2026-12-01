import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vite is the development server + build tool.
// - react():       lets Vite understand React/JSX files
// - tailwindcss(): turns the Tailwind classes we use into real CSS
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The 3D Live Race page bundles three.js (~1.1 MB, ~320 KB gzipped). It is a
  // separate file that only loads when that page is opened, so this is expected.
  build: { chunkSizeWarningLimit: 1300 },
})
