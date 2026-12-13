/* Saturday Dynasty offline service worker.
   The four lines between BUILD markers are rewritten by tools/build.mjs on every build (version = hash of the
   shipped files, the asset list, and the CDN files to warm). Every URL is relative to this file, so the game works
   at a subpath (GitHub Pages) as well as at a domain root.
   - core cache (versioned): index.html, ./, manifest, icons, assets/*. Old core caches are deleted on activate.
   - runtime cache (kept across versions): Three.js from the CDNs and Google Fonts.
   - navigation: network first with a 3 s timeout, then the cached page, so updates arrive online and it opens offline. */
// BUILD:start
const VERSION='sd-9517cb2f2ad7';
const ASSETS=["assets/player.glb"];
const WARM_JS=["https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js","https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
const WARM_CSS=["https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Saira+Condensed:wght@600;700;800&display=swap"];
// BUILD:end
const CORE='sd-core-'+VERSION,RT='sd-rt-1',NAV_MS=3000;
const PRE=['./','index.html','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png'];
const abs=u=>new URL(u,self.registration.scope).href;
const isThree=u=>(u.hostname==='cdn.jsdelivr.net'&&/^\/npm\/three[@/]/.test(u.pathname))||(u.hostname==='cdnjs.cloudflare.com'&&/^\/ajax\/libs\/three\.js\//.test(u.pathname));
const good=r=>r&&(r.ok||r.type==='opaque');
// cross-origin fetch as CORS first (readable, no opaque-padding in the quota), falling back to the page's own request
async function xfetch(req){const url=typeof req==='string'?req:req.url;try{const r=await fetch(url,{mode:'cors',credentials:'omit'});if(r.ok)return r}catch(e){}
  if(typeof req==='string')throw new Error('fetch failed');return fetch(req)}
async function warmOne(c,url){if(await c.match(url))return true;try{const r=await xfetch(url);if(good(r)){await c.put(url,r.clone());return r}}catch(e){}return false}
async function warm(){const c=await caches.open(RT);
  for(const u of WARM_JS){if(await warmOne(c,u))break} // the page tries these in order; one is enough
  for(const u of WARM_CSS){const r=await warmOne(c,u);let css='';
    try{css=r===true?await (await c.match(u)).text():r?await r.text():''}catch(e){}
    const fonts=[...new Set((css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g)||[]))];
    await Promise.all(fonts.map(f=>warmOne(c,f)))}}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(CORE);
  await c.addAll(PRE.map(u=>new Request(abs(u),{cache:'reload'})));
  await Promise.all(ASSETS.map(u=>c.add(new Request(abs(u),{cache:'reload'})).catch(()=>{})));
  await warm().catch(()=>{}); // first online visit makes the whole game (3D and fonts too) available offline
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('sd-core-')&&k!==CORE)await caches.delete(k);
  await self.clients.claim()})())});
self.addEventListener('message',e=>{const d=e.data||{};if(d.type==='version'&&e.ports&&e.ports[0])e.ports[0].postMessage({version:VERSION})});
async function navigate(e){const req=e.request,c=await caches.open(CORE);
  const net=fetch(req).then(async r=>{if(r&&r.ok&&r.type==='basic'){const u=new URL(req.url),sc=new URL(self.registration.scope);
      if(u.pathname===sc.pathname||u.pathname===sc.pathname+'index.html'){await c.put(abs('index.html'),r.clone());await c.put(abs('./'),r.clone())}}return r});
  e.waitUntil(net.catch(()=>{}));
  const cached=()=>c.match(req,{ignoreSearch:true}).then(r=>r||c.match(abs('index.html'))).then(r=>r||caches.match(abs('./')));
  const timer=new Promise(res=>setTimeout(res,NAV_MS,null));
  const first=await Promise.race([net.catch(()=>null),timer]);if(first)return first;
  const hit=await cached();if(hit)return hit;
  return net}
async function cacheFirst(e,name,cross){const c=await caches.open(name),hit=await c.match(e.request,{ignoreVary:true});if(hit)return hit;
  const r=cross?await xfetch(e.request):await fetch(e.request);if(good(r)&&e.request.method==='GET')e.waitUntil(c.put(e.request.url,r.clone()).catch(()=>{}));return r}
async function swr(e){const c=await caches.open(RT),hit=await c.match(e.request.url);
  const net=xfetch(e.request).then(r=>{if(good(r))return c.put(e.request.url,r.clone()).then(()=>r);return r});
  if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;let u;try{u=new URL(req.url)}catch(x){return}
  if(u.origin===self.location.origin){
    if(req.mode==='navigate'){e.respondWith(navigate(e));return}
    if(!u.pathname.startsWith(new URL(self.registration.scope).pathname)||u.pathname.endsWith('/sw.js'))return;
    e.respondWith(cacheFirst(e,CORE,false).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||Response.error())));return}
  if(isThree(u)||u.hostname==='fonts.gstatic.com'){e.respondWith(cacheFirst(e,RT,true));return}
  if(u.hostname==='fonts.googleapis.com'){e.respondWith(swr(e));return}});
