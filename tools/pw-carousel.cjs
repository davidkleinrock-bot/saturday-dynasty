// Phone pass (390x844) for the coaching carousel: the "bigger school is calling" hub card and the live board.
// Usage: node tools/pw-carousel.cjs [screenshot-dir]   (needs playwright; uses the flat field, S.opt.gfx='2d')
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/carousel-shots')+'/';
(async()=>{fs.mkdirSync(out,{recursive:true});
  let seed=71;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const {T}=await import(root+'/tools/smoke.mjs');
  // Save 1: an overachieving coach with a call waiting on the hub. Save 2: a fired coach at the carousel step.
  let sack=0;T.on('preEndSeason',()=>{if(sack){T.S.coach.sec=-60;T.S.coach.ten=3}}); // force the AD's hand for the fired-coach pass
  let call=null;for(let k=0;k<12&&!call;k++){T.newDynasty('Dana Whitlow',44+k);T.S.opt.gfx='2d';T.S.opt.gfxSet=1;if(T.S.rw)T.S.rw.auto=1;for(const p of T.S.ros)p.o=Math.min(97,p.o+18);T.calcUR();
    let g=0;while(T.S.ph==='reg'&&g++<40){const I=T.S.cc2.int;if(I&&I.s.some(s=>s.st==='p')&&T.uGame()){call=JSON.stringify(T.S);break}if(T.uGame())T.act('sim');else T.completeRound()}}
  if(!call)throw new Error('no interest call in 12 tries');
  const mk=fired=>{T.S=T.upgradeSave(JSON.parse(call));let g=0;while(T.S.ph!=='off'&&g++<60){sack=fired;if(T.uGame())T.act('sim');else T.completeRound()}
    while(T.S.off.step<T.offSteps().length-1)T.act('next');return JSON.stringify(T.S)};
  const stay=mk(0),fired=mk(1);sack=0;if(!JSON.parse(fired).off.fired)throw new Error('fired save is not fired');
  const b=await chromium.launch();const errs=[];
  const open=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!sessionStorage.getItem('cc-seeded')){sessionStorage.setItem('cc-seeded','1');localStorage.setItem('saturday-dynasty-v1',s)}},save);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);return p};
  const small=async(p,sel)=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return{t:e.textContent.trim().slice(0,18),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.h<44||x.w<44),sel);
  const full=async(p,n)=>{await p.screenshot({path:out+n+'.png'});await p.screenshot({path:out+n+'-full.png',fullPage:true})};
  const toEl=async(p,sel)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'center'})},sel);await p.waitForTimeout(250)};
  let bad=[];
  // --- hub card ---
  let p=await open(call);if(!(await p.$('.mn-row.mhot[data-v="home:report"]')))errs.push('Coach Central does not flag the call on the Weekly report row');await p.tap('.mn-row[data-v="home:report"]');await p.waitForTimeout(400);await toEl(p,'.cc-call'); // the call sits on Coach Central > Weekly report
  await full(p,'01-interest-card');bad=bad.concat(await small(p,'.cc-call .btn'));
  console.log('card text:',(await p.textContent('.cc-call')).replace(/\s+/g,' ').slice(0,220));
  const sec0=await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).coach.sec);
  await p.tap('.cc-call [data-v$=":l"]');await p.waitForTimeout(400);await toEl(p,'.cc-wait');await full(p,'02-listening');
  const sec1=await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).coach.sec);console.log('security',sec0,'->',sec1);if(sec1!==sec0-3)errs.push('listen did not cost 3 security');
  // the default sim loop with a call on the hub: taps from one hub to the next
  await p.close();p=await open(call);let taps=0;await p.tap('[data-a=sim]');taps++;await p.waitForTimeout(500);
  for(let i=0;i<12;i++){if(await p.$('[data-a=sim]')||await p.$('[data-a=adv]'))break;const nxt=await p.$('.fl-ft .btn.pri')||await p.$('.btn.pri');if(!nxt)break;await nxt.tap();taps++;await p.waitForTimeout(450)}
  console.log('taps for a simmed week with a call waiting:',taps,'· call still flagged:',!!(await p.$('.mn-row.mhot[data-v="home:report"]')));if(taps>6)errs.push('sim loop took '+taps+' taps');await p.close();
  // --- live board, coach who can stay ---
  p=await open(stay);await full(p,'03-board-day1');bad=bad.concat(await small(p,'#main .btn'));
  console.log('day 1 offers:',await p.$$eval('[data-a=job]',e=>e.length),'· jobs:',await p.$$eval('.cc-j',e=>e.length));
  for(let d=2;d<=4;d++){await toEl(p,'[data-a=ccday]');if(d>2)await p.screenshot({path:out+'0'+(d+1)+'b-board-list.png'});await p.tap('[data-a=ccday]');await p.waitForTimeout(400);await p.evaluate(()=>document.getElementById('main').scrollTop=0);await full(p,'0'+(d+2)+'-board-'+(d<4?'day'+d:'closed'));
    console.log(d<4?'day '+d:'closed',await p.textContent('.cc-day'),'· offers',await p.$$eval('[data-a=job]',e=>e.length));bad=bad.concat(await small(p,'#main .btn'))}
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  await p.tap('[data-a=stay]');await p.waitForTimeout(600);await full(p,'07-next-season-hub');console.log('feed:',(await p.$$eval('.feed li',e=>e.map(x=>x.textContent))).slice(0,3).join(' | '));await p.close();
  // --- live board, fired coach ---
  p=await open(fired);await full(p,'08-fired-day1');for(let d=0;d<3;d++){await toEl(p,'[data-a=ccday]');await p.tap('[data-a=ccday]');await p.waitForTimeout(350)}
  await p.evaluate(()=>document.getElementById('main').scrollTop=0);await full(p,'09-fired-closed');const left=await p.$$eval('[data-a=job]',e=>e.length);console.log('fired coach offers after the last day:',left);if(left<1)errs.push('fired coach has no offer');
  bad=bad.concat(await small(p,'#main .btn'));await p.tap('[data-a=job]');await p.waitForTimeout(600);await full(p,'10-new-job-hub');await p.close();
  console.log('tap targets under 44px:',JSON.stringify(bad));if(bad.length)errs.push('small tap targets');
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
