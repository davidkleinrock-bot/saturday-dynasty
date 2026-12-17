// Phone walkthrough (390x844, flat 2D field) of roster control and the schedule builder: the player page Manage block
// (start him, release with its confirmation), Team > Manage roster with a multi-select release, Coach Central >
// Schedule > Edit schedule in the preseason (home/away, a new opponent, moving a game to an open date, undo), the
// offseason schedule step, tap target sizes, and the weekly sim loop afterwards. Zero console errors.
// Usage: node tools/pw-roster-schedule.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/roster-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Roster Coach',24);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};T.autoRecruit();
  const pre=JSON.stringify(T.S);
  let n=0;while(T.S.ph!=='off'&&n++<500){if(T.S.live){T.act('fin');T.act('done')}else if(T.uGame())T.act('sim');else T.completeRound()}
  T.S.off.step=0;const off=JSON.stringify(T.S);
  const b=await chromium.launch();const errs=[];
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);return p};
  let p=await page(pre);
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=380)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  const small=async()=>p.evaluate(()=>[...document.querySelectorAll('.rmb,.rmli,button.sbr,.sbop:not([disabled]),.sbha button,.rmact .btn,.rmcut,.sbent .btn,.mn-bk')].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:e.textContent.trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&(x.h<44||x.w<44)));
  // ---- schedule builder, preseason ----
  ok(await has('.mn-row[data-v="home:sched"] .mn-rt'),'Coach Central Schedule row is tagged Edit in the preseason');
  await tap('.mn-row[data-v="home:sched"]');ok(await has('.sbent [data-a=sbgo]'),'Schedule page offers Edit schedule');await shot('01-schedule');
  await tap('.sbent [data-a=sbgo]');ok((await txt('.mn-sh h1'))==='Edit schedule','builder is its own sub page');await shot('02-builder');
  {const sm=await small();ok(!sm.length,'builder tap targets 44px+ '+JSON.stringify(sm))}
  const nc=await p.$$eval('button.sbr:not(.sbo)',L=>L.map(x=>x.dataset.v));ok(nc.length>=3,'non-conference games are editable: weeks '+nc.join(','));
  ok((await p.$$('.sbr.sbl')).length>=8,'conference and rivalry games show locked');
  await tap(`button.sbr[data-v="${nc[0]}"]`);ok(await has('.sbwh')&&await has('.sbop[data-a=sbpick]'),'week page: matchup card and opponent list');await shot('03-week');
  const ha0=await txt('.sbwh .sbwn');await tap('.sbha button:not(.on)');const ha1=await txt('.sbwh .sbwn');ok(ha0!==ha1&&/^(vs|@)/.test(ha1),`home/away switched (${ha0} -> ${ha1})`);
  {const sm=await small();ok(!sm.length,'week page tap targets 44px+ '+JSON.stringify(sm))}
  await tap('.chips .chip:nth-child(3)');await shot('04-week-filter');await tap('.chips .chip:nth-child(1)');
  const pick=await p.$eval('.sbop[data-a=sbpick]',e=>[e.dataset.v,e.querySelector('.t').textContent]);await tap(`.sbop[data-a=sbpick][data-v="${pick[0]}"]`,500);
  ok(!(await has('.sbwh'))&&(await txt(`button.sbr[data-v="${nc[0]}"] .t`)).includes(pick[1].replace(/^#\d+ /,'').trim()),'picked '+pick[1]+' for that week');await shot('05-after-pick');
  ok(await has('[data-a=sbundo]'),'undo offered');
  const opn=await p.$$eval('button.sbr.sbo',L=>L.map(x=>x.dataset.v));
  if(opn.length){await tap(`button.sbr.sbo[data-v="${opn[0]}"]`);await shot('06-open-date');const mv=await p.$('.sbop[data-a=sbmove]');
    if(mv){await mv.tap();await p.waitForTimeout(500);ok(!(await has(`button.sbr.sbo[data-v="${opn[0]}"]`)),'moved a game into the open date')}else{console.log('note: no game can move into week '+opn[0]);await tap('.mn-sh .mn-bk')}}
  await tap('.mn-sh .mn-bk');ok((await txt('.mn-sh h1'))==='Schedule','Back returns to the Schedule page');
  // ---- player page ----
  await tap('nav.secbar .sb-t[data-v=team]',450);ok(await has('.mn-row[data-v="team:man"]'),'Team home has Manage roster');await shot('07-team-home');
  await tap('.mn-row[data-v="team:dep"]');{const D=await p.$$('.drow .dnm');await D[D.length-1].tap();await p.waitForTimeout(400)}ok(await has('.psheet .rmc'),'player page has the Manage block');
  await p.$eval('.psheet .rmc',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(200);await shot('08-player-manage');
  {const sm=await small();ok(!sm.length,'player Manage tap targets 44px+ '+JSON.stringify(sm))}
  const nm=await p.$eval('.psheet .pnm',e=>e.innerText.replace(/\s+/g,' ').trim());await tap('.psheet [data-a=rmdep][data-v$=":top"]',450);
  ok((await txt('.drow .dnm .t')).toLowerCase().includes(nm.split(' ').pop().toLowerCase()),'Start him: '+nm+' is now first on the depth chart');
  if(!(await has('.psheet')))await tap('.drow .dnm');
  await p.$eval('.psheet .rmcut',e=>e.scrollIntoView({block:'center'}));await tap('.psheet .rmcut',450);ok(await has('.rmcf'),'release asks for confirmation');await shot('09-release-confirm');
  {const sm=await small();ok(!sm.length,'confirmation tap targets 44px+ '+JSON.stringify(sm))}
  await tap('.rmcf .rmact .btn:first-child');ok(!(await has('.rmcf')),'Keep him closes the confirmation');
  // ---- Manage roster: multi-select release ----
  await tap('.mn-sh .mn-bk');await tap('.mn-row[data-v="team:man"]',450);ok((await txt('.mn-sh h1'))==='Manage roster','Manage roster page');await shot('10-manage');
  const n0=+(await txt('.rmhd .stats3 div:first-child b'));for(const k of [0,1]){const G=await p.$$('#main .rmph + .list');const R=await G[k].$$('.rmli');await R[R.length-1].tap();await p.waitForTimeout(250)}ok((await txt('.rmbar b'))==='2','two selected');await shot('11-manage-selected');
  {const sm=await small();ok(!sm.length,'Manage roster tap targets 44px+ '+JSON.stringify(sm))}
  await tap('.rmbar [data-a=rmmany]');ok(await has('.rmcf'),'confirm two releases');await shot('12-manage-confirm');
  const blocked=await has('.rmcf .rmblk');if(!blocked){await tap('.rmcf [data-a=rmyes]',500);ok(+(await txt('.rmhd .stats3 div:first-child b'))===n0-2,'two players released')}else{console.log('note: blocked:',await txt('.rmblk'));await tap('.rmcf [data-a=rmno]')}
  await shot('13-manage-after');
  // ---- weekly loop still short ----
  await tap('nav.secbar .sb-t[data-v=home]',400);const wk0=await txt('header.top .phc');let taps=1;await tap('.mn-foot .cta [data-a=sim],.mn-foot .cta [data-a=adv]',900);taps++;
  for(let i=0;i<3&&!(await has('#main .mn-fc'));i++){const x=await p.$('.shx,[data-a=shx],[data-a=gdx]');if(!x)break;await x.tap();taps++;await p.waitForTimeout(400)}
  if(await has('.mn-foot .cta [data-a=adv]')){await tap('.mn-foot .cta [data-a=adv]',900);taps++}
  ok((await txt('header.top .phc'))!==wk0&&taps<=6,`week simmed in ${taps} taps`);
  await tap('.mn-row[data-v="home:sched"]');ok(!(await has('.sbent [data-a=sbgo]'))&&await has('.sbnote'),'after kickoff the schedule is locked');await shot('14-locked');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,'no sideways scroll');
  // ---- offseason schedule step ----
  p=await page(off);await shot('15a-off-open');
  for(let i=0;i<8&&!/schedule/i.test(await txt('#main > .lab'));i++){for(const b of ['[data-a=next]','[data-a=drgo]','[data-a=drskip]'])if(await has(b)){await tap(b,350);break}} // draft night with declared juniors has no plain Next
  // the other way in: Team > Schedule > Build next season's schedule jumps to the step
  await tap('nav.secbar .sb-t[data-v=team]',400);await tap('.mn-row[data-v="team:sch"]');ok(await has('.sbent [data-a=sbgo]'),'Team > Schedule offers next season\'s builder');await shot('15b-team-sched-off');await tap('.sbent [data-a=sbgo]',450);
  ok(/schedule/i.test(await txt('#main > .lab')),'offseason reaches the schedule step');await shot('15-off-step');
  await tap('[data-a=sbgen]',500);ok(await has('button.sbr'),'next season built');await shot('16-off-builder');
  await tap('button.sbr:not(.sbo)');await tap('.sbop[data-a=sbpick]',500);ok(await has('button.sbr')&&await has('[data-a=next]'),'offseason pick saved, Next continues');await shot('17-off-after');
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
