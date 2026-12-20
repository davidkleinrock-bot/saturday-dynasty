// Real offline check in Chromium. Serves the repo root at http://localhost:<port>/saturday-dynasty/ (a subpath, like
// GitHub Pages), routes the Three.js CDN URL to a local copy and Google Fonts to a local font, loads the game once,
// waits for the service worker to cache everything, then STOPS the server, drops the routes and goes offline:
// the game must boot, the save must load and game day must open (3D when Three.js was cached), with no console errors.
// Also: save export -> import through the real UI, and the claude.ai-style sandboxed CSP iframe (no SW, no errors).
// Usage: node tools/pw-offline.cjs <three.min.js> [font.woff2] [shotdir]
//   three.min.js: e.g. `npm pack three@0.158.0` and extract package/build/three.min.js
const {chromium,devices}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT=path.resolve(__dirname,'..'),THREE=process.argv[2],FONT=process.argv[3],OUT=process.argv[4]||'';
if(!THREE||!fs.existsSync(THREE)){console.error('usage: node tools/pw-offline.cjs <three.min.js> [font.woff2] [shotdir]');process.exit(2)}
let SWBUMP=false;const BASE='/saturday-dynasty/',TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.glb':'model/gltf-binary','.json':'application/json'};
const CSP="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob:; connect-src 'none'; worker-src 'none'; manifest-src 'none'; frame-src 'none'";
function serve(port){return new Promise(res=>{const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');
  if(u.pathname===BASE+'sw.js'&&SWBUMP){r.writeHead(200,{'content-type':TYPES['.js'],'cache-control':'no-cache'});r.end(fs.readFileSync(path.join(ROOT,'sw.js'),'utf8').replace(/const VERSION='([^']+)'/,"const VERSION='$1-next'"));return}
  if(u.pathname==='/frame.html'){r.writeHead(200,{'content-type':TYPES['.html']});r.end(`<!DOCTYPE html><title>artifact host</title><iframe id="f" sandbox="allow-scripts allow-forms allow-popups allow-downloads" style="width:390px;height:844px;border:0" src="${BASE}index.html?artifact=1"></iframe>`);return}
  if(!u.pathname.startsWith(BASE)){r.writeHead(404);r.end();return}
  let f=decodeURIComponent(u.pathname.slice(BASE.length))||'index.html';if(f.endsWith('/'))f+='index.html';const p=path.join(ROOT,f);
  if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);r.end('not found');return}
  const h={'content-type':TYPES[path.extname(p)]||'application/octet-stream','cache-control':'no-cache'};if(u.searchParams.has('artifact'))h['content-security-policy']=CSP;
  r.writeHead(200,h);r.end(fs.readFileSync(p))});srv.listen(port,'127.0.0.1',()=>res(srv))})}
