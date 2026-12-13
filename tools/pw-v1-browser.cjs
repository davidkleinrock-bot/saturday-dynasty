// Real-browser check: a save written by the ORIGINAL v1 page (same origin, same localStorage key)
// opens in the new build, then the new build sims on through UI buttons. Usage: node tools/pw-v1-browser.cjs [shotdir]
const {chromium,devices}=require('playwright');const path=require('path');
const root='file://'+path.resolve(__dirname,'..');const OUT=process.argv[2];
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())}) // the three.js CDN may be unreachable; the 2D field covers it;
// 1) play the original v1 page a few weeks
await p.goto(root+'/original/index.v1.html');await p.waitForTimeout(500);
await p.fill('#cname','Old Save Coach').catch(()=>{});
const v1start=await p.$('[data-a="start"]')||await p.$('[data-a="pick"]');
await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a]')].find(e=>/sel|pick|team/.test(e.dataset.a));b&&b.click()});await p.waitForTimeout(200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a]')].find(e=>/start|go|begin/i.test(e.dataset.a));b&&b.click()});await p.waitForTimeout(300);
for(let i=0;i<5;i++){await p.evaluate(()=>{const b=document.querySelector('[data-a="sim"]');b&&b.click()});await p.waitForTimeout(150)}
const old=await p.evaluate(()=>{const j=localStorage.getItem('saturday-dynasty-v1');if(!j)return null;const s=JSON.parse(j);return{v:s.v,u:s.T[s.u].n,w:s.wk,ph:s.ph,n:s.T.length}});
console.log('v1 save written:',JSON.stringify(old));if(!old)throw new Error('v1 page did not save');
// 2) open the new build on the same origin
await p.goto(root+'/index.html');await p.waitForTimeout(900);
// with a save, the new build opens on the Dynasty menu naming the school; Continue goes in
const menu=await p.evaluate(()=>document.querySelector('.dm-cont')?.textContent||'');console.log('dynasty menu:',menu.replace(/\s+/g,' ').trim().slice(0,80));
if(!/Continue/.test(menu)||!/\d+-\d+/.test(menu))throw new Error('menu does not offer Continue with the school and record');if(OUT)await p.screenshot({path:OUT+'/v1-menu.png'});
await p.click('.dm-hit');await p.waitForTimeout(500);
const nu=await p.evaluate(()=>({title:document.querySelector('.top')?.textContent.trim().slice(0,60),tabs:document.querySelectorAll('[data-a="tab"]').length}));
console.log('new build shows:',JSON.stringify(nu));if(OUT)await p.screenshot({path:OUT+'/v1-loaded.png'});
// 3) sim on through the UI for a while (skip shows/overlays)
for(let i=0;i<260;i++){await p.evaluate(()=>{const q=s=>document.querySelector(s);const b=q('[data-a="shskip"]')||q('[data-a^="aw"][data-a*="skip"]')||q('[data-a="sim"]')||q('[data-a="adv"]')||q('[data-a="next"]')||q('[data-a="rnsd"]')||q('[data-a="rnext"]')||q('[data-a="stay"]')||[...document.querySelectorAll('[data-a]')].find(e=>!/^(tab|su)$/.test(e.dataset.a)&&/next|continue|reveal|sign|done/i.test(e.textContent));b&&b.click()});await p.waitForTimeout(120);
  const yr=await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).yr);if(yr>2027&&i>20)break}
const after=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));return{v:s.v,yr:s.yr,ph:s.ph,n:s.T.length,u:s.T[s.u].n,m:s.T.some(t=>t.m)}});
console.log('after simming:',JSON.stringify(after));if(OUT)await p.screenshot({path:OUT+'/v1-after.png'});
console.log('errors:',errs.length?errs:'none');await b.close();if(errs.length||after.v!==2)process.exit(1)})();
