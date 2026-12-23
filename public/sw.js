// Fa aprire l'app anche senza rete. Le chiamate a GitHub non passano mai da qui.
const CACHE = 'filamenti-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const hashed = url.pathname.includes('/assets/')
    const hit = await cache.match(e.request, { ignoreVary: true })
    if (hashed && hit) return hit
    try {
      const res = await fetch(e.request)
      if (res.ok) cache.put(e.request, res.clone())
      return res
    } catch (err) {
      const fallback = hit || (e.request.mode === 'navigate' && await cache.match('./', { ignoreVary: true }))
      if (fallback) return fallback
      throw err
    }
  })())
})
