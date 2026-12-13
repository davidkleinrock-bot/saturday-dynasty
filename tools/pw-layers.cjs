// Phone walkthrough of the zoom layers at 390x844 (flat 2D field): boot on the Dynasty menu with an old single save,
// start a second dynasty from the menu, back out with the top-bar Menu button, switch between the two, open the League
// layer, and check the slimmer hub. Zero console errors.
// Usage: node tools/pw-layers.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/layers-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Layer Coach',14);T.S.rw.auto=1;T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};
  for(let i=0;i<5;i++){if(T.uGame())T.act('sim');else T.completeRound()}T.UI.show=null;T.S.sid='';T.S.at=Date.now()-3*3600e3;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  // an old single save, exactly as builds before slots left it: only the v1 key
  await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-v1')&&!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=450)=>{await p.tap(sel);await p.waitForTimeout(w)};
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  ok(await p.$('.dm'),'boot with a save opens the Dynasty menu, not the hub');
  ok((await p.textContent('.dm-cont')).includes('Georgia'),'Continue names the school');
  await shot('01-menu-one-dynasty');
  // New dynasty from the menu: the setup flow, with a way back
  await tap('[data-a=dmnew]',700);ok(await p.$('.setup')&&await p.$('.dm-back'),'New dynasty opens setup with a back control');
  await shot('02-new-dynasty-setup');
  await p.fill('#cname','Second Coach');await tap('[data-a=su][data-v="st:1"]');await tap('[data-a=su][data-v="cf:3"]');
  const pick=await p.$$eval('[data-a=su][data-v^="sel:"]',L=>L.map(x=>x.dataset.v));await tap(`[data-a=su][data-v="${pick[3]}"]`);
  await tap('[data-a=su][data-v="st:2"]');await tap('[data-a=start]',900);
  ok(await p.$('header.top .mnb'),'second dynasty: hub with the Menu button in the top bar');
  const second=await p.textContent('header.top .nm');
  await p.evaluate(()=>{const g=document.querySelector('[data-a=sim]');g&&g.click()});await p.waitForTimeout(600);
  await p.evaluate(()=>{const x=document.querySelector('.shx');x&&x.click()});await p.waitForTimeout(300);
  await shot('03-hub-topbar-backout');
  // back out: one tap
  await tap('header.top .mnb',600);ok(await p.$('.dm'),'Menu button opens the Dynasty menu');
  const rows=await p.$$('.dm-row');ok(rows.length===1,'menu lists the other dynasty');
  ok((await p.textContent('.dm-cont')).includes(second.trim()),'Continue is the dynasty just left');
  await shot('04-menu-two-dynasties');
  // switch to the first dynasty
  await tap('.dm-row .dm-rb',1200);ok((await p.textContent('header.top .nm')).includes('Georgia'),'switched to Georgia');
  ok(await p.evaluate(()=>!!localStorage.getItem('saturday-dynasty-v1')&&Object.keys(localStorage).filter(k=>k.startsWith('saturday-dynasty-slot-')).length===1),'open dynasty in the v1 key, the other packed in a slot key');
  // the slimmer hub: no league feed, one teaser
  ok(!(await p.$('#main .feedc'))&&await p.$('#main .mn-row[data-a=tab][data-v=league]'),'hub has no league feed, one row into the League');
  await shot('05-hub-slim');await p.evaluate(()=>{const m=document.getElementById('main');m.scrollTop=m.scrollHeight});await p.waitForTimeout(300);await shot('06-hub-slim-bottom');
  // the League layer
  await tap('nav .sb-t[data-v=league]',600);ok(await p.$('#app.lgl header.lgt'),'League layer has its own header and palette');
  ok(await p.$('#main .mn-fc')&&(await p.$$('#main .mn-row')).length===7,'League home: top stories card and seven menu rows');
  await shot('07-league-home');
  const lrow=async k=>{if(await p.$('.mn-sh .mn-bk'))await tap('.mn-sh .mn-bk',300);await tap(`.mn-row[data-v="league:${k}"]`,500)};
  await lrow('news');await shot('07b-league-news');
  await lrow('scores');await shot('08-league-scores');
  await lrow('t25');await shot('09-league-top25');
  await lrow('post');await lrow('awards');await lrow('records');await shot('10-league-records');
  await lrow('t25');await tap('#main .list .li:not(.me)',500);ok((await p.textContent('.mn-sh .mn-bk')).trim()==='Back'&&await p.$('#app.lgl'),'another school opens inside the League layer');
  await tap('.mn-sh .mn-bk',400);ok((await p.textContent('.mn-sh h1')).trim()==='Top 25','Back returns to the Top 25');
  await tap('.lg-you',500);ok(await p.$('header.top .mnb')&&!(await p.$('#app.lgl')),'My team button zooms back in');
  // your own schedule on the team side
  await tap('nav .sb-t[data-v=team]',400);await tap('.mn-row[data-v="team:sch"]',400);ok(await p.$('#main .list'),'Team > Schedule shows your schedule');
  await tap('nav [data-v=home]',400);for(let i=0;i<4&&!(await p.$('[data-a=play]'));i++){await p.evaluate(()=>{const b=document.querySelector('[data-a=adv]');b&&b.click()});await p.waitForTimeout(500);await p.evaluate(()=>{const x=document.querySelector('.shx');x&&x.click()});await p.waitForTimeout(300)}
  await tap('[data-a=play]',900);await p.evaluate(()=>{const s=document.querySelector('[data-a=skip]');s&&s.click()});await p.waitForTimeout(400);
  for(let i=0;i<6;i++){await p.evaluate(()=>{const c=document.querySelector('.call');c&&c.click()});await p.waitForTimeout(250)}
  ok(await p.$('.lv-exit'),'live game has the Dynasty menu control');await p.evaluate(()=>document.querySelector('.lv-exit').scrollIntoView());await p.waitForTimeout(200);await shot('11-live-game-exit');
  await p.evaluate(()=>document.querySelector('.lv-exit').click());await p.waitForTimeout(500);ok((await p.textContent('.dm-cont')).includes('Game in progress'),'menu shows the game in progress');
  await tap('.dm-row .dm-rb',1200);await tap('header.top .mnb',500);await tap('.dm-row .dm-rb',1200);ok(await p.$('.gbody'),'back in the live game after switching away and back');
  // delete with confirm
  await p.evaluate(()=>document.querySelector('.lv-exit').click());await p.waitForTimeout(400);await tap('.dm-row .dm-x',300);ok(await p.$('.dm-cf'),'delete asks first');await shot('12-menu-delete-confirm');
  await tap('.dm-cf [data-a=dmno]',300);ok((await p.$$('.dm-row')).length===1,'Keep it keeps it');
  // boot again: still the menu
  await p.reload();await p.waitForSelector('.dm',{timeout:5000}).catch(()=>{});await p.waitForTimeout(300);ok(await p.$('.dm')&&(await p.$$('.dm-row')).length===1,'reload opens the menu with both dynasties');
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
