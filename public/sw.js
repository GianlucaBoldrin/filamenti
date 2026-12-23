// Fa aprire l'app anche senza rete. Le chiamate a GitHub non passano mai da qui.
const CACHE = 'filamenti-v2'
const find = async (cache, req) => cache.match(req, { ignoreVary: true, ignoreSearch: true })
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Solo le proprie versioni vecchie: lo stesso indirizzo ospita anche altre app.
  for (const k of await caches.keys()) if (k.startsWith('filamenti-') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const page = e.request.mode === 'navigate'
    const hit = await find(cache, page ? './' : e.request)
    if (hit && url.pathname.includes('/assets/')) return hit
    // 'no-cache' chiede sempre se c'è una versione nuova, così gli aggiornamenti arrivano subito.
    const net = fetch(page ? url.href : e.request, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(page ? './' : e.request, res.clone())
      return res
    })
    if (!hit) return net
    // Con una rete lentissima non lascio la pagina bianca: dopo 3 secondi uso la copia salvata.
    const slow = new Promise((r) => setTimeout(() => r(hit), 3000))
    return Promise.race([net.catch(() => hit), slow])
  })())
})
