// Phone walkthrough (390x844, 2d) of the one program fund, the staff tree and power & politics: Program home, Budget &
// facilities, Staff (a position coach's sheet, the candidate pool, a hire, a promotion), Power (a request, a demand
// answered), the Coach Central card for a demand, School & AD. Checks tap targets, sideways scroll, sheet close and
// console errors. Uses the user's save if it is at the scratchpad path (never copied into the repo), else a staged one.
// Usage: node tools/pw-power.cjs [screenshot-dir] [usersave.json]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
const usp=process.argv[3]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {boot,playSeasons}=await import(root+'/tools/lib-seeded.mjs');const html=fs.readFileSync(root+'/index.html','utf8');
  const b0=boot(html,17,{requestAnimationFrame:()=>0}),T=b0.T;
  if(fs.existsSync(usp)){T.S=T.upgradeSave(JSON.parse(fs.readFileSync(usp,'utf8')));console.log('using the user save:',T.S.yr,T.S.ph)}
  else{T.newDynasty('Power Coach',14);playSeasons(T,2);let n=0;while(!T.uGame()&&n++<20)T.completeRound();console.log('staged save:',T.S.yr,T.S.ph)}
  const S=T.S;S.opt={...(S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};S.pol.pc=Math.max(S.pol.pc,60);S.pol.dem=null;
  // a demand waiting, so the hub card and the answer show
  T.polDem('aca');const save=JSON.stringify(S);
  const b=await chromium.launch();const errs=[];let k=0;const shot=async(p,n)=>{if(out)await p.screenshot({path:out+String(++k).padStart(2,'0')+'-'+n+'.png'})};
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s);if(!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))},save);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  const has=async s=>!!(await p.$(s));const tap=async s=>{await p.tap(s);await p.waitForTimeout(280)};
  const size=async s=>p.$$eval(s,els=>els.filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))}));
  const small=async(s,n)=>{const z=(await size(s)).filter(v=>v<44);if(z.length)errs.push(`${n}: ${z.length} tap targets under 44px (${z.slice(0,4).join(',')})`);return z.length};
  const wide=async n=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1))errs.push('sideways scroll: '+n)};
  const text=async s=>(await p.textContent(s).catch(()=>'')||'').replace(/\s+/g,' ').trim();
  const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};
  // Coach Central: the demand card
  ok(/president/i.test(await text('.mn-fc')),'Coach Central shows the waiting demand');await shot(p,'hub-demand');
  // Program home
  await tap('[data-a=tab][data-v=legacy]');await shot(p,'program-home');
  ok(await has('[data-a=mnrow][data-v="legacy:power"]')&&await has('[data-a=mnrow][data-v="legacy:boost"]'),'Program menu: Power & politics and Budget & facilities rows');
  ok(!/booster fund/i.test(await text('#main')),'no separate booster fund in the Program menu');await small('.mn-row','program rows');await wide('program home');
  // Budget & facilities
  await tap('[data-a=mnrow][data-v="legacy:boost"]');await shot(p,'budget-top');ok(/Program fund/.test(await text('#main'))&&/Ledger/.test(await text('#main')),'Budget & facilities: one fund, a ledger');
  await p.evaluate(()=>{const e=document.querySelector('.fac-l');if(e)e.scrollIntoView()});await shot(p,'budget-facilities');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/Ledger/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'budget-ledger');
  await small('.fac .btn','build buttons');await wide('budget');await tap('[data-a=mnback]');
  // Staff
  await tap('[data-a=mnrow][data-v="legacy:staff"]');await shot(p,'staff-top');const rows=await p.$$eval('.tb-row',x=>x.length);ok(rows>=14,'Staff: you, two coordinators, seven position coaches, four front office ('+rows+' rows)');
  await small('.tb-row','staff rows');await wide('staff');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/Front office/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'staff-front-office');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/What your staff adds/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'staff-effects');
  await tap('.tb-row[data-v=qb]');ok(await has('.tb-sheet'),'a position coach opens his sheet');await shot(p,'staff-qb-sheet');await small('.tb-sheet .btn','sheet buttons');
  ok(await has('.psheet .sh-x, .psheet [data-a=tbx]'),'the sheet has a close button');
  await p.tap('.shade',{position:{x:195,y:40}});await p.waitForTimeout(250);ok(!(await has('.tb-sheet')),'tapping the dim gap closes it');
  await tap('.tb-row[data-v=sc]');await p.evaluate(()=>{const e=document.querySelector('.tb-sheet');if(e)e.scrollTop=400});await shot(p,'staff-sc-sheet');await tap('.tb-sheet [data-a=tbx]');
  // the pool and a hire
  await tap('[data-a=tbpool]');ok(await has('.tb-cand'),'the candidate pool opens');await shot(p,'staff-pool');await small('.tb-chips button','pool chips');await small('.tb-cand .btn','hire buttons');
  await tap('.tb-chips button[data-v=ol]');await shot(p,'staff-pool-ol');
  const before=await text('.tb-row[data-v=ol] b');const hb=await p.$('.tb-cand .btn.pri');if(hb){await hb.tap();await p.waitForTimeout(350)}
  const after=await text('.tb-row[data-v=ol] b');ok(hb&&after&&after!==before,`hired a new OL coach (${before} -> ${after})`);await shot(p,'staff-after-hire');await wide('staff after hire');
  // fire a coordinator (two taps), then promote a position coach into the open chair
  await tap('.tb-row[data-v=dc]');await tap('.tb-sheet [data-a=tbcofire]');await shot(p,'staff-fire-confirm');await tap('.tb-sheet [data-a=tbcofire]');
  ok(await has('.tb-sheet')&&/chair open/i.test(await text('.tb-sheet')),'the DC chair is open after letting him go, and the sheet offers promotions');
  await shot(p,'staff-dc-open');const pr=await p.$('.tb-sheet [data-a=tbprom]');if(pr){await pr.tap();await p.waitForTimeout(350)}
  ok(!/Chair open/.test(await text('.tb-row[data-v=dc]')),'a position coach was promoted to DC');await shot(p,'staff-after-promote');
  if(await has('.tb-sheet'))await tap('.tb-sheet [data-a=tbx]');await tap('[data-a=mnback]');
  // Power
  await tap('[data-a=mnrow][data-v="legacy:power"]');await shot(p,'power-top');ok(/Power/.test(await text('#main'))&&/University president/.test(await text('#main')),'Power page: the people who run the school');
  await small('.pol-dem .btn','demand buttons');await tap('.pol-dem [data-a=poldem][data-v="0"]');ok(!(await has('.pol-dem')),'the demand is answered');await shot(p,'power-answered');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/The people/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'power-people');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/Requests/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'power-requests');
  const ask=await p.$('.pol-req .btn.pri');if(ask){await ask.tap();await p.waitForTimeout(350)}ok(!!ask&&/Asked this season/.test(await text('#main')),'a request was made');await shot(p,'power-after-request');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/Power moves/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'power-moves');
  await small('.pol-req .btn','request buttons');await wide('power');await tap('[data-a=mnback]');
  // School & AD
  await tap('[data-a=mnrow][data-v="legacy:school"]');await shot(p,'school-ad');ok(/Program fund/.test(await text('#main')),'School & AD links to the one fund');await wide('school');
  console.log('ERRORS',errs.length,errs);await b.close();process.exit(errs.length?1:0)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
