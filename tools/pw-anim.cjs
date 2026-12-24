// 3D game-day animation check: stages plays (runs, passes, kicks) in a live 3D game at phone size, captures frame
// sequences of each and measures frame time.
// Usage: node tools/pw-anim.cjs <three.min.js> [shot-dir] [html]
//   three.min.js  a local copy of three.js r158 (the CDN is often blocked in sandboxes); skips cleanly when missing
//   shot-dir      where the frames go (default: none, no screenshots)
//   html          page to load (default index.html; pass an older build to compare before/after)
// Frames are stepped by hand (the page's own loop is paused) so every run samples the same moments; frame time is
// measured afterwards with the real loop. Asserts zero console errors.
// Env: ANIM_ONLY=run-in,punt limits the frame sequences to those plays; ANIM_NOTIME=1 skips the frame-time runs.
const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),THREE_JS=process.argv[2],out=process.argv[3]?path.resolve(process.argv[3])+'/':null,html=path.resolve(process.argv[4]||root+'/index.html');
if(!THREE_JS||!fs.existsSync(THREE_JS)){console.log('pw-anim: no local three.js given (or file missing), skipping');process.exit(0)}
let chromium;try{({chromium}=require('playwright'))}catch(e){console.log('pw-anim: playwright not installed, skipping');process.exit(0)}
if(out)fs.mkdirSync(out,{recursive:true});
const PLAYS=[
  {n:'run-in',pd:{k:'run',oc:'ri',dc:'bl',y:5}},
  {n:'run-out-big',pd:{k:'run',oc:'ro',dc:'cv',y:24}},
  {n:'run-td',pd:{k:'run',oc:'ri',dc:'bz',y:0,td:1}},
  {n:'pass-short',pd:{k:'pass',oc:'ps',dc:'cv',y:8}},
  {n:'pass-deep',pd:{k:'pass',oc:'pd',dc:'bl',y:31}},
  {n:'pass-inc',pd:{k:'pass',oc:'pd',dc:'cv',y:0,inc:true}},
  {n:'sack',pd:{k:'sack',oc:'pd',dc:'bz',y:-7}},
  {n:'int',pd:{k:'int',oc:'pd',dc:'cv',y:0,air:18}},
  {n:'punt',pd:{k:'punt',oc:'punt',y:0,punt:42}},
  {n:'fg',pd:{k:'fg',oc:'fg',y:0,good:true}},
  {n:'kickoff',pd:{k:'ko',y:0}}];
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');
  T.newDynasty('Anim Coach',12);while(!T.uGame())T.completeRound();T.S.opt.gfx='high';T.S.opt.gfxSet=1;T.S.opt.skipIntro=1;T.S.opt.rpl='o';if(T.S.rw)T.S.rw.auto=1;
  // a fixed, clearly different opponent (navy against the user's crimson) so every run's frames compare
  {const S=T.S,u=S.u,opp=(S.T.find(t=>t.n==='Penn State')||S.T.find(t=>t.id!==u)).id;const g=T.newGame(u,opp);S.live=g;g.pos=u;g.ytg=62;g.down=1;g.dist=10;g.q=1;g.t=700;g.lk=null}
  const save=JSON.stringify(T.S),three=fs.readFileSync(THREE_JS,'utf8');
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({status:200,headers:{'content-type':'text/javascript','access-control-allow-origin':'*'},body:three}));
  await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-v1',s);localStorage.setItem('saturday-dynasty-gfx','0');
    if(!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))},save);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+html);await p.waitForTimeout(800);if(await p.$('.intro'))await p.tap('.intro');
  let ok=false;for(let i=0;i<60&&!ok;i++){await p.waitForTimeout(250);ok=await p.evaluate(()=>!!(window.__G3&&__G3.R&&__G3.P&&document.querySelector('#g3h canvas')))}
  if(!ok){console.log('pw-anim: 3D view did not come up',errs.slice(0,3));await b.close();process.exit(1)}
  console.log('3D up, skinned players:',await p.evaluate(()=>!!__G3.P.skin));
  await p.evaluate(()=>{const h=document.getElementById('g3h');h.scrollIntoView({block:'center'});__G3.noAdapt=1});
  // a play description like g3Describe makes, from the live game state
  const stage=async(pd,manual)=>p.evaluate(([pd,manual])=>{const g=__G3.dbg.live(),u=window.__G3.u,o=g.pos,d=g.h===o?g.a:g.h,dir=o===u?1:-1,x0=dir*(50-g.ytg);
    const P=Object.assign({o,d,dir,x0,ytg:g.ytg,down:g.down,home:o===__G3.home,lab:pd.k,tx:'',free:1,seed:12345},pd);
    if(P.k==='punt'){P.x1=x0+dir*pd.punt;P.tb=false}if(P.k==='fg'){P.ytg=18;P.x0=dir*32;P.dist=35}if(P.k==='ko'){P.x0=dir*-15;P.ytg=65;P.x1=dir*45}
    P.xn=P.x0+dir*(P.y||0);if(P.k==='int')P.xn=P.x0+dir*P.air;
    if(manual)__G3.pause=1;__G3.dbg.place();__G3.dbg.frame(.016);__G3.dbg.play(P);if(!manual){__G3.pause=0;__G3.last=0;__G3.raf=0;window.__G3.idle0=performance.now()}
    const A=__G3.anim;return{T:A.T,rate:A.rate}},[pd,manual]);
  const clip=await p.evaluate(()=>{const r=document.getElementById('g3h').getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}});
  // 1) frame sequences
  const only=process.env.ANIM_ONLY?process.env.ANIM_ONLY.split(','):null;
  if(out){for(const pl of PLAYS.filter(x=>!only||only.includes(x.n))){const info=await stage(pl.pd,1),real=info.T/info.rate,N=8;let t=0;
      for(let f=0;f<N;f++){const at=real*(f+.5)/N;await p.evaluate(dt=>{let s=dt;while(s>1e-6){const h=Math.min(1/60,s);__G3.dbg.frame(h);s-=h}},at-t);t=at;
        await p.screenshot({path:out+pl.n+'-'+f+'.png',clip})}
      await p.evaluate(()=>{__G3.dbg.end();__G3.pause=0})}
    console.log('frames written to',out)}
  // 2) frame time with the real loop: a run, a pass and a punt, average ms per drawn frame
  await p.evaluate(()=>{__G3.pause=0});const ft=[];
  for(const pl of process.env.ANIM_NOTIME?[]:[PLAYS[1],PLAYS[4],PLAYS[8]]){await stage(pl.pd,0);await p.evaluate(()=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));/* wakes the page loop (g3Wake) */
    const r=await p.evaluate(()=>new Promise(res=>{const f0=__G3.frames,t0=performance.now();let cpu=0,n=0;const tick=()=>{cpu+=__G3.stat.cpu||0;n++;if(!__G3.anim||performance.now()-t0>6000){res({frames:__G3.frames-f0,ms:performance.now()-t0,cpu:cpu/n})}else requestAnimationFrame(tick)};requestAnimationFrame(tick)}));
    ft.push({play:pl.n,frames:r.frames,msPerFrame:+(r.ms/Math.max(1,r.frames)).toFixed(1),cpuMs:+r.cpu.toFixed(1)})}
  console.log('frame time',JSON.stringify(ft));
  const st=await p.evaluate(()=>__G3.stat);console.log('stat',JSON.stringify(st));
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
