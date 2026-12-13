// Phone walkthrough of the season-2 features at 390x844: three moves, sim ahead (+ timing), storylines, record book.
// Usage: node tools/pw-season2.cjs [screenshot-dir]
const {chromium}=require('playwright');const path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Phone Coach',+(process.argv[3]||22));T.S.opt=T.S.opt||{};T.S.opt.gfx='2d';T.S.opt.skipIntro=1;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  let n=0;const shot=async(nm,full)=>{if(out)await p.screenshot({path:out+String(++n).padStart(2,'0')+'-'+nm+'.png',fullPage:!!full})};
  const st=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('saturday-dynasty-v1'));return{ph:s.ph,wk:s.wk,yr:s.yr}});
  const click=async sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return -1;const t=performance.now();e.click();return performance.now()-t},sel);
  const has=sel=>p.evaluate(sel=>!!document.querySelector(sel),sel);
  const scrollMain=async y=>p.evaluate(y=>{const m=document.querySelector('#main');if(m)m.scrollTop=y},y);
  const wide=()=>p.evaluate(()=>[...document.querySelectorAll('button,.card,.sa-w,.tm-m,.sl-i,.rb-r')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>391}).map(e=>e.className).slice(0,5));
  const small=()=>p.evaluate(()=>[...document.querySelectorAll('.sa-ov button,.psheet button,.tm-card button,[data-a=sa]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<44||r.width<44)}).map(e=>e.dataset.a+':'+Math.round(e.getBoundingClientRect().height)));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  await shot('hub-week0');await scrollMain(420);await p.waitForTimeout(150);await shot('hub-three-moves');
  console.log('overflow hub',JSON.stringify(await wide()),'small taps',JSON.stringify(await small()));
  // take one of the three moves
  const tm=await p.evaluate(()=>{const b=document.querySelector('[data-a=tm]');if(!b)return null;b.click();return document.getElementById('toast').textContent});console.log('three moves tap ->',tm);
  await p.waitForTimeout(200);await shot('hub-after-move');
  // sim ahead sheet
  await click('[data-a=sa]');await p.waitForTimeout(350);await shot('simahead-sheet');console.log('sheet small taps',JSON.stringify(await small()));
  await p.evaluate(()=>{const s=document.querySelector('.sa-sheet');if(s)s.scrollTop=9999});await p.waitForTimeout(150);await shot('simahead-sheet-bottom');
  // whole regular season, stops off, timing in the browser
  for(const k of ['inj','rec','job','rk','riv'])await p.evaluate(k=>{const b=document.querySelector(`[data-a=sastop][data-v=${k}]`);if(b&&b.classList.contains('on'))b.click()},k);
  const idx=await p.evaluate(()=>{const L=[...document.querySelectorAll('[data-a=sago]')];const i=L.findIndex(b=>/End of the regular season/.test(b.textContent));return i<0?null:L[i].dataset.v});
  const ms=await click(`[data-a=sago][data-v="${idx}"]`);await p.waitForTimeout(400);console.log('sim ahead, whole regular season in the browser:',ms.toFixed(0),'ms (tap to rendered recap)',JSON.stringify(await st()));
  await shot('recap-top');await p.evaluate(()=>{const s=document.querySelector('.sa-ov .aw-body');if(s)s.scrollTop=600});await p.waitForTimeout(150);await shot('recap-mid');
  await p.evaluate(()=>{const s=document.querySelector('.sa-ov .aw-body');if(s)s.scrollTop=99999});await p.waitForTimeout(150);await shot('recap-bottom');console.log('overflow recap',JSON.stringify(await wide()));
  await click('[data-a=sardone]');await p.waitForTimeout(300);await shot('hub-after-sim');await scrollMain(500);await shot('hub-storylines');
  // play on through the postseason with the weekly show, catching storyline / record steps
  const seen=new Set();
  for(let i=0;i<300;i++){const s=await st();if(s.yr>T.S.yr&&s.ph==='reg')break;
    const sh=await p.evaluate(()=>{const s=document.querySelector('.show');return s?(/s-(\w+)/.exec(s.className)||[])[1]:null});
    if(sh){if((sh==='sto'||sh==='rbw')&&!seen.has(sh)){seen.add(sh);await p.waitForTimeout(500);await shot('weekly-'+sh)}await click('.show [data-a=shnext]');await p.waitForTimeout(60);continue}
    if(await has('.sa-ov')){await click('[data-a=sardone]');continue}
    if(await has('.aw-ov')){await click('.aw-ov [data-a$=s]')>=0||await click('.aw-ov .btn.pri');await p.waitForTimeout(60);continue}
    if(await has('[data-a=next]')){await click('[data-a=next]');continue}
    if(await has('[data-a=stay]')){await click('[data-a=stay]');continue}
    if(await has('[data-a=rnsd]')){await click('[data-a=rnsd]');continue}
    if(await has('[data-a=sim]')){await click('[data-a=sim]');await p.waitForTimeout(40);continue}
    if(await has('[data-a=simend]')){await click('[data-a=simend]');continue}
    if(await has('[data-a=adv]')){await click('[data-a=adv]');continue}
    await p.waitForTimeout(100)}
  console.log('weekly steps seen',[...seen].join(','),JSON.stringify(await st()));
  await shot('hub-new-season');
  // sim ahead into the next season with smart stops on (default), stopping at games
  await click('[data-a=sa]');await p.waitForTimeout(250);for(const k of ['inj','rec','job','rk','riv'])await p.evaluate(k=>{const b=document.querySelector(`[data-a=sastop][data-v=${k}]`);if(b&&!b.classList.contains('on'))b.click()},k);
  const idx2=await p.evaluate(()=>{const L=[...document.querySelectorAll('[data-a=sago]')];const i=L.findIndex(b=>/regular season/.test(b.textContent));return i<0?null:L[i].dataset.v});
  const ms2=await click(`[data-a=sago][data-v="${idx2}"]`);await p.waitForTimeout(400);console.log('smart-stop run',ms2.toFixed(0),'ms',JSON.stringify(await st()),await p.evaluate(()=>(document.querySelector('.sa-stop')||{}).textContent));await shot('recap-smart-stop');
  await click('[data-a=sardone]');
  // record book under Program > History
  await click('[data-a=tab][data-v=legacy]');await p.waitForTimeout(200);await click('[data-a=pseg][data-v=hist]');await p.waitForTimeout(200);await shot('history');
  await click('[data-a=rbo]');await p.waitForTimeout(350);await shot('records-school-game');await click('[data-a=rbs][data-v=s]');await p.waitForTimeout(150);await shot('records-school-season');
  await click('[data-a=rbl][data-v=l]');await p.waitForTimeout(150);await shot('records-league-season');await click('[data-a=rbs][data-v=c]');await p.waitForTimeout(150);await p.evaluate(()=>{const s=document.querySelector('.rb-sheet');if(s)s.scrollTop=9999});await shot('records-league-career-bottom');
  console.log('records small taps',JSON.stringify(await small()),'overflow',JSON.stringify(await wide()));
  console.log('errors:',errs.length?errs:'none');await b.close();if(errs.length)process.exit(1)})();
