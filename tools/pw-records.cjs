// Phone walkthrough of the record book: a live game where school marks fall (Record! wipe), the recap strip,
// a simmed game (wipe on the recap), the Record Book and League Book tabs, and a player card with yearly lines.
// Usage: node tools/pw-records.cjs [screenshot-dir]   (needs playwright; screenshots are optional)
const {chromium}=require('playwright');const path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Record Coach',30);
  // one full season first, so there is history, then into the next season's first game
  const y=T.S.yr;let n=0;while(T.S.yr===y&&n++<400){const S=T.S;if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay')}else if(T.uGame())T.act('sim');else T.completeRound()}
  while(!T.uGame())T.completeRound();const S=T.S;S.opt.gfx='2d';S.opt.skipIntro=1;if(S.rw)S.rw.auto=1;
  // RIGGED for the screenshots only: the school's single-game passing mark is set low so one Record! wipe is certain.
  // Every other mark keeps its real seeded history (see tools/test-records.mjs for how often records really fall).
  const B=S.rb.sc[S.u];B.g.py=[[95,'Rigged Testmark',1998,S.u]];console.log('note: single-game passing mark rigged to 95 for this walkthrough');
  const save=JSON.stringify(S);
  const b=await chromium.launch();const errs=[];
  const open=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);return p};
  const fits=async(p,l)=>{const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)errs.push('horizontal overflow on '+l+': '+w)};
  { // live game
    const p=await open(),shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};
    await p.tap('[data-a=play]');await p.waitForTimeout(300);if(await p.$('.intro')){await p.tap('.intro');await p.waitForTimeout(300)}
    let wipes=[],shots=0;
    for(let i=0;i<260;i++){const st=await p.evaluate(()=>({over:!!document.querySelector('[data-a=done]'),half:!!document.querySelector('[data-a=gdhalf]'),w:(document.querySelector('.wipe.rec .wi')||{}).textContent||''}));
      if(st.w){wipes.push(st.w);if(shots<3){await p.waitForTimeout(550);await shot('01-wipe'+(++shots))}}
      if(st.over)break;if(st.half){await p.tap('[data-a=gdhalf]');continue}
      const sel=await p.$('.call.sg')?'.call.sg':'.call';await p.tap(sel);await p.waitForTimeout(40)}
    if(!(await p.$('[data-a=done]'))){await p.tap('[data-a=fin]');await p.waitForTimeout(700);await shot('02-final-wipe')}
    console.log('live wipes:',wipes.length,wipes.slice(0,6).join(' | '));if(!wipes.length)errs.push('no Record! wipe in the live game');
    await p.waitForTimeout(2600);await shot('02-final');await fits(p,'final');
    await p.tap('[data-a=done]');await p.waitForTimeout(900);await shot('03-recap');
    console.log('recap strip:',await p.evaluate(()=>(document.querySelector('.rb-strip')||{}).innerText||'none'),'| wipe on recap:',await p.evaluate(()=>!!document.querySelector('.rb-strip .wipe')));
    if(!(await p.$('.rb-strip')))errs.push('no recap strip');await fits(p,'recap');
    await p.tap('[data-a=shskip]');await p.waitForTimeout(300);
    // record book
    await p.tap('nav .sb-t[data-v=records]');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="records:hist"]');await p.waitForTimeout(300);await shot('04-history');
    await p.tap('.mn-sh .mn-bk');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="records:rb"]');await p.waitForTimeout(400);await shot('05-book');await fits(p,'book');
    await p.tap('.rb-r summary');await p.waitForTimeout(250);await shot('05-book-open');
    const tap=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('.rb-r summary,.rb-tabs button')].map(e=>e.getBoundingClientRect().height)));console.log('smallest tap target',tap);if(tap<44)errs.push('tap target under 44px: '+tap);
    await p.evaluate(()=>document.querySelector('.rb-ms').scrollIntoView({block:'center'}));await p.waitForTimeout(250);await shot('06-milestones');
    await p.tap('.mn-sh .mn-bk');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="records:rbl"]');await p.waitForTimeout(400);await shot('07-league');await fits(p,'league');
    await p.evaluate(()=>{const h=[...document.querySelectorAll('h2')].find(x=>/Career/.test(x.textContent));if(h)h.scrollIntoView()});await p.waitForTimeout(250);await shot('07-league-career');
    await p.tap('.mn-sh .mn-bk');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="records:hist"]');await p.waitForTimeout(300);if(!(await p.$('.rb-go')))errs.push('no record book link in History');
    // player card: season lines in the history block
    await p.tap('nav [data-v=team]');await p.waitForTimeout(400);
    const pid=await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a=pl]')];return b.length?b[0].dataset.v:null});
    if(pid){await p.tap('[data-a=pl][data-v="'+pid+'"]');await p.waitForTimeout(400);await p.evaluate(()=>{const h=document.querySelector('.psheet .hist');if(h)h.scrollIntoView({block:'center'})});await p.waitForTimeout(250);await shot('08-player');
      console.log('player history lines:',await p.evaluate(()=>[...document.querySelectorAll('.psheet .hln')].map(x=>x.textContent).join(' | ')||'none'))}
    await p.context().close()}
  { // simmed from the hub: the wipe plays on the recap
    const p=await open(),shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};
    await p.tap('[data-a=sim]');await p.waitForTimeout(700);await shot('09-sim-wipe');
    console.log('sim recap: wipe',await p.evaluate(()=>!!document.querySelector('.rb-strip .wipe.rec')),'| strip:',await p.evaluate(()=>(document.querySelector('.rb-strip')||{}).innerText||'none'));
    if(!(await p.$('.rb-strip .wipe.rec')))errs.push('no wipe on the simmed recap');
    await p.waitForTimeout(2200);await shot('10-sim-recap');await fits(p,'sim recap');
    // the usual sim loop still takes the same taps: count them for two more weeks
    let taps=0;for(let w=0;w<3;w++){let g=0;while(await p.$('.show')&&g++<12){await p.tap('.show .shft .btn.pri');taps++;await p.waitForTimeout(250)}
      const ev=await p.$('[data-a=ev]');if(ev){await ev.tap();taps++;await p.waitForTimeout(250)}
      if(w<2){const sim=await p.$('[data-a=sim]')||await p.$('[data-a=adv]');if(!sim)break;await sim.tap();taps++;await p.waitForTimeout(450)}}
    console.log('taps for 2 more simmed weeks incl. recaps:',taps);
    await p.context().close()}
  await b.close();
  console.log(errs.length?'ERRORS:\n'+errs.join('\n'):'no console errors');process.exit(errs.length?1:0);
})();
