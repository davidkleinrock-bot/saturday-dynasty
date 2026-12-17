// Phone walkthrough (390x844, flat 2D field) of the three game ideas: the weekly scouting report and gameplan on
// Coach Central > Game week (pick a key, the weekly loop still simmed in a few taps, the result in the Weekly report),
// Senior Day in the last home game's intro (walk-out, card, skip), and pro draft night in the offseason (pitch to stay,
// the pick-card show, skip, results, departures) plus the Pro pipeline line on the Recruiting hub. Zero console errors.
// Usage: node tools/pw-ideas.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/ideas-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Ideas Coach',14);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:0};T.autoRecruit();
  const sim=()=>{if(T.S.live){T.act('fin');T.act('done')}else if(T.uGame())T.act('sim');else T.completeRound()};
  while(!T.uGame())T.completeRound();
  const week=JSON.stringify(T.S);
  // the last home game of the regular season
  const lastHome=()=>{const S=T.S,gm=T.uGame();if(!gm||S.ph!=='reg'||gm.h!==S.u)return false;for(let i=S.wk+1;i<S.sch.length;i++)if(S.sch[i].some(x=>x.h===S.u))return false;return true};
  let n=0;while(!lastHome()&&n++<60)sim();const senior=JSON.stringify(T.S);
  n=0;while(T.S.ph!=='off'&&n++<500)sim();const steps=T.offSteps(),di=steps.findIndex(s=>s.k==='draft');ok(di>=0,'offseason has Draft night');
  if(!T.S.dr.cur.dec.length){const p=T.S.ros.filter(x=>x.y===4).sort((a,b)=>b.o-a.o)[0];T.S.dr.cur={y:T.S.yr,dec:[{i:p.i,n:p.f+' '+p.l,p:p.p,o:p.o,ch:.45,st:0}],done:0}} // stage one early entrant for the screenshots
  T.S.off.step=di;const draft=JSON.stringify(T.S);
  const b=await chromium.launch();const errs=[];
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);return p};
  let p=await page(week);
  const shot=async nm=>{await p.screenshot({path:out+nm+'.png'})};const tap=async(sel,w=380)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  const small=async sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:e.textContent.trim().slice(0,16),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&(x.h<44||x.w<44)),sel);
  const into=async sel=>{await p.$eval(sel,e=>e.scrollIntoView({block:'start'}));await p.waitForTimeout(250)};
  // ---- 1. scouting report and gameplan ----
  await tap('.mn-row[data-v="home:game"]',450);ok(await has('.card.gp'),'Game week shows the scouting report');await shot('01-gameweek');
  await into('.card.gp');await shot('02-scouting');
  ok((await p.$$('.gp-u')).length===8,'their best players by unit');ok((await p.$$('.gp-t')).length===3,'three tendencies');
  ok((await p.$$('.gp-o')).length===3,'three keys, each with a plan');ok(/Auto pick/.test(await txt('.gp-o.on')),'Key 1 is the staff pick until you choose');
  await into('.gp .ht-opts');await shot('03-keys');
  {const sm=await small('.gp-o');ok(!sm.length,'plan buttons 44px+ '+JSON.stringify(sm))}
  await tap('.gp-o:nth-child(2)',450);ok(/Your plan/.test(await txt('.gp-o.on'))&&(await p.$$eval('.gp-o',L=>L.findIndex(x=>x.classList.contains('on'))))===1,'tapping Key 2 makes it your plan');
  await into('.gp .ht-opts');await shot('04-picked');
  // the weekly loop: back home, sim, done
  await tap('nav.secbar .sb-t[data-v=home]',400);const wk0=await txt('header.top .phc');let taps=1;await tap('.mn-foot .cta [data-a=sim],.mn-foot .cta [data-a=adv]',900);taps++;
  for(let i=0;i<3&&!(await has('#main .mn-fc'));i++){const x=await p.$('.shx,[data-a=shx],[data-a=gdx]');if(!x)break;await x.tap();taps++;await p.waitForTimeout(400)}
  if(await has('.mn-foot .cta [data-a=adv]')){await tap('.mn-foot .cta [data-a=adv]',900);taps++}
  ok((await txt('header.top .phc'))!==wk0&&taps<=6,`week simmed in ${taps} taps`);
  await tap('.mn-row[data-v="home:report"]',450);ok(/Plan (worked|fell short)/.test(await txt('#main')),'the Weekly report says how the plan went: '+(await txt('.gp-res b')));await shot('05-report');
  await tap('.mn-sh .mn-bk');await tap('.mn-row[data-v="home:game"]',450);if(await has('.card.gp')){await into('.card.gp');await shot('06-next-week')}
  // ---- 2. Senior Day ----
  p=await page(senior);await tap('.mn-foot .cta [data-a=play]',700);ok(await has('.intro .sdy'),'the last home game opens with Senior Day');await shot('07-senior-walk');
  await p.waitForTimeout(2900);await shot('08-senior-card');ok((await p.$$('.sd-p')).length>=3,'seniors walk out with career lines');
  ok(/in their time here/.test(await txt('.sd-c')),'then the short card');
  await p.waitForTimeout(2600);await shot('09-intro-after');
  await tap('.intro',600);ok(!(await has('.intro')),'one tap skips the intro');await shot('10-game');
  // ---- 3. draft night ----
  p=await page(draft);ok(/Draft night/.test(await txt('#main')),'Draft night step');await shot('11-declared');
  {const sm=await small('.dr-dec .btn,#main .btn.go');ok(!sm.length,'pitch and draft buttons 44px+ '+JSON.stringify(sm))}
  if(await has('[data-a=drpitch]')){await tap('[data-a=drpitch]',500);ok(/Staying|Declared/.test(await txt('.dr-dec')),'the pitch has an answer: '+(await txt('.dr-dec .tag')));await shot('12-pitched')}
  await tap('[data-a=drgo]',600);
  if(await has('.dr-card')){await shot('13-pick-card');ok(/select/.test(await txt('.dr-club')),'a pick card: '+(await txt('.dr-club'))+' '+(await txt('.dr-nm')));
    {const sm=await small('.dr-acts .btn');ok(!sm.length,'show buttons 44px+ '+JSON.stringify(sm))}
    if(await has('[data-a=drnext]')){await tap('[data-a=drnext]',600);await shot('14-pick-card-2')}
    if(await has('[data-a=drskip]'))await tap('[data-a=drskip]',500)}
  ok(/had \d+ players? drafted/.test(await txt('.dr-tot')),'totals: '+(await txt('.dr-tl')));await shot('15-results');
  await p.evaluate(()=>document.getElementById('main').scrollTo(0,99999));await p.waitForTimeout(300);await shot('16-results-end');
  await tap('#main [data-a=next]',600);ok(/leaving/.test(await txt('#main h1')),'Next goes to Departures');await shot('17-departures');
  // walk the offseason into the new season and look at the Recruiting hub
  for(let i=0;i<12&&await has('#main [data-a=next]');i++)await tap('#main [data-a=next]',350);if(await has('#main [data-a=stay]'))await tap('#main [data-a=stay]',700);
  await tap('nav.secbar .sb-t[data-v=recruit]',500);const pipe=await p.$$eval('.mn-fs',L=>L.findIndex(x=>/Pro pipeline/.test(x.textContent)));ok(pipe>=0,'the Recruiting hub carries the Pro pipeline');
  await p.$eval(`.mn-dots button:nth-child(${pipe+1})`,e=>e.click()).catch(()=>{});await p.waitForTimeout(500);await shot('18-recruit-pipeline');
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
