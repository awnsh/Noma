import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { captureAttribution } from './lib/attribution'
import { markGraphicsCapability } from './lib/gpu'

// Before the first render, so the no-gpu fallbacks apply from the start.
markGraphicsCapability()
// Before the router can drop the tags on the link that brought them here.
captureAttribution(window.location)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
