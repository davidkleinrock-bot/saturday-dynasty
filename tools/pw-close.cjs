// Phone walkthrough (390x844, flat 2D field): every overlay closes the easy way. For each bottom sheet (player card
// from the roster and the depth chart, release confirmation, award watch, sim ahead, import) it checks that the
// close button is on screen and 44px+, the backdrop gap above the sheet is 90px+, and that ONE tap on the backdrop,
// ONE tap on the close button and a swipe down on the handle each close it, with the page scroll kept. It also checks
// that a swipe inside a scrolled sheet scrolls instead of closing, that Escape closes, and that the full pages
// (prospect, team page, schedule picker, staff) keep a 44px back pill on screen that returns in one tap.
// Zero console errors. Usage: node tools/pw-close.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/close-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Close Coach',24);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};T.autoRecruit();
  const pre=JSON.stringify(T.S); // preseason: schedule builder open
  for(let n=0;n<40&&T.S.wk<3;n++){if(T.S.live){T.act('fin');T.act('done')}else if(T.uGame())T.act('sim');else T.completeRound()}
  const mid=JSON.stringify(T.S); // a few weeks in: award watch, sim ahead
  const b=await chromium.launch();const errs=[];let p,cdp;
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save);
    p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    cdp=await ctx.newCDPSession(p);await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
    await p.evaluate(()=>{const S=window.__T&&window.__T.S;if(S&&S.opt)S.opt.gfx='2d'})};
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=380)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean);
  const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const swipe=async(x,y,dy,steps=8)=>{await touch('touchStart',x,y);for(let i=1;i<=steps;i++){await touch('touchMove',x,y+dy*i/steps);await p.waitForTimeout(16)}await touch('touchEnd',x,y+dy);await p.waitForTimeout(500)};
  const geo=sel=>p.evaluate(sel=>{const s=[...document.querySelectorAll(sel)].pop();if(!s)return null;const r=s.getBoundingClientRect(),x=s.querySelector('.sh-x'),q=x&&x.getBoundingClientRect();
    return{top:r.top,h:r.height,x:q&&{l:q.left,t:q.top,w:q.width,h:q.height,b:q.bottom,r:q.right},nSheets:document.querySelectorAll('.psheet,#xf-sheet').length}},sel);
  const mainY=()=>p.evaluate(()=>{const m=document.getElementById('main');return m?Math.round(m.scrollTop):0});
  // open() puts the sheet up, sel finds it; each of the three closes must take exactly one gesture
  const check=async(name,open,sel,opt={})=>{
    await open();ok(await has(sel),name+': opens');const g=await geo(sel);await shot(name.replace(/\W+/g,'-')+'-open');
    ok(g.nSheets===1,`${name}: one sheet at a time (${g.nSheets})`);
    ok(g.x&&g.x.w>=44&&g.x.h>=44,`${name}: close button 44px+ (${g.x&&Math.round(g.x.w)}x${g.x&&Math.round(g.x.h)})`);
    ok(g.x.t>=0&&g.x.b<=844&&g.x.l>=0&&g.x.r<=390,`${name}: close button on screen (top ${Math.round(g.x.t)})`);
    ok(g.top>=90,`${name}: backdrop gap ${Math.round(g.top)}px`);
    const y0=await mainY();
    // 1) backdrop tap (in the gap, away from the header buttons' centre)
    await p.touchscreen.tap(200,Math.max(20,g.top/2));await p.waitForTimeout(400);ok(!(await has(sel)),`${name}: one tap on the backdrop closes it`);
    ok(Math.abs((await mainY())-y0)<=2,`${name}: page scroll kept (${y0})`);
    // 2) close button, after scrolling the sheet: it stays on screen
    await open();await p.evaluate(sel=>{const s=[...document.querySelectorAll(sel)].pop();s.scrollTop=s.scrollHeight},sel);await p.waitForTimeout(150);
    const g2=await geo(sel);ok(g2.x.t>=g2.top-12&&g2.x.b<=844,`${name}: close button still visible with the sheet scrolled`);if(opt.scrollShot)await shot(name.replace(/\W+/g,'-')+'-scrolled');
    if(opt.innerSwipe&&await p.evaluate(sel=>{const s=[...document.querySelectorAll(sel)].pop();return s.scrollHeight>s.clientHeight+40},sel)){
      await swipe(195,g2.top+300,180);ok(await has(sel),`${name}: a swipe down inside a scrolled sheet scrolls, it does not close`)}
    await tap(sel.replace(/:last-of-type$/,'')+' .sh-x',400);ok(!(await has(sel)),`${name}: one tap on the close button closes it`);
    // 3) swipe down on the handle
    await open();const g3=await geo(sel);await swipe(195,g3.top+18,220);ok(!(await has(sel)),`${name}: swipe down closes it`);
    // a short drag springs back
    await open();const g4=await geo(sel);await swipe(195,g4.top+18,40,4);ok(await has(sel),`${name}: a short drag springs back`);
    await p.keyboard.press('Escape');await p.waitForTimeout(350);ok(!(await has(sel)),`${name}: Escape closes it`)};
  // full pages keep a back pill on screen
  const back=async(name,open,isOpen)=>{const y0=await mainY();await open();ok(await isOpen(),name+': opens');await shot(name.replace(/\W+/g,'-'));
    await p.evaluate(()=>{const m=document.getElementById('main');if(m)m.scrollTop=m.scrollHeight});await p.waitForTimeout(150);
    const r=await p.$eval('.mn-sh .mn-bk',e=>{const q=e.getBoundingClientRect();return{t:q.top,b:q.bottom,w:q.width,h:q.height}});
    ok(r.t>=0&&r.b<=844&&r.w>=44&&r.h>=44,`${name}: back pill on screen while scrolled, ${Math.round(r.w)}x${Math.round(r.h)}`);
    await tap('.mn-sh .mn-bk',450);ok(!(await isOpen()),`${name}: one tap on back returns`);return y0};

  // ---------- preseason ----------
  await page(pre);
  await tap('nav.secbar .sb-t[data-v=team]',450);await tap('.mn-row[data-v="team:ros"]',450);
  await p.evaluate(()=>{const m=document.getElementById('main');m.scrollTop=300});await p.waitForTimeout(100);
  await check('player card (roster)',async()=>{const r=await p.$$('#main .li[data-a=pl]');await r[6].tap();await p.waitForTimeout(450)},'.psheet[aria-label="Player card"]',{innerSwipe:1,scrollShot:1});
  await tap(".mn-sh .mn-bk",400);await tap('.mn-row[data-v="team:dep"]',450);
  await check('player card (depth chart)',async()=>{const D=await p.$$('.drow .dnm');await D[1].tap();await p.waitForTimeout(450)},'.psheet[aria-label="Player card"]');
  // release confirmation: opens in place of the player card, never on top of it
  await check('release confirm',async()=>{const D=await p.$$('.drow .dnm');await D[D.length-1].tap();await p.waitForTimeout(400);
    await p.$eval('.psheet .rmcut',e=>e.scrollIntoView({block:'center'}));await tap('.psheet .rmcut',450)},'.psheet.rmcf');
  // schedule picker (full page)
  await tap('.mn-sh .mn-bk',400);await tap('.mn-row[data-v="team:sch"]',450);
  if(await has('.sbent [data-a=sbgo]')){await tap('.sbent [data-a=sbgo]',450);const nc=await p.$$eval('button.sbr:not(.sbo)',L=>L.map(x=>x.dataset.v));
    await back('schedule picker',async()=>tap(`button.sbr[data-v="${nc[0]}"]`,450),()=>has('.sbwh'));await tap('.mn-sh .mn-bk',400)}
  // team page (full page) from the Top 25
  await tap('nav.secbar .sb-t[data-v=league]',450);
  {const tl=await p.$$('#main [data-a=team]');if(!tl.length){const r=await p.$$('.mn-row');if(r.length)await r[0].tap();await p.waitForTimeout(400)}}
  const teams=await p.$$eval('#main [data-a=team]',L=>L.map(x=>x.dataset.v).filter(v=>v!=='me'));
  if(teams.length)await back('team page',async()=>tap(`#main [data-a=team][data-v="${teams[0]}"]`,500),async()=>p.evaluate(()=>!!document.querySelector('.mn-sh .mn-bk')&&/Back to/.test(document.querySelector('.mn-sh .mn-bk').getAttribute('aria-label'))&&!!document.querySelector('#main .sch,#main .li')));
  else console.log('note: no team link on the league page');
  // prospect (full page)
  await tap('nav.secbar .sb-t[data-v=recruit]',450);
  {let r=await p.$('#main [data-a=ropen]');if(!r){const rows=await p.$$('.mn-row');for(const x of rows){await x.tap();await p.waitForTimeout(350);if(await has('#main [data-a=ropen]'))break;if(await has('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',300)}}}
  if(await has('#main [data-a=ropen]'))await back('prospect',async()=>tap('#main [data-a=ropen]',500),()=>has('.rpage'));else console.log('note: no prospect link found');
  // staff cards (Program > Staff, a full page)
  await tap('nav.secbar .sb-t[data-v=legacy]',450);
  {const rows=await p.$$eval('.mn-row',L=>L.map(x=>x.dataset.v));const st=rows.find(v=>/staff/.test(v));
    if(st)await back('staff',async()=>tap(`.mn-row[data-v="${st}"]`,450),()=>has('.stf, .tb-row'));else console.log('note: no staff row',rows)}
  // import sheet (Program > Settings)
  {const rows=await p.$$eval('.mn-row',L=>L.map(x=>x.dataset.v));const se=rows.find(v=>/set/.test(v));if(se)await tap(`.mn-row[data-v="${se}"]`,450)}
  if(await has('[data-xf=open]'))await check('import',async()=>{await p.$eval('[data-xf=open]',e=>e.scrollIntoView({block:'center'}));await tap('[data-xf=open]',350)},'#xf-sheet .xf-in');
  else console.log('note: no import button');

  // ---------- mid-season ----------
  await page(mid);
  if(!(await has('#main [data-a=awv]'))){const rows=await p.$$eval('.mn-row',L=>L.map(x=>x.dataset.v));for(const v of rows){await tap(`.mn-row[data-v="${v}"]`,350);if(await has('#main [data-a=awv]'))break;if(await has('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',300)}}
  if(await has('#main [data-a=awv]'))await check('award watch',async()=>{await p.$eval('#main [data-a=awv]',e=>e.scrollIntoView({block:'center'}));await tap('#main [data-a=awv]',450)},'.psheet.aw-sheet',{innerSwipe:1});
  else console.log('note: no award watch card');
  if(await has('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',300);
  if(await has('[data-a=sa]'))await check('sim ahead',async()=>tap('[data-a=sa]',450),'.psheet.sa-sh');else console.log('note: no sim ahead button');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,'no sideways scroll');
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
