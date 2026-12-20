// Phone walkthrough (390x844, flat 2D field) of the easier recruiting (src/js/52-recruit-ease.js): the K/P quick filter,
// a kicker's page with the specialist camp, a near-miss dealbreaker (the hint, the ways past it, the promise), and a
// locked-out prospect's late push with its odds. Tap targets 44px+, zero console errors.
// Usage: node tools/pw-recruit-ease.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/recruit-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Ease Coach',30);const S=T.S;S.opt={...(S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};
  // a kicker on the board; a 3-star with his dealbreaker 4 points out of reach (scouted); a 4-star who cut his list without us
  const K=S.pool.filter(p=>p.p==='K'&&p.cm==null&&p.st<=3).sort((a,b)=>b.st-a.st)[0];T.boardAdd(K);
  const D=S.pool.find(p=>p.st===3&&!p.tp&&p.cm==null&&!T.spec(p)&&p!==K);T.boardAdd(D);D.sc=1;D.db={k:'aca',m:T.gradeNum(S.u,'aca',D)+4};T.doOffer(D);
  const L=S.pool.find(p=>p.st===4&&!p.tp&&p.cm==null&&p!==D);T.boardAdd(L);L.ui=T.th(L)*.3;L.sg=2;L.lo=1;L.of=1;
  {const ids=Object.keys(L.ci).map(Number).sort((a,b)=>L.ci[b]-L.ci[a]).slice(0,3);for(const id in L.ci)if(!ids.includes(+id))delete L.ci[id];ids.forEach((id,i)=>L.ci[id]=T.th(L)*(.78-i*.12))}
  S.hrs=Math.max(S.hrs,30);const pre=JSON.stringify(S);
  const b=await chromium.launch();const errs=[];
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},pre);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/three|cdn|ERR_|Failed to load resource/i.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=400)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  const small=async sel=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:e.textContent.trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&(x.h<44||x.w<44)),sel);
  const sv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')));
  const open=async id=>{await p.evaluate(i=>{const e=document.querySelector(`[data-a=ropen][data-v="${i}"]`);if(e)e.scrollIntoView({block:'center'})},id);await tap(`[data-a=ropen][data-v="${id}"]`,450)};
  // ---- board: the K/P chip ----
  await tap('nav.secbar .sb-t[data-v=recruit]',500);await tap('.mn-row[data-v="recruit:board"]',450);
  ok(await has('[data-a=rspec]'),'the board has a K/P chip in the needs row');{const sm=await small('[data-a=rspec]');ok(!sm.length,'K/P chip is 44px+ '+JSON.stringify(sm))}
  ok(/Push \d+%/.test(await txt('.rlist')),'the locked-out prospect\'s row shows his late-push odds');await shot('01-board');
  await tap('[data-a=rspec]',450);ok(await has('[data-a=rspec].on'),'K/P filter on');
  {const pos=await p.$$eval('.rlist .rpos b',L=>L.map(e=>e.textContent));ok(pos.length>=8&&pos.every(x=>x==='K'||x==='P'),`the search pool lists ${pos.length} kickers and punters only`)}
  ok(/Specialist/.test(await txt('.rlist')),'rows are tagged Specialist');await shot('02-kp-search');await tap('[data-a=rspec]',350);
  // ---- the kicker: camp ----
  await tap('[data-a=rt][data-v=board]',450);await open(K.i);ok(await has('.rpas.c4 [data-a=rcamp]'),'a kicker\'s page has the Camp action next to scout, offer and visit');
  {const sm=await small('.rpas .rpa');ok(!sm.length,'four action tiles still 44px+ '+JSON.stringify(sm))}await shot('03-kicker');
  const h0=(await sv()).hrs;await tap('[data-a=rcamp]',450);{const s=await sv(),k=s.pool.find(x=>x.i===K.i);ok(k.cp===1&&k.sc>=2&&s.hrs===h0-2,'camp: 2h, full report, once')}
  ok(await has('[data-a=rcamp].on'),'the tile shows Camped');await shot('04-kicker-camped');
  // ---- offer, then pull it back (two taps) ----
  await tap('[data-a=ro]',450);ok(await has('[data-a=rpull]'),'an offered prospect shows a pull-offer tile');await tap('[data-a=rpull]',400);
  ok(/Pull offer\?/.test(await txt('.rpas')),'first tap asks to confirm');await shot('04b-pull-confirm');await tap('[data-a=rpull]',450);
  {const s=await sv(),k=s.pool.find(x=>x.i===K.i);ok(!k.of&&await has('[data-a=ro]'),'second tap pulls the offer')}
  // ---- the near-miss dealbreaker ----
  await tap('.mn-sh .mn-bk',450).catch(()=>{});if(!(await has('[data-a=rt][data-v=board]')))await tap('nav.secbar .sb-t[data-v=recruit]',450);
  if(await has('[data-a=rt][data-v=board]'))await tap('[data-a=rt][data-v=board]',450);await open(D.i);
  ok(await has('.dbh'),'his page flags the dealbreaker');ok(/4 short/.test(await txt('.dbh')),'and how far short: '+await txt('.dbh'));{const sm=await small('.dbh');ok(!sm.length,'the hint is a 44px+ tap')}
  await shot('05-dealbreaker-hint');await tap('.dbh',450);ok(await has('.dbws'),'tapping it opens the ways past it');ok(/4 short: he can still commit/.test(await txt('.mots')),'the report says he can still commit');
  await p.$eval('.dbws',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await shot('06-dealbreaker-ways');{const sm=await small('.dbp');ok(!sm.length,'promise button 44px+')}
  await tap('[data-a=rprom]',450);{const s=await sv(),d=s.pool.find(x=>x.i===D.i);ok(d.dbo===5,'promise made')}ok(!(await has('.dbh')),'with the promise his dealbreaker is cleared');
  await p.$eval('.mots',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await shot('07-dealbreaker-cleared');
  // ---- late push ----
  if(await has('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',450);if(!(await has('[data-a=rt][data-v=board]')))await tap('nav.secbar .sb-t[data-v=recruit]',450);
  if(await has('[data-a=rt][data-v=board]'))await tap('[data-a=rt][data-v=board]',450);await open(L.i);
  ok(await has('.lpc [data-a=rpush]'),'a locked-out prospect\'s page offers a late push');const od=await p.$$eval('.lpc .rpa b',L=>L.map(e=>e.textContent));ok(od.length===2&&od.every(x=>/^\d+%$/.test(x)),'both pushes show their odds: '+od.join(' / '));
  {const sm=await small('.lpc .rpa');ok(!sm.length,'push tiles 44px+')}await p.$eval('.lpc',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await shot('08-late-push');
  await tap('.lpc [data-a=rpush][data-v$=":0"]',600);{const s=await sv(),l=s.pool.find(x=>x.i===L.i);ok(l.lp===2,'the push is spent ('+(l.lo?'he did not budge':'back on his list')+')');
    if(l.lo)ok(/late push at his top 3/.test(await txt('.lpc')),'the card says the push is used for this stage');else ok(await has('.rpas [data-a=rsc]'),'back on his list: his page is workable again')}
  await shot('09-after-push');
  // ---- how it works ----
  if(await has('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',450);await tap('nav.secbar .sb-t[data-v=recruit]',450);if(await has('.mn-row[data-v="recruit:how"]')){await p.$eval('.mn-row[data-v="recruit:how"]',e=>e.scrollIntoView({block:'center'}));await tap('.mn-row[data-v="recruit:how"]',450);ok(/late push/.test(await txt('.how-l'))&&/K\/P/.test(await txt('.how-l')),'How recruiting works explains the late push, dealbreakers and specialists');await shot('10-how')}
  ok(!errs.length,'zero console errors '+JSON.stringify(errs));await b.close();console.log('recruit ease phone checks OK');
})().catch(e=>{console.error(e);process.exit(1)});
