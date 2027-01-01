import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './styles/global.css'
import App from './App'

// Real /video/<slug>/ pages are static HTML generated at build time (see
// scripts/build-video-pages.mjs). If the app itself loads on a /video/... path,
// that path is unknown (GitHub Pages 404.html fallback), so land on the homepage.
if (location.pathname === '/video' || location.pathname.startsWith('/video/')) {
  history.replaceState(null, '', '/' + location.hash)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
