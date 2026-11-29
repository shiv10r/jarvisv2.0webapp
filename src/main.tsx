import { createRoot } from 'react-dom/client'
import './design/tokens.css'
import { App } from './app/App'
import { registerServiceWorker } from './lib/pwa/register'

createRoot(document.getElementById('root')!).render(<App />)
registerServiceWorker()
