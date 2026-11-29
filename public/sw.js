// Jarvis service worker: makes the app installable and lets the shell open offline.
// It caches ONLY the app's own static files. It never touches the API, the live connection, other origins or anything but GET.
const VERSION = 'jarvis-shell-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon.svg'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET') return // writes always go to the network
  if (url.origin !== self.location.origin) return // the API lives on another origin: never cached
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/hubs/')) return // live data is never cached

  if (req.mode === 'navigate') {
    // Pages: the network first, the cached shell when offline.
    event.respondWith(fetch(req).catch(() => caches.match('/')))
    return
  }
  // Static files (hashed assets, icons): cache first, filled on first use.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)) }
      return res
    })),
  )
})
