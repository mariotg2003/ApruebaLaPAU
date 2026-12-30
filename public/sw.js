const CACHE_NAME = 'pau-mates-fisica-__BUILD_VERSION__';
const APP_SHELL = [
  new URL('./', self.registration.scope).href,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icon-192.png', self.registration.scope).href,
  new URL('./icon-512.png', self.registration.scope).href,
  new URL('./icon-maskable-512.png', self.registration.scope).href,
  new URL('./apple-touch-icon.png', self.registration.scope).href,
  new URL('./exam-crops/manifest.json', self.registration.scope).href,
  new URL('./pwa-assets.json', self.registration.scope).href,
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await cache.addAll(APP_SHELL);
    const root = new URL('./', self.registration.scope).href;
    const shell = await cache.match(root);
    const markup = await shell.text();
    const assets = [...markup.matchAll(/(?:src|href)=["']([^"']+\.(?:css|js))["']/g)]
      .map(([, asset]) => new URL(asset, root).href);
    await cache.addAll([...new Set(assets)]);
    const builtAssets = await (await cache.match(new URL('./pwa-assets.json', self.registration.scope).href)).json();
    await cache.addAll(builtAssets.map(asset => new URL(asset, root).href));
    const images = await (await cache.match(new URL('./exam-crops/manifest.json', self.registration.scope).href)).json();
    await cache.addAll(images.map(image => new URL(image, root).href));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key.startsWith('pau-mates-fisica-') && key !== CACHE_NAME)
        .map(key => caches.delete(key)),
    )),
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const shell = await caches.match(new URL('./', self.registration.scope).href);
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
