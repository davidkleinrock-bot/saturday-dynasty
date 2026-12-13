// Phone walkthrough of storylines: sim weeks, screenshot the recap's headline cards and the hub line at 390x844.
// Usage: node tools/pw-stories.cjs [screenshot-dir]   (needs playwright; uses the flat 2D field)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Story Coach',14);T.S.rw.auto=1;T.S.opt={...(T.S.opt||{}),gfx:'2d'};
  for(let i=0;i<5;i++){if(T.uGame())T.act('sim');else T.completeRound()}T.stSync();T.UI.show=null;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  await shot('00-hub-start');
  let recaps=0,hubs=0,taps=[];
  for(let w=0;w<9;w++){const sim=await p.$('[data-a=sim]')||await p.$('[data-a=adv]');if(!sim){console.log('no sim button at week',w);break}
    await sim.tap();await p.waitForTimeout(600);
    const info=await p.evaluate(()=>{const s=document.querySelector('.show');return s?{steps:document.querySelectorAll('.shdots i').length,cards:[...document.querySelectorAll('.st-c')].map(c=>c.querySelector('.tag').textContent+' | '+c.querySelector('.st-h').textContent+' | '+c.querySelector('.st-s').textContent)}:null});
    if(!info){console.log('week',w,'no recap');continue}
    console.log('week',w,'recap steps',info.steps,'cards',info.cards.length);for(const c of info.cards)console.log('   ',c);
    if(info.cards.length&&recaps<3){recaps++;await shot(`1${recaps}-recap-top`);
      await p.evaluate(()=>{const c=document.querySelector('.st-cs');c&&c.scrollIntoView({block:'center'})});await p.waitForTimeout(700);await shot(`1${recaps}-recap-cards`)}
    await p.tap('.shx');await p.waitForTimeout(300);
    const hub=await p.$('.st-hub');if(hub){const t=await hub.textContent();console.log('    hub:',t);if(hubs<2){hubs++;await hub.scrollIntoViewIfNeeded();await p.waitForTimeout(200);await shot(`2${hubs}-hub-line`)}}}
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length||!recaps)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
