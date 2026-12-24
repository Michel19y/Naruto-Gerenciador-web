// Guarda no aparelho as imagens dos ninjas, para não baixar de novo. Só imagens: o site em si nunca fica velho.
const CACHE = 'ninja-imagens-v1';

self.addEventListener('install', function() { self.skipWaiting(); });
self.addEventListener('activate', function(e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function(e) {
  const url = e.request.url;
  const daWiki = url.startsWith('https://static.wikia.nocookie.net/');
  const doSite = url.startsWith(self.location.origin + '/img/ninjas/');
  if (e.request.method !== 'GET' || !(daWiki || doSite)) return;

  e.respondWith(caches.open(CACHE).then(async function(cache) {
    const salvo = await cache.match(url);
    if (salvo) return salvo;
    // Pede com CORS para guardar o tamanho real (resposta opaca ocupa muito mais da cota).
    const resposta = await fetch(url, { mode: 'cors', credentials: 'omit' }).catch(function() { return null; });
    if (!resposta) return fetch(e.request);
    if (resposta.ok) e.waitUntil(cache.put(url, resposta.clone()).catch(function() {}));
    return resposta;
  }));
});
