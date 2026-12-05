const cacheName='pocket-go-board-v4';
const board=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(board,{cache:'reload'});
  if(!response.ok||!(await response.clone().text()).includes('class="stage"'))throw Error('Updated board unavailable');
  await (await caches.open(cacheName)).put(board,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  await Promise.all(['pocket-go-board-v1','pocket-go-board-v2','pocket-go-board-v3'].map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  if(event.request.mode==='navigate' && [board,self.registration.scope].includes(event.request.url.split('?')[0])){
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(board)).then(hit=>hit||fetch(event.request)));
  }
});
