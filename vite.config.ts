import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vite is the development server + build tool.
// - react():       lets Vite understand React/JSX files
// - tailwindcss(): turns the Tailwind classes we use into real CSS
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
