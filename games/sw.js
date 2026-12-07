const cacheName='pocket-games-hub-v31';
const root=self.registration.scope;
const page=new URL('index.html',root).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(page+'?v='+cacheName,{cache:'reload'});
  if(!response.ok||!(await response.clone().text()).includes('Three board sizes · Reveal and flag'))throw Error('Game bundle unavailable');
  await (await caches.open(cacheName)).put(page,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('pocket-games-hub-')&&key!==cacheName).map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  if(event.request.mode==='navigate' && [root,page].includes(event.request.url.split(/[?#]/)[0])){
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(page)).then(hit=>hit||fetch(event.request)));
  }
});
