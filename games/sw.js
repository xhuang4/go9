const cacheName='pocket-games-hub-v23';
const root=self.registration.scope;
const page=new URL('index.html',root).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(page,{cache:'reload'});
  if(!response.ok||!(await response.clone().text()).includes('pocket-tractor-options-v1'))throw Error('Game bundle unavailable');
  await (await caches.open(cacheName)).put(page,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.mode==='navigate' && [root,page].includes(event.request.url.split('?')[0])){
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(page)).then(hit=>hit||fetch(event.request)));
  }
});
