import '@fontsource-variable/hanken-grotesk'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startSync } from './store'

startSync()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js')
  // Alla prima visita i file sono già stati scaricati: li metto da parte subito per l'uso senza rete.
  void navigator.serviceWorker.ready.then(async () => {
    const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && !u.endsWith('sw.js'))
    await (await caches.open('filamenti-v1')).addAll(['./', ...new Set(files)])
  }).catch(() => {})
}
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
