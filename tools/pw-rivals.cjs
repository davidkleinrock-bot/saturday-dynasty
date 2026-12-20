// Phone pass (390x844, flat field S.opt.gfx='2d') for many rivals, the matchup screen and the crowd:
// Coach Central's Matchup row and page, League > Rivals, a rivalry game's hub card, the live game with the crowd meter
// and the keys to the game, and the final screen. Zero console errors, no sideways scroll.
// Usage: node tools/pw-rivals.cjs [screenshot-dir]   (needs playwright; three.js CDN may be blocked: that is expected)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/rivals-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  let seed=91;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const {T}=await import(root+'/tools/smoke.mjs');
  // Georgia, one season played (rivalry history, attendance), then on to a week whose game is a rival
  T.newDynasty('Dana Whitlow',14);T.S.opt={...(T.S.opt||{}),gfx:'2d',gfxSet:1,skipIntro:1,skipShow:1};if(T.S.rw)T.S.rw.auto=1;
  const step=()=>{const S=T.S;if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');return}if(T.uGame())T.act('sim');else T.completeRound()};
  let g=0;while(T.S.yr===2027&&g++<400)step();
  g=0;while(g++<40){const gm=T.S.ph==='reg'&&T.uGame();if(gm&&T.rxIs(gm.h,gm.a)&&T.S.wk>=2)break;step()}
  const gm=T.uGame();ok(gm&&T.rxIs(gm.h,gm.a),`save ready: ${T.S.yr} week ${T.S.wk}, rivalry game vs ${T.T(gm.h===T.S.u?gm.a:gm.h).n}`);
  T.S.opt.gfx='2d';const save=JSON.stringify(T.S);
  const b=await chromium.launch();const errs=[];
  const open=async s=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));
      if(!sessionStorage.getItem('rx-seeded')){sessionStorage.setItem('rx-seeded','1');localStorage.setItem('saturday-dynasty-v1',s)}},s);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);return p};
  const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||document.body.scrollWidth>innerWidth+1);
  const shot=async(p,n,full)=>{await p.screenshot({path:out+n+'.png'});if(full)await p.screenshot({path:out+n+'-full.png',fullPage:true})};
  const scrollTo=async(p,sel)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'start'})},sel);await p.waitForTimeout(250)};
  const tap=async(p,sel,w=500)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const p=await open(save);
  // Coach Central
  ok(!!(await p.$('.mn-row[data-v="home:mu"]')),'Coach Central has a Matchup row: '+(await p.textContent('.mn-row[data-v="home:mu"]')).replace(/\s+/g,' ').trim());
  await shot(p,'01-coach-central');
  await tap(p,'.mn-row[data-v="home:game"]',600);ok(!!(await p.$('.rw-card')),'Game week shows the rivalry card');await scrollTo(p,'.rw-card');await shot(p,'02-game-week-rivalry');
  await tap(p,'.mn-sh .mn-bk',400);
  // Matchup page
  await tap(p,'.mn-row[data-v="home:mu"]',700);const mt=await p.textContent('#main');
  ok(/Win probability/.test(mt)&&/Keys to the game/.test(mt)&&/Game-day factors/.test(mt)&&/Unit vs unit/.test(mt)&&/Scouting report/.test(mt),'Matchup page: win probability, keys, factors, units, scouting');
  ok(/Rivalry focus/.test(mt)&&/Home field|Road game/.test(mt),'factors list rivalry focus and home field');
  await shot(p,'03-matchup-top',true);ok(!(await wide(p)),'no sideways scroll (matchup)');
  await scrollTo(p,'.mu-fs');await shot(p,'04-matchup-factors');await scrollTo(p,'.mu-u');await shot(p,'05-matchup-units');await scrollTo(p,'.mu-sc');await shot(p,'06-matchup-scouting');
  const smallBtn=await p.evaluate(()=>[...document.querySelectorAll('#main .btn,#main .mn-row')].map(e=>e.getBoundingClientRect()).filter(r=>r.height&&r.height<44).length);ok(smallBtn===0,'tap targets 44px+ on the matchup page');
  await tap(p,'.mn-sh .mn-bk',400);
  // League > Rivals
  await tap(p,'nav .sb-t[data-v=league]',600);ok(!!(await p.$('.mn-row[data-v="league:rivals"]')),'League has a Rivals row: '+(await p.textContent('.mn-row[data-v="league:rivals"]')).replace(/\s+/g,' ').trim());
  await shot(p,'07-league-home');await tap(p,'.mn-row[data-v="league:rivals"]',700);
  const rt=await p.textContent('#main');ok(/Florida/.test(rt)&&/Georgia Tech/.test(rt)&&/Auburn/.test(rt),'Rivals page lists Florida, Georgia Tech and Auburn');
  const cards=await p.$$eval('.rx-c',L=>L.length);ok(cards>=3,cards+' rivalry cards with record, streak, last 5, trophy and intensity');
  await shot(p,'08-rivals',true);ok(!(await wide(p)),'no sideways scroll (rivals)');await p.evaluate(()=>{const m=document.getElementById('main');m.scrollTop=m.scrollHeight});await p.waitForTimeout(250);await shot(p,'09-rivals-bottom');
  // the rival game, played: crowd meter and keys to the game
  await tap(p,'nav .sb-t[data-v=home]',500);await tap(p,'[data-a=play]',1500);
  for(let k=0;k<4;k++){const x=await p.$('.intro [data-a],.intro');if(!x)break;await p.evaluate(()=>{const b=document.querySelector('[data-a=skipintro],[data-a=gdskip]');if(b)b.click()});await p.waitForTimeout(400)}
  await p.waitForSelector('.calls .call',{timeout:15000}).catch(()=>{});
  ok(!!(await p.$('.cr-m')),'the live game shows the crowd meter');ok(!!(await p.$('.kg-s')),'and the keys to the game');await shot(p,'10-live-start');
  for(let i=0;i<22;i++){const c=await p.$('.calls .call.sg')||await p.$('.calls .call');if(!c){const d=await p.$('.lk-btn,[data-a=lk],[data-a=gdhalf]');if(d){await d.tap().catch(()=>{});await p.waitForTimeout(500);continue}break}await c.tap().catch(()=>{});await p.waitForTimeout(450)}
  const cr=await p.evaluate(()=>{const e=document.querySelector('.cr-m');return e?e.getAttribute('aria-label'):''});console.log('     crowd after 22 snaps: '+cr);
  await shot(p,'11-live-mid');ok(!(await wide(p)),'no sideways scroll (live game)');
  await p.evaluate(()=>{const b=document.querySelector('[data-a=fin]');if(b)b.click()});await p.waitForTimeout(800);
  if(await p.$('[data-a=fin]')){await p.tap('[data-a=fin]').catch(()=>{});await p.waitForTimeout(800)}
  await shot(p,'12-final',true);
  console.log('console errors:',errs.length?errs:'none');ok(errs.length===0,'zero console errors');
  await b.close();console.log('screenshots in '+out)})().catch(e=>{console.error(e);process.exit(1)});
