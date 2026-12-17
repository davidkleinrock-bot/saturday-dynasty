// Phone walkthrough of the gameday-legacy features: rivalry week hub card and entrance, a clutch drive in the rain
// under the lights, the trophy room (story sheet open and closed), boosters & facilities, and a legacy recruit.
// Usage: node tools/pw-gameday-legacy.cjs [screenshot-dir] [gfx]   (needs playwright; gfx defaults to 2d)
// Saves are staged headlessly (lib-seeded boot), then played in a 390x844 phone page through real taps.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null,gfx=process.argv[3]||'2d';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {boot,playSeasons}=await import(root+'/tools/lib-seeded.mjs');const html=fs.readFileSync(root+'/index.html','utf8');
  const mk=(seed,fn)=>{const b=boot(html,seed,{requestAnimationFrame:()=>0}),T=b.T,G=b.ctx.__GL;T.newDynasty('Legacy Coach',14);fn(T,G,T.S);T.S.opt.gfx=gfx;return JSON.stringify(T.S)};
  let legId=null;
  // A: rivalry week at home, at night, a legacy on the board, boosters with money to spend
  const sA=mk(3,(T,G,S)=>{let n=0;while(S.wk<13&&n++<40){if(T.uGame())T.act('sim');else T.completeRound()}const gm=T.uGame();if(gm&&gm.h!==S.u){const h=gm.h;gm.h=gm.a;gm.a=h}if(gm){delete gm.ko;delete gm.wx}
    S.opt.skipIntro=0;S.opt.skipShow=1;if(S.rw)S.rw.auto=0;S.bst.v=260;S.ph='reg';G.lgcAdd({n:'Andre Whitfield',p:'QB',t:S.u,y:S.yr-18,why:'award',ln:'Saturday Crown '+(S.yr-19)});let p=null;for(let i=0;i<40&&!p;i++)p=G.lgcSpawn(true)[0];if(p){p.b=1;p.sc=1;legId=p.i}});
  // B: clutch drive: Q4, down 4, 2:50 left, your ball, a downpour under the lights
  const sB=mk(5,(T,G,S)=>{while(!T.uGame())T.completeRound();S.opt.skipIntro=1;T.act('play');T.act('skip');const g=S.live,u=S.u,op=g.h===u?g.a:g.h;let n=0;while(g.q<4&&n++<900){if(g.lk){T.act('auto');continue}T.play(g,T.autoOff(g),T.autoDef(g))}
    g.q=4;g.t=170;g.s[u]=17;g.s[op]=21;g.pos=u;g.ytg=68;g.down=1;g.dist=10;g.lk=null;g.cl=null;g.ko=2;g.wx={t:48,p:90,w:12,now:2};g.log.unshift({q:'Q4',t:'2:50',tx:'The rain is coming down hard now.'})});
  // C: three seasons in: trophy room shelves
  const sC=mk(7,(T,G,S)=>{playSeasons(T,3);S.bst.v=400});
  const b=await chromium.launch();const errs=[];const shot=async(p,n)=>{if(out)await p.screenshot({path:out+n+'.png'})};
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
    await ctx.addInitScript(()=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))});
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(700);return p};
  const has=async(p,s)=>!!(await p.$(s));const tap=async(p,s)=>{await p.tap(s);await p.waitForTimeout(250)};
  const see=async(p,s)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'center'})},s);await p.waitForTimeout(200)};
  const size=async(p,s)=>p.$$eval(s,els=>els.map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))}));
  const wide=async p=>p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
  const act=async(p,a,v)=>{await p.evaluate(([a,v])=>{const x=document.createElement('button');x.dataset.a=a;if(v!=null)x.dataset.v=v;x.style.display='none';document.body.appendChild(x);x.click();x.remove()},[a,v]);await p.waitForTimeout(250)};
  // --- A: rivalry week
  {const p=await page(sA);await act(p,'mnhub','game');console.log('rivalry card on the hub:',await has(p,'.rw-card'),'night tag:',/Under the lights/.test(await p.textContent('body')));
    await see(p,'.rw-card');await shot(p,'gl01-rivalry-hub');if(await wide(p))errs.push('sideways scroll on the hub');
    await tap(p,'[data-a=play]');console.log('entrance banner:',await has(p,'.rw-in'),(await p.textContent('.rw-in').catch(()=>'')).replace(/\s+/g,' ').slice(0,160));await shot(p,'gl02-rivalry-intro');
    if(await has(p,'.intro'))await tap(p,'.intro');await shot(p,'gl03-rivalry-night-game');
    await tap(p,'[data-a=fin]');await shot(p,'gl04-rivalry-final');await tap(p,'[data-a=done]');
    // legacy recruit
    await tap(p,'[data-a=tab][data-v=recruit]');await shot(p,'gl05-recruiting');
    await act(p,'mnrow','recruit:board');const id=String(legId);console.log('legacy tag on the board:',await has(p,`.prw[data-v="${id}"] .lgc`));
    if(await has(p,`.prw[data-v="${id}"]`)){await see(p,`.prw[data-v="${id}"]`);await shot(p,'gl06-legacy-board');await tap(p,`.prw[data-v="${id}"]`)}else await act(p,'ropen',id)
    console.log('family ties line:',await has(p,'.lgc-l'));await see(p,'.lgc-l');await shot(p,'gl07-legacy-prospect');if(await wide(p))errs.push('sideways scroll on the prospect page');
    await p.context().close()}
  // --- B: clutch drive
  {const p=await page(sB);console.log('clutch banner:',await has(p,'.cl-ban'));await see(p,'.cl-ban');await shot(p,'gl08-clutch-offer');
    console.log('tap targets: banner buttons',(await size(p,'.cl-ban .btn')).join(','));
    await tap(p,'[data-a=clt]');console.log('clutch cards:',(await p.$$eval('.cl-call b',x=>x.map(e=>e.textContent))).join(' | '));await see(p,'.calls');await shot(p,'gl09-clutch-cards');
    console.log('tap targets: clutch cards',(await size(p,'.cl-call')).join(','));
    for(let i=0;i<4&&await has(p,'.cl-call');i++){await tap(p,'.cl-call');if(await has(p,'.lk-d'))break}
    await see(p,'.tick');await shot(p,'gl10-clutch-after');console.log('ticker:',(await p.textContent('.tick p')).slice(0,150));
    const bt=await p.$$eval('.bth,.booth,[class*=bth]',x=>x.map(e=>e.textContent).join(' ').slice(0,200)).catch(()=>'');console.log('booth:',bt);
    if(await wide(p))errs.push('sideways scroll in the game');await p.context().close()}
  // --- C: trophy room and boosters
  {const p=await page(sC);await tap(p,'[data-a=tab][data-v=legacy]');await shot(p,'gl11-program-home');
    await tap(p,'[data-a=mnrow][data-v="legacy:trophy"]');console.log('shelves:',(await p.$$eval('.tro-shelf',x=>x.length)),'pieces:',await p.$$eval('.tro-it',x=>x.length));await shot(p,'gl12-trophy-room');
    console.log('tap targets: trophies',[...new Set(await size(p,'.tro-it'))].join(','));
    await tap(p,'.tro-it');console.log('story sheet:',await has(p,'.tro-sheet'));await shot(p,'gl13-trophy-story');
    await p.tap('.tro-shade',{position:{x:195,y:60}});await p.waitForTimeout(250);console.log('closed by tapping the gap:',!(await has(p,'.tro-sheet')));
    await tap(p,'.tro-it');await tap(p,'.tro-sheet [data-a=trx]');console.log('closed by the button:',!(await has(p,'.tro-sheet')));
    if(await wide(p))errs.push('sideways scroll in the trophy room');
    await tap(p,'[data-a=mnback]');await tap(p,'[data-a=mnrow][data-v="legacy:boost"]');await shot(p,'gl14-boosters');
    await tap(p,'[data-a=bstup][data-v=wr]');console.log('built:',(await p.textContent('.fac')).replace(/\s+/g,' ').slice(0,90));await shot(p,'gl15-boosters-built');
    console.log('tap targets: build buttons',[...new Set(await size(p,'[data-a=bstup]'))].join(','));if(await wide(p))errs.push('sideways scroll on boosters');await p.context().close()}
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
