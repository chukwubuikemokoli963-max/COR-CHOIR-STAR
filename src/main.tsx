import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app/App'
import { ErrorBoundary } from './ui/ErrorBoundary'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import './ui/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {/* Commit route and filter changes with the triggering input, before the next interaction. */}
      <BrowserRouter useTransitions={false}><App /></BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
