import '@fontsource-variable/hanken-grotesk'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { startSync } from './store'

startSync()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}) // senza, l'app funziona lo stesso ma solo con la rete
  // Alla prima visita i file sono già stati scaricati: li metto da parte per l'uso senza rete e tolgo quelli superati.
  void navigator.serviceWorker.ready.then(async () => {
    await document.fonts.load('1rem "Hanken Grotesk Variable"') // il carattere arriva dopo la prima schermata
    const files = new Set(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(new URL('./assets/', location.href).href)))
    const cache = await caches.open('filamenti-v2')
    await cache.addAll(['./', ...files])
    for (const r of await cache.keys()) if (r.url.includes('/assets/') && !files.has(r.url)) await cache.delete(r)
  }).catch(() => {})
}
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
