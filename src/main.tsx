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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SeasonProvider>
        <App />
      </SeasonProvider>
    </BrowserRouter>
  </StrictMode>,
)
