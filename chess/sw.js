const cacheName='pocket-chess-v7';
const root=self.registration.scope;
const assets=['index.html','engine.js','app.js','pieces.js','../games/players.js'].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  await (await caches.open(cacheName)).addAll(assets.map(url=>new Request(url,{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete("pocket-chess-v1"),caches.delete("pocket-chess-v2"),caches.delete("pocket-chess-v3")])));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  const target=event.request.mode==='navigate' && url.href.split('?')[0]===root?assets[0]:url.href.split('?')[0];
  if(assets.includes(target))event.respondWith(caches.open(cacheName).then(cache=>cache.match(target)).then(hit=>hit||fetch(event.request)));
});

