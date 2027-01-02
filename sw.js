'use strict';
/* Fênix Editor — service worker: guarda o app no aparelho para abrir offline
   e recebe vídeo compartilhado da galeria (Android/Chrome, PWA instalado).
   Só arquivos do próprio editor entram no cache do app; vídeo compartilhado
   fica num cache temporário separado e é apagado depois de importar. */
const CACHE = 'fenix-editor-v25-visual-estudio';
const SHARE_CACHE = 'fenix-editor-share-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './app.js?v=25',
  './extras.js?v=25',
  './tracks.js?v=25',
  './kaggle-legenda.js?v=25',
  './visual.js?v=25',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './fenix-editor.desktop',
  './kaggle/README.md',
  './kaggle/01-transcrever-whisper.ipynb',
  './kaggle/02-detector-cenas.ipynb',
  './kaggle/03-remover-silencios.ipynb',
  './kaggle/transcrever_whisper.py',
  './kaggle/detectar_cenas.py',
  './kaggle/detectar_silencios.py'
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // Arquivo a arquivo: se um ícone/notebook faltar (404) ou falhar,
      // os demais entram no cache e a instalação NÃO é cancelada.
      // cache.addAll() rejeitaria tudo por causa de um único arquivo.
      .then(cache => Promise.allSettled(ASSETS.map(url =>
        fetch(url).then(res => {
          if (!res.ok) throw new Error(url + ' HTTP ' + res.status);
          return cache.put(url, res);
        })
      )))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => k !== CACHE && k !== SHARE_CACHE)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
async function handleSharePost(req) {
  const form = await req.formData();
  const files = form.getAll('video').filter(f => f && typeof f !== 'string' && f.size > 0);
  const cache = await caches.open(SHARE_CACHE);
  for (const key of await cache.keys()) await cache.delete(key);
  const arquivos = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const url = new URL('./compartilhado/' + i, self.registration.scope).href;
    await cache.put(url, new Response(f, {
      headers: { 'Content-Type': f.type || 'video/mp4' }
    }));
    arquivos.push({ url: 'compartilhado/' + i, nome: f.name || ('video-compartilhado-' + (i + 1) + '.mp4'), tipo: f.type || 'video/mp4', tamanho: f.size });
  }
  await cache.put(new URL('./compartilhado/manifest.json', self.registration.scope).href,
    new Response(JSON.stringify({ arquivos }), { headers: { 'Content-Type': 'application/json' } }));
  return Response.redirect(new URL('./index.html?compartilhado=1', self.registration.scope).href, 303);
}
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.method === 'POST' && url.pathname.endsWith('/index.html')) {
    event.respondWith(handleSharePost(req).catch(() =>
      Response.redirect(new URL('./index.html?compartilhado=erro', self.registration.scope).href, 303)));
    return;
  }
  if (req.method !== 'GET') return;
  if (url.pathname.includes('/compartilhado/')) {
    event.respondWith(caches.open(SHARE_CACHE)
      .then(cache => cache.match(req, { ignoreSearch: true }))
      .then(hit => hit || new Response('não encontrado', { status: 404 })));
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  if (/\.(js|html|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(hit =>
      hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
        return res;
      })
    )
  );
});
