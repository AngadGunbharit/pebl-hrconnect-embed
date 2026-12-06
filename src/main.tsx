import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { applyColorScheme, savedColorScheme } from './app/colorScheme'
import { applyPartnerTheme } from './app/theme'
import './index.css'

applyPartnerTheme()
// Before the first render, so a dark-mode reload never flashes light.
applyColorScheme(savedColorScheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