const fontCss=`@font-face{font-family:'Saira Condensed';font-weight:600 800;src:url(https://fonts.gstatic.com/s/stub/saira.woff2) format('woff2')}@font-face{font-family:'Barlow';font-weight:400 700;src:url(https://fonts.gstatic.com/s/stub/barlow.woff2) format('woff2')}`;
async function routeCdn(ctx){
  await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.158\.0\/build\/three\.min\.js/,r=>r.fulfill({status:200,headers:{'content-type':'text/javascript','access-control-allow-origin':'*'},body:fs.readFileSync(THREE)}));
  await ctx.route(/^https:\/\/cdnjs\.cloudflare\.com\//,r=>r.abort());
  await ctx.route(/^https:\/\/fonts\.googleapis\.com\//,r=>r.fulfill({status:200,headers:{'content-type':'text/css','access-control-allow-origin':'*'},body:fontCss}));
  await ctx.route(/^https:\/\/fonts\.gstatic\.com\//,r=>FONT?r.fulfill({status:200,headers:{'content-type':'font/woff2','access-control-allow-origin':'*'},body:fs.readFileSync(FONT)}):r.fulfill({status:404,headers:{'access-control-allow-origin':'*'},body:''}))}
const shot=async(p,n)=>{if(OUT){await p.screenshot({path:path.join(OUT,n)});console.log('  shot',path.join(OUT,n))}};
const enter=async pg=>{await pg.waitForSelector('.dm-hit, header.top',{timeout:10000});if(await pg.$('.dm-hit')){await pg.click('.dm-hit');await pg.waitForSelector('header.top',{timeout:5000})}};
const click=(p,sel)=>p.evaluate(s=>{const b=document.querySelector(s);if(b){b.click();return true}return false},sel);
const ok=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1;throw new Error(m)}console.log('ok ',m)};
(async()=>{if(OUT)fs.mkdirSync(OUT,{recursive:true});const port=8000+Math.floor(Math.random()*900);let srv=await serve(port);const URL0=`http://localhost:${port}${BASE}`;
  const b=await chromium.launch();const errs=[];const watch=(p,tag)=>{p.on('pageerror',e=>errs.push(tag+' pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(tag+': '+m.text())})};
  try{
  /* ---------- 1) first online visit installs everything ---------- */
  const ctx=await b.newContext({...devices['iPhone 13'],acceptDownloads:true});await routeCdn(ctx);const p=await ctx.newPage();watch(p,'online');
  await p.goto(URL0);await p.waitForSelector('.setup');
  const reg=await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return r.scope});ok(reg===URL0,'service worker registered with scope '+reg);
  const cached=await p.evaluate(async()=>{for(let i=0;i<100;i++){const k=await caches.keys(),three=await caches.match('https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js'),css=[...(await (await caches.open('sd-rt-1')).keys())].map(r=>r.url);
      if(three&&css.some(u=>u.includes('fonts.gstatic.com'))&&k.some(x=>x.startsWith('sd-core-')))return{keys:k,rt:css};await new Promise(r=>setTimeout(r,200))}return null});
  ok(cached,'install warmed Three.js and the fonts without opening a game: '+(cached&&cached.rt.length)+' runtime entries, caches '+(cached&&cached.keys.join(',')));
  const core=await p.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(k=>k.startsWith('sd-core-')));return (await c.keys()).map(r=>new URL(r.url).pathname)});
  ok(['/saturday-dynasty/','/saturday-dynasty/index.html','/saturday-dynasty/manifest.webmanifest','/saturday-dynasty/icons/icon-180.png'].every(x=>core.includes(x)),'core cache holds page, manifest and icons: '+core.join(' '));
  const mf=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]');const j=await (await fetch(l.href)).json();return {name:j.name,start:new URL(j.start_url,l.href).href,icons:j.icons.length}});ok(mf.name==='Saturday Dynasty'&&mf.start===URL0,'manifest resolves under the subpath: '+JSON.stringify(mf));
  await p.waitForSelector('#sd-hint',{timeout:8000});await p.waitForTimeout(500);await shot(p,'01-title-hint.png');ok(await p.$('#sd-hint'),'iPhone Safari hint card shown on the title screen');
  await click(p,'#sd-hint button');ok(!(await p.$('#sd-hint'))&&await p.evaluate(()=>!!localStorage.getItem('sd-a2hs-hint')),'hint dismissed and remembered under sd-a2hs-hint');
  ok(await p.$('.xf-start [data-xf="open"]'),'title screen offers Import a save');
  // a new dynasty through the UI, then a few weeks
  await click(p,'[data-a="su"][data-v="st:1"]');await p.waitForTimeout(150);await click(p,'[data-a="su"][data-v^="sel:"]');await p.waitForTimeout(150);await click(p,'[data-a="su"][data-v="st:2"]');await p.waitForTimeout(150);await click(p,'[data-a="start"]');await p.waitForSelector('header.top');
  for(let i=0;i<4;i++){await p.evaluate(()=>{const q=s=>document.querySelector(s);const b=q('[data-a="shskip"]')||q('[data-a="sim"]')||q('[data-a="adv"]');b&&b.click()});await p.waitForTimeout(250)}
  const before=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));return{n:s.T[s.u].n,wk:s.wk,yr:s.yr,at:s.at}});console.log('   save before going offline:',JSON.stringify(before));
  // export from Program > Settings
  await click(p,'[data-a="tab"][data-v="legacy"]');await p.waitForTimeout(200);await click(p,'.mn-row[data-v="legacy:set"]');await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('.xf').scrollIntoView({block:'center'}));await shot(p,'02-settings-transfer.png');
  const sizes=await p.evaluate(()=>[...document.querySelectorAll('.xf .btn')].map(b=>Math.round(b.getBoundingClientRect().height)));ok(sizes.length>=3&&sizes.every(h=>h>=44),'transfer buttons are 44px+: '+sizes);
  const [dl]=await Promise.all([p.waitForEvent('download'),click(p,'[data-xf="dl"]')]);const file=path.join(OUT||require('os').tmpdir(),dl.suggestedFilename());await dl.saveAs(file);
  const code=fs.readFileSync(file,'utf8');ok(/\.sdsave$/.test(file)&&/^SD1g\./.test(code),'download gives a gzip code file '+path.basename(file)+' ('+code.length+' chars)');
  await ctx.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});await click(p,'[data-xf="copy"]');await p.waitForTimeout(300);
  const clip=await p.evaluate(()=>navigator.clipboard.readText().catch(()=>'')).catch(()=>'');ok(clip===code||(await p.$eval('#xf-out',e=>e.value).catch(()=>''))===code,'copy puts the same code on the clipboard');
  // a newer worker taking over shows the update toast (and only then)
  ok(!(await p.$('#sd-upd')),'no update toast for the worker that matches this page');
  SWBUMP=true;await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
  await p.waitForSelector('#sd-upd',{timeout:15000});await p.waitForTimeout(400);await shot(p,'02b-update-toast.png');ok(/Update ready/.test(await p.textContent('#sd-upd')),'new worker took over: "Update ready \u2014 tap to reload" toast shown');
  await Promise.all([p.waitForNavigation(),click(p,'#sd-upd')]);await enter(p);ok(!(await p.$('#sd-upd')),'tap reloads the game');{const k=await p.evaluate(async()=>(await caches.keys()).filter(x=>x.startsWith('sd-core-')));ok(k.length===1&&/-next$/.test(k[0]),'old core cache removed on activate: '+k)}
  {const as=await p.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(k=>k.startsWith('sd-core-')));return (await c.keys()).map(r=>new URL(r.url).pathname).filter(x=>x.includes('/assets/'))});console.log('   precached assets:',as.join(' ')||'(none in this checkout)')}SWBUMP=false;
  /* (with a save, a boot opens the Dynasty menu: Continue goes in) */
  /* ---------- 2) offline: server stopped, routes dropped, network off ---------- */
  await ctx.unrouteAll({behavior:'ignoreErrors'});await new Promise(r=>srv.close(r));srv=null;await ctx.setOffline(true);
  const e0=errs.length;const net=await p.evaluate(()=>fetch('https://example.com/',{mode:'no-cors'}).then(()=>'reachable',()=>'unreachable'));errs.splice(e0);ok(net==='unreachable','network is really off');
  await p.reload();await enter(p);
  const after=await p.evaluate(()=>({n:document.querySelector('.top .nm').textContent,sw:!!navigator.serviceWorker.controller,fonts:document.fonts.check('800 20px "Saira Condensed"')}));
  ok(after.n===before.n&&after.sw,'offline reload boots from the service worker and loads the save ('+after.n+')');ok(after.fonts,'display font available offline');
  await shot(p,'03-offline-hub.png');
  await click(p,'[data-a="tab"][data-v="home"]');await p.waitForTimeout(200);const played=await click(p,'[data-a="play"]');ok(played,'game day button present offline');
  await p.waitForTimeout(800);await click(p,'[data-a="skip"]');
  const g3=await p.evaluate(async()=>{for(let i=0;i<60;i++){if(window.THREE&&document.querySelector('canvas'))break;await new Promise(r=>setTimeout(r,250))}return{three:!!window.THREE,rev:window.THREE&&window.THREE.REVISION,canvas:!!document.querySelector('canvas'),live:!!document.querySelector('.bug,[data-a="oc"],[data-a="dc"]')}});
  ok(g3.live,'game day opens offline');ok(g3.three&&g3.canvas,'3D game day runs offline from the cached Three.js r'+g3.rev);
  await p.waitForTimeout(1500);await shot(p,'04-offline-gameday-3d.png');
  for(let i=0;i<3;i++){await click(p,'[data-a="auto"]');await p.waitForTimeout(900)}
  const swCtl=await p.evaluate(()=>!!navigator.serviceWorker.controller);ok(swCtl,'still controlled after plays');
  await ctx.setOffline(false);await ctx.close();
  /* ---------- 3) import the file on a fresh install (title screen), then replace a dynasty ---------- */
  srv=await serve(port);const c2=await b.newContext({...devices['iPhone 13']});await routeCdn(c2);const q=await c2.newPage();watch(q,'import');await q.goto(URL0);await q.waitForSelector('.setup');
  await click(q,'.xf-start [data-xf="open"]');await q.waitForSelector('#xf-sheet');await shot(q,'05-import-sheet.png');
  await q.setInputFiles('#xf-file',file);await q.waitForSelector('header.top',{timeout:5000});
  const imp=await q.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));return{n:s.T[s.u].n,wk:s.wk,yr:s.yr,v:s.v,hdr:document.querySelector('.top .nm').textContent}});
  ok(imp.n===before.n&&imp.wk===before.wk&&imp.yr===before.yr&&imp.v===2,'fresh install imported the .sdsave file: '+JSON.stringify(imp));await shot(q,'06-imported.png');
  // now paste the code while a dynasty exists: must ask first
  await q.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));s.T[s.u].n='Changed Here';localStorage.setItem('saturday-dynasty-v1',JSON.stringify(s))});await q.reload();await enter(q);
  await click(q,'[data-a="tab"][data-v="legacy"]');await q.waitForTimeout(150);await click(q,'.mn-row[data-v="legacy:set"]');await q.waitForTimeout(150);await click(q,'[data-xf="open"]');await q.waitForSelector('#xf-code');
  await q.fill('#xf-code','not a code');await click(q,'[data-xf="imp"]');await q.waitForTimeout(200);const bad=await q.$eval('#xf-msg',e=>e.textContent);ok(/didn't work|isn't/.test(bad),'junk refused with a message: '+bad);
  await q.fill('#xf-code',code);await click(q,'[data-xf="imp"]');await q.waitForSelector('[data-xf="yes"]');await q.waitForTimeout(300);await shot(q,'07-replace-confirm.png');
  ok(/Add this dynasty\?/.test(await q.textContent('#xf-sheet h3')),'asks "Add this dynasty?" (the current one is kept in the Dynasty menu)');
  await click(q,'[data-xf="close"]');ok(await q.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).T.find((t,i,a)=>i===JSON.parse(localStorage.getItem('saturday-dynasty-v1')).u).n)==='Changed Here','Cancel leaves the save alone');
  await click(q,'[data-xf="open"]');await q.fill('#xf-code',code);await click(q,'[data-xf="imp"]');await q.waitForSelector('[data-xf="yes"]');await click(q,'[data-xf="yes"]');await q.waitForTimeout(300);
  ok(await q.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));return s.T[s.u].n})===before.n,'Add and open: the imported dynasty is open');
  await click(q,'header.top .mnb');await q.waitForSelector('.dm');ok(/Changed Here/.test(await q.textContent('.dm')),'and the dynasty it replaced on screen is kept in the Dynasty menu');
  await c2.close();
  /* ---------- 4) claude.ai-style sandboxed iframe with a strict CSP: registration skipped silently ---------- */
  const c3=await b.newContext({viewport:{width:420,height:880}});await routeCdn(c3);const f=await c3.newPage();watch(f,'artifact');const fe=errs.length;
  await f.goto(`http://localhost:${port}/frame.html`);const fr=await (await f.waitForSelector('#f')).contentFrame();await fr.waitForSelector('.setup',{timeout:8000});await f.waitForTimeout(4500);
  const inf=await fr.evaluate(()=>({origin:window.origin,hint:!!document.getElementById('sd-hint'),xf:!!document.querySelector('.xf-start')}));
  const regs=await f.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length);
  ok(inf.origin==='null'&&regs===0&&!inf.hint,'sandboxed CSP iframe: opaque origin, no service worker, no hint ('+JSON.stringify(inf)+', registrations '+regs+')');
  const ferr=errs.slice(fe);ok(ferr.length===0,'no console errors inside the sandboxed iframe'+(ferr.length?': '+ferr.join(' | '):''));await shot(f,'08-sandboxed-iframe.png');
  // and a top-level page that has the artifact runtime (window.claude) never registers either
  const c4=await b.newContext();await c4.addInitScript(()=>{window.claude={}});const g=await c4.newPage();watch(g,'claude-runtime');await g.goto(URL0);await g.waitForSelector('.setup');await g.waitForTimeout(1500);
  ok(await g.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length)===0,'window.claude present: no registration');await c4.close();await c3.close();
  { const real=errs.filter(e=>!/ERR_TUNNEL_CONNECTION_FAILED/.test(e)); /* this container's proxy blocks the CDN for the un-routed window.claude page */
  ok(real.length===0,'no console errors anywhere'+(real.length?': '+real.join(' | '):'')); }
  }catch(e){console.error(e.message);if(errs.length)console.error('console errors:',errs);process.exitCode=1}
  finally{await b.close();if(srv)srv.close()}
  console.log(process.exitCode?'OFFLINE CHECK FAILED':'OFFLINE CHECK OK')})();
