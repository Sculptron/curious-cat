import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/plus-jakarta-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app.css'
import './cabinet.css'
import App from './App'
import { onWeb } from './lib/web'

if (onWeb) document.documentElement.classList.add('web')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
