import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('example-root')!).render(
  <StrictMode>
    <h1>Hello, world!</h1>
  </StrictMode>,
)
