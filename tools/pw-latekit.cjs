// Phone walkthrough of halftime adjustments, the around-the-league strip and the late-game kit (backlog #10, #11).
// Usage: node tools/pw-latekit.cjs [screenshot-dir] [gfx]   (needs playwright; gfx defaults to 2d)
// Saves are staged headlessly (smoke.mjs hook), then played in a 390x844 phone page through real taps.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null,gfx=process.argv[3]||'2d';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');
  const live=(prep)=>{T.newDynasty('Late Coach',12);while(!T.uGame())T.completeRound();T.S.opt.gfx=gfx;T.S.opt.skipIntro=1;if(T.S.rw)T.S.rw.auto=1;
    T.act('play');T.act('skip');const g=T.S.live;prep(g,T.S.u,g.h===T.S.u?g.a:g.h);return JSON.stringify(T.S)};
  // A: late in the second quarter (Sim to half lands on the halftime report)
  const sA=live(g=>{let n=0;while(g.q<2&&n++<300)T.play(g,T.autoOff(g),T.autoDef(g))});
  // B: fourth quarter, up 7 with 2:40 to go, your ball, clock running; you have 2 timeouts, they have 1
  const sB=live((g,u,op)=>{let n=0;while(g.q<4&&n++<600){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}g.q=4;g.t=160;g.s[u]=27;g.s[op]=20;g.pos=u;g.ytg=62;g.down=1;g.dist=10;g.ck=1;g.tc=0;g.to[u]=2;g.to[op]=0;g.lk=null});
  // C: fourth quarter, your ball at the 1, down 8 (a touchdown leaves it a two-point game)
  const sC=live((g,u,op)=>{let n=0;while(g.q<4&&n++<600){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}g.q=4;g.t=250;g.s[u]=14;g.s[op]=22;g.pos=u;g.ytg=1;g.down=1;g.dist=1;g.lk=null;g.ck=0});
  const b=await chromium.launch();const errs=[];const shot=async(p,n)=>{if(out)await p.screenshot({path:out+n+'.png'})};
  const page=async save=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
    await ctx.addInitScript(()=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))}); // open straight to the dynasty (skip the Dynasty menu)
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(700);if(await p.$('.intro'))await p.tap('.intro');return p};
  const has=async(p,s)=>!!(await p.$(s));const tap=async(p,s)=>{await p.tap(s);await p.waitForTimeout(150)};
  const size=async(p,s)=>p.$$eval(s,els=>els.map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))}));
  // --- halftime pick + strip
  {const p=await page(sA);console.log('in Q2, strip folded under "Around the league":',await has(p,'details[data-k=atl]'));
    await tap(p,'[data-a=mmh]');console.log('halftime pick',await has(p,'.ht-pick'),'strip',await has(p,'.ht-strip'));
    const txt=await p.textContent('.ht-strip');console.log('strip:',txt.replace(/\s+/g,' ').slice(0,200));if(/Final/.test(txt))errs.push('strip shows a final at halftime');
    await p.evaluate(()=>{const e=document.querySelector('.fin.half');if(e)e.scrollIntoView({block:'start'})});await shot(p,'lk01-halftime');
    await tap(p,'.ht-opt');console.log('picked:',await p.textContent('.ht-opt.on b'));
    await p.evaluate(()=>{const e=document.querySelector('.ht-pick');if(e)e.scrollIntoView({block:'start'})});await p.waitForTimeout(150);await shot(p,'lk02-halftime-picked');
    await p.evaluate(()=>{const e=document.querySelector('.ht-strip');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(150);await shot(p,'lk03-scores-strip');
    console.log('tap targets: adjustment cards',(await size(p,'.ht-opt')).join(','));
    await tap(p,'[data-a=gdhalf]');console.log('second half under way:',await p.textContent('.clk'));
    await p.evaluate(()=>{const d=document.querySelector('details[data-k=atl]');if(d){d.open=true;d.scrollIntoView({block:'center'})}});await p.waitForTimeout(150);await shot(p,'lk04-strip-in-game');
    await tap(p,'[data-a=fin]');await p.evaluate(()=>{const d=document.querySelector('details[data-k=atl]');if(d){d.open=true;d.scrollIntoView({block:'center'})}});await p.waitForTimeout(150);
    console.log('final strip shows finals:',/Final/.test(await p.textContent('details[data-k=atl]')));await shot(p,'lk05-strip-final');await p.context().close()}
  // --- late-game row
  {const p=await page(sB);const row=await has(p,'.lk-row');console.log('late row',row,'buttons',await p.$$eval('.lk-row [data-a]',b=>b.map(x=>x.dataset.a).join(',')));
    await p.evaluate(()=>{const e=document.querySelector('.lk-row');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(150);await shot(p,'lk06-late-row');
    console.log('tap targets: late row',(await size(p,'.lk-row .btn')).join(','));
    await tap(p,'[data-a=lkto]');console.log('after timeout:',await has(p,'.lk-note'));await p.evaluate(()=>{const e=document.querySelector('.lk-row');if(e)e.scrollIntoView({block:'center'})});await shot(p,'lk07-timeout');
    await tap(p,'.call');for(let i=0;i<8&&!(await has(p,'[data-a=done]'));i++){if(await has(p,'[data-a=lkkn]'))await tap(p,'[data-a=lkkn]');else await tap(p,'.call')}
    console.log('kneel-out final:',await has(p,'[data-a=done]'),await p.textContent('.clk'));await shot(p,'lk08-kneel-final');await p.context().close()}
  // --- try and kickoff decisions
  {const p=await page(sC);console.log('normal snap clean (no late row):',!(await has(p,'.lk-row')));
    let n=0;while(!(await has(p,'[data-a=lkpat]'))&&n++<6)await tap(p,await has(p,'.call[data-v=ri]')?'.call[data-v=ri]':'.call');
    await p.evaluate(()=>{const e=document.querySelector('.lk-d');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(150);await shot(p,'lk09-try');
    console.log('try decision',await has(p,'[data-a=lkpat]'),'tap targets',(await size(p,'.lk-d .call')).join(','));
    if(await has(p,'[data-a=lkpat]')){await tap(p,'[data-a=lkpat][data-v="2"]');console.log('after the try:',(await p.textContent('.tick p')).slice(0,140))}
    if(await has(p,'[data-a=lkko]')){await p.evaluate(()=>{const e=document.querySelector('.lk-d');if(e)e.scrollIntoView({block:'center'})});await shot(p,'lk10-kickoff');await tap(p,'[data-a=lkko][data-v=on]');console.log('onside:',(await p.textContent('.tick p')).slice(0,140))}
    await shot(p,'lk11-after');await p.context().close()}
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
