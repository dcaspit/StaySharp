import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { MinigameApp } from './MinigameApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MinigameApp />
  </StrictMode>,
)
