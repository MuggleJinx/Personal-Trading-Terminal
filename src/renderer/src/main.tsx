import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div style={{ color: '#FCFCFC', padding: 24 }}>my-trading shell OK</div>
  </StrictMode>
)
