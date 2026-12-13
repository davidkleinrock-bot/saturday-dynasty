// Phone pass (390x844) for celebrations and coordinators: a field storm, a rivalry trophy hoist, a national
// title, the weekly show and hub lines, the Coordinators offseason step and the Staff segment.
// Usage: node tools/pw-celebrate.cjs [screenshot-dir]   (needs playwright; uses the flat field, S.opt.gfx='2d')
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/celeb-shots')+'/';
(async()=>{fs.mkdirSync(out,{recursive:true});
  let seed=1313;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const {T}=await import(root+'/tools/smoke.mjs');
  const fresh=(id,stack)=>{T.newDynasty('Dana Whitlow',id);T.S.opt={...(T.S.opt||{}),gfx:'2d',gfxSet:1};if(T.S.rw)T.S.rw.auto=1;if(stack){for(const p of T.S.ros){p.o=97;p.pt=99}T.calcUR()}T.UI.show=null};
  const step=()=>{if(T.uGame())T.act('sim');else T.completeRound();T.UI.show=null};
  // The user's next game, staged as a finished live game the user won 31-27.
  const stage=()=>{const S=T.S,gm=T.uGame(),g=T.newGame(gm.h,gm.a,true),op=gm.h===S.u?gm.a:gm.h;g.lab=T.gLabel(gm);T.simGame(g);g.quiet=false;g.s[S.u]=31;g.s[op]=27;g.over=true;S.live=g;return JSON.stringify(S)};
  // 1 storm: an unranked team at home against the No. 3 team
  fresh(45);let n=0;while(n++<40&&!(T.uGame()&&T.uGame().h===T.S.u&&!T.uGame().rv&&T.S.wk>=4))step();{const gm=T.uGame();T.S.rk[T.S.u]=41;T.S.rk[gm.a]=3}const sStorm=stage();
  // 2 hoist: rivalry week
  fresh(26);n=0;while(n++<40&&!(T.uGame()&&T.uGame().rv))step();const sHoist=stage();
  // 3 title: a stacked team in the national championship game
  let sTitle=null;for(let k=0;k<8&&!sTitle;k++){fresh([24,12,36,14,60,25,38,0][k],1);n=0;while(n++<60&&T.S.ph!=='off'){if(T.S.ph==='p4'&&T.uGame()){sTitle=stage();break}step()}}
  if(!sTitle)throw new Error('no title game reached');
  // 4 coordinators: the offseason step after the OC was hired away; and a mid-season save for the Staff segment
  fresh(30,1);n=0;while(T.S.ph!=='off'&&n++<80)step();if(!T.S.staff.gone.length)T.stfLeave('oc');
  while(T.offSteps()[T.S.off.step].k!=='staff')T.act('next');const sStep=JSON.stringify(T.S);
  T.S.staff.tree.push({n:'Marcus Hale',sd:'dc',t:40,y:T.S.yr-2});T.act('stay');for(let i=0;i<5;i++){step();T.stfWin()}const sSeg=JSON.stringify(T.S);
  const b=await chromium.launch();const errs=[];let bad=0;const need=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)bad++};
  const open=async(save,opt={})=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,...opt});
    await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
    await ctx.addInitScript(()=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))}); // open straight to the dynasty (skip the Dynasty menu)
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');return p};
  const shot=(p,nm)=>p.screenshot({path:out+nm+'.png'});
  const frames=p=>p.evaluate(()=>new Promise(r=>{const t=[];let l=performance.now();const f=x=>{t.push(x-l);l=x;if(t.length<70)requestAnimationFrame(f);else{t.shift();t.sort((a,b)=>a-b);r({med:+t[t.length>>1].toFixed(1),p95:+t[Math.floor(t.length*.95)].toFixed(1)})}};requestAnimationFrame(f)}));
  const wide=async(p,tag)=>need(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,tag+': no sideways scroll');
  // --- storm ---
  let p=await open(sStorm);await p.waitForTimeout(700);await shot(p,'10-storm-rush');
  const fr=await frames(p);console.log('     storm frame time ms',JSON.stringify(fr));need(fr.med<=20,'storm: frame time stays in budget (median '+fr.med+' ms)');
  await p.waitForTimeout(1600);await shot(p,'11-storm-on-the-field');
  need(await p.$$eval('.cel-f .cel-cr i',e=>e.length)>40&&await p.$('.celc.k-storm'),'storm: crowd on the field and the storm card');
  need(await p.$eval('.celc',e=>e.getBoundingClientRect().height)>=44,'storm: the card is a 44px+ tap target');await wide(p,'storm');
  await p.tap('.cel-f');await p.waitForTimeout(300);need(!(await p.$('.cel-f'))&&!(await p.$('.cel-sc'))&&await p.$('.celc.still'),'storm: one tap clears it');await shot(p,'12-storm-cleared');
  await p.tap('[data-a=done]');await p.waitForTimeout(900);need(await p.$('.show .cel-sh'),'storm: the weekly show carries the celebration');await shot(p,'13-storm-show');
  await p.tap('.shx');await p.waitForTimeout(400);await p.tap('.mn-row[data-v="home:report"]');await p.waitForTimeout(400);need(await p.$('.recap .cel-rc'),'storm: the hub result card has the tag');await shot(p,'14-storm-hub');await p.context().close();
  // straight to Continue without clearing: no extra tap
  p=await open(sStorm);await p.waitForTimeout(500);await p.tap('[data-a=done]');await p.waitForTimeout(600);need(await p.$('.show'),'Continue works at once, with the celebration still playing');await p.context().close();
  // reduced motion
  p=await open(sStorm,{reducedMotion:'reduce'});await p.waitForTimeout(600);need(await p.$$eval('.cel-f .cel-cr i',e=>e.length&&e.every(x=>getComputedStyle(x).animationName==='none')),'reduced motion: the crowd stands still on the field');await shot(p,'15-storm-reduced-motion');await p.context().close();
  // --- hoist ---
  p=await open(sHoist);await p.waitForTimeout(1900);need(await p.$('.celc.k-hoist .cel-cup')&&/Series \d+-\d+/.test(await p.$eval('.celc',e=>e.textContent)),'hoist: trophy card with the series record');await wide(p,'hoist');await shot(p,'20-trophy-hoist');
  await p.tap('.celc');await p.waitForTimeout(300);need(!(await p.$('.cel-sc')),'hoist: one tap on the card clears it');await shot(p,'21-hoist-cleared');
  await p.tap('[data-a=done]');await p.waitForTimeout(900);await shot(p,'22-hoist-show');await p.context().close();
  // --- title ---
  p=await open(sTitle);await p.waitForTimeout(1900);need(await p.$('.celc.champ .cel-bnr')&&await p.$('.cel-f .cft')&&(await p.$$('.champ')).length===1,'title: banner, confetti on the field, one champions card');await wide(p,'title');await shot(p,'30-title-confetti');
  await p.tap('[data-a=done]');await p.waitForTimeout(1000);await shot(p,'31-title-show');await p.context().close();
  // --- coordinators ---
  p=await open(sStep);await p.waitForTimeout(700);need(await p.$('.stf-gone')&&(await p.$$('[data-a=stfhire]')).length===3,'coordinators step: who left and three candidates');await wide(p,'coordinators step');await shot(p,'40-coordinators-step');
  await p.evaluate(()=>document.querySelector('[data-a=stfhire]').scrollIntoView({block:'center'}));await p.waitForTimeout(200);await shot(p,'41-coordinators-candidates');
  need(await p.$$eval('[data-a=stfhire],[data-a=stfsd]',e=>e.every(x=>x.getBoundingClientRect().height>=44)),'coordinators step: 44px+ buttons');
  await p.tap('[data-a=stfhire]:not([disabled])');await p.waitForTimeout(400);need(await p.$('.stf.on'),'a tap hires the candidate');await p.evaluate(()=>document.getElementById('main').scrollTop=0);await shot(p,'42-coordinators-hired');
  await p.tap('[data-a=stfsd][data-v=dc]');await p.waitForTimeout(300);await shot(p,'43-coordinators-defense');await p.context().close();
  p=await open(sSeg);await p.waitForTimeout(600);await p.tap('[data-a=tab][data-v=legacy]');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="legacy:staff"]');await p.waitForTimeout(400);
  need((await p.$$('.stf')).length===2&&await p.$('.stf-pk.tot'),'Staff segment: both coordinators and the totals');await wide(p,'staff segment');need(await p.$$eval('.seg button',e=>e.every(x=>x.getBoundingClientRect().height>=44)),'five segment buttons, 44px tall');
  await shot(p,'50-staff-segment');await p.evaluate(()=>document.getElementById('main').scrollTop=520);await p.waitForTimeout(200);await shot(p,'51-staff-tree');
  // the weekly loop: sim, close the show
  await p.tap('[data-a=tab][data-v=home]');await p.waitForTimeout(300);let taps=1;const sim=await p.$('[data-a=sim]')||await p.$('[data-a=adv]');await sim.tap();taps++;await p.waitForTimeout(600);if(await p.$('.shx')){await p.tap('.shx');taps++}await p.waitForTimeout(300);
  need(taps<=6&&!(await p.$('.show')),'a simmed week still takes '+(taps-1)+' taps from the hub');await p.context().close();
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length||bad)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
