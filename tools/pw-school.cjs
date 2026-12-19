// Phone walkthrough (390x844, 2d) of the school economy: Program home (School row), Program > School (rating tiles,
// "why it moved" sheet, fund bar, classroom score, investments, campaign, endowment, collective, power chips, the AD
// toggle), School & AD's link, then the offseason: Year in review, a campaign picked, the dashboard after the rollover.
// Checks 44px tap targets, sideways scroll, the sheet's close, console errors. Uses the user's save if it is at the
// scratchpad path (never copied into the repo), else a staged one.
// Usage: node tools/pw-school.cjs [screenshot-dir] [usersave.json]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
const usp=process.argv[3]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {boot,playSeasons,step}=await import(root+'/tools/lib-seeded.mjs');const html=fs.readFileSync(root+'/index.html','utf8');
  const b0=boot(html,17,{requestAnimationFrame:()=>0}),T=b0.T;
  if(fs.existsSync(usp)){T.S=T.upgradeSave(JSON.parse(fs.readFileSync(usp,'utf8')));console.log('using the user save:',T.S.yr,T.S.ph)}
  else{T.newDynasty('School Coach',14);playSeasons(T,1);let n=0;while(!T.uGame()&&n++<20)T.completeRound();console.log('staged save:',T.S.yr,T.S.ph)}
  const S=T.S;S.opt={...(S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};S.pol.dem=null;const save1=JSON.stringify(S);
  // an offseason save: play on to the season's end, open on the Year in review step
  let g=0;while(T.S.ph!=='off'&&g++<4000)step(T);const S2=T.S;S2.off.step=Math.max(0,T.offSteps().findIndex(x=>x.k==='school'));S2.pol.dem=null;const save2=JSON.stringify(S2);
  const b=await chromium.launch();const errs=[];let k=0;const shot=async(p,n)=>{if(out)await p.screenshot({path:out+String(++k).padStart(2,'0')+'-'+n+'.png'})};
  const open=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-v1',s);if(!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))},save);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/three|cdn|ERR_|Failed to load resource/i.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);return p};
  const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};
  const kit=p=>({has:async s=>!!(await p.$(s)),tap:async s=>{await p.tap(s);await p.waitForTimeout(280)},
    small:async(s,n)=>{const z=(await p.$$eval(s,els=>els.filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))}))).filter(v=>v<44);if(z.length)errs.push(`${n}: ${z.length} tap targets under 44px (${z.slice(0,4).join(',')})`);return z.length},
    wide:async n=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1))errs.push('sideways scroll: '+n)},
    text:async s=>(await p.textContent(s).catch(()=>'')||'').replace(/\s+/g,' ').trim(),
    to:async re=>{await p.evaluate(r=>{const e=[...document.querySelectorAll('h2')].find(h=>new RegExp(r).test(h.textContent));if(e)e.scrollIntoView()},re);await p.waitForTimeout(150)},
    st:async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).sc)});
  /* in season */
  {const p=await open(save1),{has,tap,small,wide,text,to,st}=kit(p);
    await tap('[data-a=tab][data-v=legacy]');ok(await has('[data-a=mnrow][data-v="legacy:econ"]'),'Program menu: a School row');await shot(p,'program-home');await small('.mn-row','program rows');
    await tap('[data-a=mnrow][data-v="legacy:econ"]');const t=await text('#main');ok(/School ratings/.test(t)&&/Classroom score/.test(t)&&/School investments/.test(t)&&/Endowment/.test(t),'Program > School draws');
    await shot(p,'school-top');await wide('school');for(const [s,n] of [['.sc-tile','rating tiles'],['.sc-tog','toggles'],['.sc-step .btn','steppers'],['.sc-seg button','collective'],['.sc-chips button','power chips'],['.sc-row2 .btn','endowment buttons'],['.sc-act','campaign/chair buttons'],['.sc-det summary','details']])await small(s,n);
    await tap('.sc-tile[data-v=aca]');ok(await has('.sc-sheet'),'a rating tile opens "why it moved"');await shot(p,'why-academics');
    await tap('.sc-sheet [data-a=scwx]');ok(!(await has('.sc-sheet')),'the sheet closes');
    await to('Program fund');await shot(p,'school-fund');await to('Classroom');await shot(p,'school-classroom');
    await tap('[data-a=scsh]');ok((await st()).sh===1,'study hall switches on');
    await to('School investments');const p0=await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).pts);await tap('[data-a=scinv][data-v="aca:1"]');const s1=await st();ok(s1.inv.aca===1,'academic support to level 1 ('+p0+' in the fund before)');await shot(p,'school-investments');
    await to('Capital campaign');await shot(p,'school-campaign');await to('Endowment');await tap('[data-a=scend][data-v="25"]');ok((await st()).end.bal===25,'25 locked in the endowment');await shot(p,'school-endowment');
    await to('NIL collective');await tap('[data-a=sccol][data-v="20"]');ok((await st()).col.pct===20,'20% to the collective');await to('The people in charge');await shot(p,'school-people');
    await p.evaluate(()=>{const m=document.getElementById('main');if(m)m.scrollTop=0;window.scrollTo(0,0)});await tap('[data-a=scauto]');ok((await st()).auto===1,'"Let the AD handle it" switches on');await shot(p,'school-auto');
    await to('More');await tap('[data-a=mnrow][data-v="legacy:school"]');ok(/School dashboard/.test(await text('#main')),'School & AD links to the dashboard');await shot(p,'school-and-ad');
    ok(!/Fixed for each school/.test(await text('#main')),'School & AD no longer says academics are fixed');await p.context().close()}
  /* offseason */
  {const p=await open(save2),{has,tap,small,wide,text,to,st}=kit(p);
    const t=await text('#main');ok(/year in review/i.test(t),'offseason: the Year in review step');await shot(p,'offseason-review');await wide('review');
    await p.evaluate(()=>{const e=document.querySelector('.sc-cmp');if(e)e.scrollIntoView()});await shot(p,'offseason-campaign');await small('.sc-act','campaign picks');
    await tap('[data-a=sccmp][data-v=aca]');ok((await st()).cmp&&(await st()).cmp.k==='aca','an Academic Center campaign is launched');await shot(p,'offseason-campaign-on');
    await tap('.sc-cmp~.btn[data-v="legacy:econ"], [data-a=mnrow][data-v="legacy:econ"]');await shot(p,'school-after-rollover');
    await tap('.sc-tile[data-v=aca]');const w=await text('.sc-sheet');ok(/rollover/.test(w)&&/Classroom score/.test(w),'after the rollover, "why it moved" lists the reasons');await shot(p,'why-after-rollover');
    await p.tap('.shade',{position:{x:195,y:40}});await p.waitForTimeout(250);ok(!(await has('.sc-sheet')),'tapping the dim gap closes it');
    await to('Year in review|year in review');await p.evaluate(()=>{const e=document.querySelector('.sc-rv');if(e)e.scrollIntoView()});await shot(p,'school-receipt');await p.context().close()}
  console.log('ERRORS',errs.length,errs);await b.close();process.exit(errs.length?1:0)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
