/* Tiny stale-while-revalidate service worker for the app shell */
const CACHE = 'clinic-shell-v2'
const SHELL = [
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/fonts/cairo-arabic-400-normal.woff2',
  '/fonts/cairo-arabic-700-normal.woff2',
  '/fonts/cairo-latin-400-normal.woff2',
  '/fonts/cairo-latin-700-normal.woff2',
  '/images/doctor.jpg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // SPA navigations: network first, fall back to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone()
          caches.open(CACHE).then((cache) => cache.put('/index.html', clone))
          return response
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  // Stale-while-revalidate: serve instantly from cache, refresh behind the scenes
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type === 'opaque') return response
          const clone = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, clone))
          return response
        })
        .catch(() => undefined)
      return cached || network
    }),
  )
})
