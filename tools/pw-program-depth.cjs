// Phone walkthrough (390x844, flat 2D field) of the program-depth features: fall camp battles (hub row, pick, camp
// reveal), Team > Development and the plan on the player card, the offseason transfer portal window (talk, targets,
// pitches, three rounds), the job offer sheet (leverage, then taking a job), and the Job offers setting.
// Checks tap targets, sideways scroll and that nothing logs an error.
// Usage: node tools/pw-program-depth.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/program-depth-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');
  const sim=()=>{let n=0;while(T.S.ph!=='off'&&n++<500){if(T.S.live){T.act('fin');T.act('done')}else if(T.uGame())T.act('sim');else T.completeRound()}};
  let pre,off,car;
  for(let tries=0;tries<12;tries++){T.newDynasty('Depth Coach',[20,13,26,3,50,31][tries%6]);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};T.autoRecruit();
    const q=T.depth('QB');q[1].o=q[0].o-1;q[1].pt=Math.max(q[1].pt,q[1].o+4);const w=T.depth('WR');w[3].o=w[2].o;T.calcUR();T.cbMake();
    pre=JSON.stringify(T.S);sim();if(T.S.ptl.out.length>=2&&!T.S.off.fired)break}
  const S=T.S,L=T.offSteps();S.off.step=L.findIndex(s=>s.k==='portal');off=JSON.stringify(S);
  const bd=S.cc2.bd,j=bd.j.filter(j=>!j.st&&j.id!==S.u).sort((a,b)=>S.T[b.id].pr-S.T[a.id].pr)[0];bd.fo=0;bd.of=[j.id];S.off.offers=[j.id];S.off.step=L.findIndex(s=>s.k==='carousel');car=JSON.stringify(S);
  const b=await chromium.launch();const errs=[];let p;
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save);
    const pg=await ctx.newPage();pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await pg.goto('file://'+root+'/index.html');await pg.waitForTimeout(900);return pg};
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=380)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  const small=()=>p.evaluate(()=>[...document.querySelectorAll('[data-a^=dv],[data-a^=cb],[data-a^=pt],[data-a^=jb],.mn-bk')].map(e=>{const r=e.getBoundingClientRect();return{a:e.dataset.a,t:e.textContent.trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&x.a!=='jbx'&&(x.h<44||x.w<44)));
  const wide=()=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||[...document.querySelectorAll('#main,.psheet')].some(e=>e.scrollWidth>e.clientWidth+1));
  const chk=async tag=>{const sm=await small();ok(!sm.length,tag+': tap targets 44px+ '+JSON.stringify(sm));ok(!(await wide()),tag+': no sideways scroll')};
  const main=y=>p.evaluate(y=>{const m=document.getElementById('main');m.scrollTop=y},y);

  // ---- fall camp ----
  p=await page(pre);
  ok(await has('.mn-row[data-v="home:camp"]'),'Coach Central has a Fall camp row in the preseason');await shot('01-hub-camp-row');
  await tap('.mn-row[data-v="home:camp"]');ok((await txt('.mn-sh h1'))==='Fall camp'&&(await p.$$('.cb-c')).length>=2,'camp page lists the battles');await shot('02-camp-battles');await chk('camp');
  await tap('[data-a=cbcamp][data-v="0"]',2600);ok(await has('.cb-w')&&(await p.$$('.cb-nt li')).length===2,'camp decides: two notes and a winner');await shot('03-camp-reveal');
  const pk=await p.$('[data-a=cbpick]');ok(!!pk,'second battle can be picked by hand');await pk.tap();await p.waitForTimeout(400);await shot('04-camp-picked');
  if(await has('[data-a=cbprom]')){await tap('[data-a=cbprom]');ok(/promise/i.test(await txt('#main')),'a sore loser can be promised next year');await shot('04b-camp-promise')}
  await chk('camp settled');
  // ---- development ----
  await tap('.sb-t[data-v="team"]');ok(await has('.mn-row[data-v="team:dev"]'),'Team has a Development row');await shot('05-team-home');
  await tap('.mn-row[data-v="team:dev"]');ok((await txt('.mn-sh h1'))==='Development'&&/Succession/.test(await txt('#main')),'Development page: plans, succession, projections');await shot('06-development');await chk('development');
  await main(520);await p.waitForTimeout(200);await shot('07-development-list');
  await tap('#main .list .li.pr[data-a=pl] >> nth=-1');ok(await has('.psheet .dvc'),'player card has the Development plan');
  const fo=await p.$$('.dv-fo button');ok(fo.length>=3,'focus choices: '+fo.length);await fo[1].tap();await p.waitForTimeout(350);
  ok(await has('.dv-fo button.on:not(:first-child)'),'a focus is set from the card');await p.evaluate(()=>{document.querySelector('.psheet').scrollTop=150});await shot('08-player-plan');await chk('player card');
  await p.touchscreen.tap(195,40);await p.waitForTimeout(350);ok(!(await has('.psheet')),'the card closes by tapping the dim gap');
  await main(0);await tap('[data-a=dvauto]');ok(await has('.dv-on'),'the staff can set every plan');await shot('09-development-staff');
  // ---- settings ----
  await tap('.sb-t[data-v="legacy"]');await tap('.mn-row[data-v="legacy:set"]');ok(/Job offers/.test(await txt('#main')),'settings has Job offers');
  await p.evaluate(()=>{const b=document.querySelector('[data-a=set][data-v^="jobs:"]');b.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await shot('10-settings-jobs');
  await p.context().close();

  // ---- portal window ----
  p=await page(off);ok(/Transfer portal/.test(await txt('#main'))&&/Round 1 of 3/.test(await txt('#main')),'offseason opens on the portal step');await shot('11-portal-open');await chk('portal');
  ok(await has('[data-a=ptalk]'),'leavers are listed with a Talk button');await tap('[data-a=ptalk]',500);ok(!(await has('[data-a=ptalk]')),'one talk a year');await shot('12-portal-talk');
  for(let i=0;i<3;i++){const a=await p.$('[data-a=ptadd]:not([disabled])');if(!a)break;await a.tap();await p.waitForTimeout(300)}
  const nT=(await p.$$('.pt-t')).length;ok(nT>=2,'targets added: '+nT);await p.evaluate(()=>document.querySelector('.pt-t').scrollIntoView({block:'start'}));await p.waitForTimeout(200);await shot('13-portal-targets');await chk('portal targets');
  for(let r=0;r<3;r++){for(let i=0;i<3;i++){const c=await p.$$('.pt-t');let done=false;for(const card of c){const w=await card.$$eval('.pt-w .tag',L=>L.map(x=>x.textContent));const bt=await card.$$('.pt-p button:not([disabled])');if(!bt.length)continue;
        let pickB=bt[0];for(const x of bt){const t=await x.textContent();if(w.some(k=>t.startsWith(k))){pickB=x;break}}await pickB.tap();await p.waitForTimeout(250);done=true;break}if(!done)break}
    if(r===0){await p.evaluate(()=>document.querySelector('.pt-t').scrollIntoView({block:'start'}));await p.waitForTimeout(200);await shot('14-portal-pitched')}
    await tap('[data-a=ptnext]',600);await shot('15-portal-round'+(r+1))}
  ok(/Window closed/.test(await txt('#main'))&&!(await has('[data-a=ptnext]')),'three rounds close the window');await chk('portal closed');
  await p.evaluate(()=>{const h=[...document.querySelectorAll('#main h2')].find(x=>/Signed|Leaving/.test(x.textContent));if(h)h.scrollIntoView({block:'start'})});await p.waitForTimeout(200);await shot('16-portal-result');
  await p.context().close();

  // ---- job offer: leverage ----
  p=await page(car);ok(await has('[data-a=jbopen]'),'carousel step shows the offer');await p.evaluate(()=>document.querySelector('[data-a=jbopen]').scrollIntoView({block:'center'}));await p.waitForTimeout(200);await shot('17-carousel-offer');
  await tap('[data-a=jbopen]');ok(await has('.jb-sh')&&/Take the job/.test(await txt('.jb-sh')),'offer sheet opens');await shot('18-offer-sheet');await chk('offer sheet');
  await p.evaluate(()=>{const s=document.querySelector('.jb-sh');s.scrollTop=s.scrollHeight});await p.waitForTimeout(250);await shot('19-offer-sheet-leverage');
  await p.evaluate(()=>{document.querySelector('.jb-sh').scrollTop=0});await p.touchscreen.tap(195,30);await p.waitForTimeout(350);ok(!(await has('.jb-sh')),'the sheet closes by tapping the dim gap');
  await tap('[data-a=jbopen]');await p.evaluate(()=>document.querySelector('[data-a=jbx].btn').scrollIntoView());await tap('[data-a=jbx].btn');ok(!(await has('.jb-sh')),'and by its Close button');
  await tap('[data-a=jbopen]');await p.evaluate(()=>document.querySelector('[data-a=jblev]').scrollIntoView({block:'center'}));await tap('[data-a=jblev]',500);
  ok(!(await has('.jb-sh'))&&!(await has('[data-a=jbopen]')),'leverage: the offer is gone and you stay');await shot('20-leverage-done');
  await tap('[data-a=stay]',900);ok(await has('.mn-row[data-v="home:game"]'),'stayed: next season starts');await p.context().close();

  // ---- job offer: take it ----
  p=await page(car);const oldN=await txt('.top .nm');await tap('[data-a=jbopen]');await tap('.jb-sh [data-a=job]',1200);
  const newN=await txt('.top .nm');ok(newN&&newN!==oldN,`moved from ${oldN} to ${newN}`);await shot('21-new-school');
  await tap('.sb-t[data-v="team"]');await tap('.mn-row[data-v="team:ros"]');ok((await p.$$('.rrow')).length>10,'the new roster is there');await shot('22-new-roster');
  await tap('.mn-bk');await tap('.mn-row[data-v="team:dep"]');ok((await p.$$('.drow')).length>0,'depth chart works');
  await tap('.sb-t[data-v="legacy"]');await tap('.mn-row[data-v="legacy:coach"]');await shot('23-coach-kept');
  await tap('.sb-t[data-v="home"]');await tap('.cta [data-a=sim],.cta [data-a=adv]',900);ok(!(await has('.psheet.jb-sh')),'first week at the new school plays');await shot('24-new-school-week1');
  await p.context().close();
  ok(!errs.length,'no console errors '+errs.join(' | '));await b.close();console.log('PROGRAM DEPTH OK')})().catch(e=>{console.error(e);process.exit(1)});
