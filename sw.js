const cacheName='pocket-go-board-v1', board=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const response=await fetch(board,{cache:'reload'});if(!response.ok||!(await response.clone().text()).includes('pocket-go-9-v1'))throw Error('Board unavailable');await (await caches.open(cacheName)).put(board,response);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{if(event.request.mode==='navigate'&&new URL(event.request.url).origin===self.location.origin)event.respondWith(caches.open(cacheName).then(c=>c.match(board)).then(r=>r||fetch(event.request)))});
