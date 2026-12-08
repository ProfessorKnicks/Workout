const CACHE = 'lean-v2'
const SCOPE_URL = self.registration.scope
const APP_FILES = [
  new URL('./', SCOPE_URL).href,
  new URL('index.html', SCOPE_URL).href,
  new URL('manifest.webmanifest', SCOPE_URL).href,
  new URL('leaf.svg', SCOPE_URL).href,
]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('lean-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async response => {
          if (response.ok) await (await caches.open(CACHE)).put(request, response.clone())
          return response
        })
        .catch(async () => (await caches.match(request)) || caches.match(new URL('index.html', SCOPE_URL).href)),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(async response => {
      if (response.ok) await (await caches.open(CACHE)).put(request, response.clone())
      return response
    })),
  )
})
