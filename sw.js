const TYPES={webp:'image/webp',png:'image/png',woff2:'font/woff2',ttf:'font/ttf',svg:'image/svg+xml',mp3:'audio/mpeg'};
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(!(/\/(a|fonts)\//.test(u.pathname))||u.pathname.endsWith('.b64'))return;
  e.respondWith((async()=>{
    const cache=await caches.open('soltan-assets-v10');
    const hit=await cache.match(e.request); if(hit)return hit;
    const r=await fetch(u.pathname+'.b64'); if(!r.ok)return r;
    const b64=(await r.text()).trim();
    const bin=atob(b64); const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const ext=u.pathname.split('.').pop();
    const resp=new Response(bytes,{headers:{'Content-Type':TYPES[ext]||'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable'}});
    cache.put(e.request,resp.clone()); return resp;
  })());
});
