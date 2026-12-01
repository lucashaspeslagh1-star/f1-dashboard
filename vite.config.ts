import { copyFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * GitHub Pages only knows real files. Opening e.g. /f1-dashboard/standings directly
 * would give a 404. GitHub Pages shows 404.html in that case, so we make 404.html a
 * copy of index.html: the app then loads and React Router shows the right page.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    async closeBundle() {
      await copyFile('dist/index.html', 'dist/404.html')
    },
  }
}

// Vite is the development server + build tool.
// - react():       lets Vite understand React/JSX files
// - tailwindcss(): turns the Tailwind classes we use into real CSS
// - base:          the folder the site is served from. Locally "/", on GitHub Pages
//                  "/<repository-name>/" (set by the deploy workflow via BASE_PATH)
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), spaFallback()],
})
