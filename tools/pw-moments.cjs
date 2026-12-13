// Phone walkthrough of Big Moments + sim to quarter/half (and, when present, the hub "Sim to…" sheet).
// Usage: node tools/pw-moments.cjs [screenshot-dir] [gfx]   (needs playwright; gfx defaults to 2d)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null,gfx=process.argv[3]||'2d';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Moments Coach',12);while(!T.uGame())T.completeRound();T.S.opt.gfx=gfx;T.S.opt.skipIntro=1;if(T.S.rw)T.S.rw.auto=1;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};const has=async s=>!!(await p.$(s));
  const tap=async s=>{await p.tap(s);await p.waitForTimeout(120);for(let i=0;i<40&&await has('.gm.g3-busy');i++)await p.waitForTimeout(100)};
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  // 1. a normal game: the tools row with Sim to end of quarter / Sim to half
  await tap('[data-a=play]');if(await has('.intro'))await tap('.intro');
  await shot('m01-q1-tools');console.log('Q1 buttons',await has('[data-a=mmq]'),await has('[data-a=mmh]'));
  await tap('[data-a=mmq]');await shot('m02-q2');console.log('after Sim to end of Q1:',await p.textContent('.clk'));
  await tap('[data-a=mmh]');await shot('m03-half');console.log('halftime sheet',await has('[data-a=gdhalf]'));await tap('[data-a=gdhalf]');
  // 2. turn on Big Moments from the game day options, then sim on
  await p.evaluate(()=>{const d=document.querySelector('details[data-k=gopt]');if(d)d.open=true});
  await tap('[data-a=gdopt][data-v=moments]');await shot('m04-option-on');
  let gates=0,calls=0,bans=new Set();
  for(let i=0;i<300;i++){if(await has('[data-a=done]'))break;if(await has('[data-a=gdhalf]')){await tap('[data-a=gdhalf]');continue}
    if(await has('[data-a=mmgo]')){if(!gates)await shot('m05-gate');gates++;await tap('[data-a=mmgo]');continue}
    const bn=await p.$('.mm-ban b');if(bn){const t=await bn.textContent();if(!bans.has(t.split(',')[0])){bans.add(t.split(',')[0]);await shot('m06-moment-'+bans.size)}}
    calls++;await tap(await has('.call.sg')?'.call.sg':'.call')}
  console.log('moments seen:',[...bans].join(' | '),'· gates',gates,'· calls',calls);
  await shot('m07-final');if(await has('[data-a=done]'))await tap('[data-a=done]');await p.waitForTimeout(400);
  const clear=async()=>{for(let i=0;i<6;i++){if(await has('.show [data-a=shskip]')){await tap('.show [data-a=shskip]');continue}if(await has('.show')){await tap('.show');continue}if(await has('.aw-ov')){await tap('.aw-ov');continue}break}};
  await clear();for(let i=0;i<3&&!(await has('[data-a=play]'))&&await has('[data-a=adv]');i++){await tap('[data-a=adv]');await clear()}
  // 3. next game kicks off straight into a moment
  if(await has('[data-a=play]')){await tap('[data-a=play]');if(await has('.intro'))await tap('.intro');console.log('kickoff lands on',await has('.mm-ban')?await p.textContent('.mm-ban b'):(await has('[data-a=done]')?'final':'?'));await shot('m08-kickoff-moment');
    if(!(await has('[data-a=done]')))await tap('[data-a=fin]');await tap('[data-a=done]');await p.waitForTimeout(300);await clear()}
  // 4. hub "Sim to…" sheet when it exists
  if(await has('[data-a=sa]')){await tap('[data-a=sa]');await shot('s01-sheet');const opts=await p.$$eval('[data-a=sago]',b=>b.map(x=>x.dataset.v));console.log('sim-to options',opts.join(','));
    if(opts.includes('reg')){await tap('[data-a=sago][data-v=reg]');await p.waitForTimeout(300);await shot('s02-recap');const rec=await p.$('.sa-rec');console.log('recap:',rec?(await rec.textContent()).replace(/\s+/g,' ').slice(0,300):'none');
      await p.evaluate(()=>{const s=document.querySelector('.sa-rec');if(s)s.scrollTop=9999});await shot('s03-recap-bottom');
      if(await has('.sa-done'))await tap('.sa-done');await shot('s04-hub-after')}}
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
