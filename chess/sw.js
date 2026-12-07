const cacheName='pocket-chess-v10';
const root=self.registration.scope;
const assets=['index.html','engine.js?cpu=2','app.js?cpu=1','pieces.js','../games/players.js?v=scorecard'].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  await (await caches.open(cacheName)).addAll(assets.map(url=>new Request(url,{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('pocket-chess-')&&key!==cacheName).map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  const target=event.request.mode==='navigate' && [root,assets[0]].includes(url.origin+url.pathname)?assets[0]:url.href;
  if(assets.includes(target))event.respondWith(caches.open(cacheName).then(cache=>cache.match(target)).then(hit=>hit||fetch(event.request)));
});

