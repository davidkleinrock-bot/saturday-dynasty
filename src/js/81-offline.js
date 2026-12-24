/* ---------- offline: service worker, "update ready" toast, iPhone home-screen hint ----------
   sw.js (repo root) caches the page, icons, assets/*, Three.js and the fonts so the game opens with no network.
   It is only registered on https (or localhost), top-level, never inside the claude.ai artifact (a sandboxed,
   opaque-origin iframe with a strict CSP): there every check below bails out silently and nothing changes.
   SD_BUILD is stamped by tools/build-offline.mjs with the same id the worker uses as its cache version.
   The hint card remembers its dismissal in localStorage 'sd-a2hs-hint' (never the save key). Inert in Node. */
const SD_BUILD='__SD_BUILD__',OFF_HINT='sd-a2hs-hint';
function offCanSW(){try{if(typeof window==='undefined'||typeof navigator==='undefined'||typeof document==='undefined')return false;
  if(!('serviceWorker' in navigator)||window.claude)return false;            // claude.ai artifact runtime
  if(window.top!==window||window.origin==='null'||location.origin==='null')return false; // iframe / sandboxed opaque origin
  if(window.isSecureContext===false)return false;const h=location.hostname;
  if(/(^|\.)(claude\.ai|claudeusercontent\.com|anthropic\.com)$/.test(h))return false;
  return location.protocol==='https:'||h==='localhost'||h==='127.0.0.1'||h==='[::1]'}catch(e){return false}}
function offCss(id,css){try{if(document.getElementById(id))return;const s=document.createElement('style');s.id=id;s.textContent=css;document.head.appendChild(s)}catch(e){}}
const OFF_CSS=`.sd-fl{position:fixed;left:50%;transform:translateX(-50%);width:min(92vw,480px);z-index:30;font:600 15px/1.35 Barlow,system-ui,sans-serif;box-shadow:0 14px 34px rgba(0,0,0,.55);animation:sdIn .3s cubic-bezier(.2,.8,.2,1) both}
@keyframes sdIn{from{opacity:0;transform:translateX(-50%) translateY(12px)}}
#sd-upd{top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 18px;border:0;border-radius:14px;background:#ffc940;color:#08100c;font:800 17px/1 'Saira Condensed','Arial Narrow',sans-serif;text-transform:uppercase;letter-spacing:.04em}
#sd-hint{bottom:calc(92px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;padding:10px 6px 10px 14px;border-radius:16px;background:linear-gradient(180deg,#1f2c27,#111917);border:1px solid #33463e;color:#f2f6f3}
#sd-hint svg{flex:none;color:#ffc940}#sd-hint p{margin:0;flex:1}#sd-hint b{font-weight:700}
#sd-hint button{flex:none;min-width:44px;min-height:44px;border:0;background:none;color:#97aba1;font:700 24px/1 Barlow,sans-serif;border-radius:12px}`;
function offUpdateToast(){if(document.getElementById('sd-upd'))return;offCss('sd-off-css',OFF_CSS);
  const b=document.createElement('button');b.id='sd-upd';b.className='sd-fl';b.type='button';b.textContent='Update ready — tap to reload';
  b.addEventListener('click',()=>{try{location.reload()}catch(e){}});document.body.appendChild(b)}
function offIsIOSSafari(){try{const u=navigator.userAgent||'',ios=/iPhone|iPad|iPod/.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  return ios&&/Safari/.test(u)&&!/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(u)}catch(e){return false}}
function offStandalone(){try{return navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)}catch(e){return false}}
function offHint(){try{if(!offIsIOSSafari()||offStandalone()||localStorage.getItem(OFF_HINT))return;
  if(typeof S!=='undefined'&&S&&S.live){setTimeout(offHint,20000);return} // never over a live game
  if(document.getElementById('sd-hint'))return;offCss('sd-off-css',OFF_CSS);
  const d=document.createElement('div');d.id='sd-hint';d.className='sd-fl';d.setAttribute('role','note');
  d.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg><p><b>Play offline:</b> tap Share, then Add to Home Screen</p><button type="button" aria-label="Dismiss">×</button>';
  d.querySelector('button').addEventListener('click',()=>{try{localStorage.setItem(OFF_HINT,String(Date.now()))}catch(e){}d.remove()});document.body.appendChild(d)}catch(e){}}
function offSWVersion(w){return new Promise(res=>{try{const ch=new MessageChannel();ch.port1.onmessage=e=>res((e.data||{}).version||'');w.postMessage({type:'version'},[ch.port2]);setTimeout(()=>res(''),3000)}catch(e){res('')}})}
// Program > Settings "Check for update": asks the server for the worker's version (sw.js is never served from the
// cache), and if it is newer, installs it and reloads once the new worker takes over. A slow connection on a normal open
// falls back to the stored copy after a few seconds; this waits as long as it needs.
async function offCheckUpdate(){const say=m=>{try{toast(m)}catch(e){}};
  if(!offCanSW()){say('This copy updates with the page itself.');return}
  if(navigator.onLine===false){say('You are offline. Connect to check for an update.');return}
  say('Checking for an update…');let v='';
  try{const t=await (await fetch('sw.js?u='+Date.now(),{cache:'no-store'})).text();v=(t.match(/VERSION='sd-([^']+)'/)||[])[1]||''}catch(e){say('Could not reach the server. Try again on a better connection.');return}
  if(!v||v===SD_BUILD){say('You have the latest version.');return}
  say('Downloading the update… the game reloads when it is ready.');
  try{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}catch(e){}
  setTimeout(()=>{try{location.reload()}catch(e){}},45000)}
const offVer=()=>/^[0-9a-f]{6,}$/.test(SD_BUILD)?SD_BUILD.slice(0,7):'dev';
function offInit(){if(!offCanSW())return;
  try{const sw=navigator.serviceWorker;let had=!!sw.controller,shown=false;
    sw.addEventListener('controllerchange',async()=>{if(!had){had=true;return} // first install: nothing to announce
      const v=sw.controller?await offSWVersion(sw.controller):'';if(!shown&&v&&v!=='sd-'+SD_BUILD){shown=true;offUpdateToast()}});
    const go=()=>{sw.register('sw.js',{scope:'./'}).then(reg=>{
        document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})})}).catch(()=>{})};
    if(document.readyState==='complete')setTimeout(go,0);else window.addEventListener('load',()=>setTimeout(go,0),{once:true});
    setTimeout(offHint,3500)}catch(e){}}
// Icons are linked from here, not the shell: inside the artifact's CSP iframe a static <link rel=icon> would be
// fetched and logged as a CSP violation. Top level (GitHub Pages, home-screen app) they are added at once.
function offIcons(){try{if(window.claude||window.top!==window||window.origin==='null')return;
  for(const [rel,href,sz] of [['icon','icons/icon-192.png','192x192'],['apple-touch-icon','icons/icon-180.png','180x180']]){
    if(document.querySelector(`link[rel="${rel}"]`))continue;const l=document.createElement('link');l.rel=rel;l.href=href;l.sizes=sz;if(rel==='icon')l.type='image/png';document.head.appendChild(l)}}catch(e){}}
if(typeof document!=='undefined'){offIcons();offInit()}
