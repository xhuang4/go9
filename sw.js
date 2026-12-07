const cacheName='pocket-go-board-v11';
const board=new URL('index.html',self.registration.scope).href;
const profiles=new URL('games/players.js?v=scorecard',board).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(board+'?v='+cacheName,{cache:'reload'});
  if(!response.ok||!(await response.clone().text()).includes('players.js?v=scorecard'))throw Error('Updated board unavailable');
  const cache=await caches.open(cacheName);await cache.add(new Request(profiles,{cache:'reload'}));await cache.put(board,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('pocket-go-board-')&&key!==cacheName).map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  if(event.request.url===profiles){event.respondWith(caches.open(cacheName).then(c=>c.match(event.request)).then(hit=>hit||fetch(event.request)));return}
  if(event.request.mode==='navigate' && [board,self.registration.scope].includes(event.request.url.split('?')[0])){
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(board)).then(hit=>hit||fetch(event.request)));
  }
});

