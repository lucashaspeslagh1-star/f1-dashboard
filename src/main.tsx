/**
 * Entry point: this is the first file that runs in the browser.
 * It loads the font + styles and renders <App /> into <div id="root"> (index.html).
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/titillium-web/400.css'
import '@fontsource/titillium-web/600.css'
import '@fontsource/titillium-web/700.css'
import '@fontsource/titillium-web/900.css'
import './index.css'
import App from './App'
import { SeasonProvider } from './context/SeasonContext'

// The folder the site lives in: "/" locally, "/f1-dashboard/" on GitHub Pages (see vite.config.ts)
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

// Register the service worker (makes the site installable as an app). Only in the
// built website, not during development – it would otherwise cache your changes.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <SeasonProvider>
        <App />
      </SeasonProvider>
    </BrowserRouter>
  </StrictMode>,
)
