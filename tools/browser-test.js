// Browser smoke test on a phone viewport: boots fresh and from each v1 fixture, taps through tabs, plays snaps, collects JS errors.
// Usage: node tools/browser-test.js [--shots dir]
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const FILE='file://'+path.join(__dirname,'..','index.html');const KEY='saturday-dynasty-v1';
const shotsIx=process.argv.indexOf('--shots');const SHOTS=shotsIx>0?process.argv[shotsIx+1]:null;if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
(async()=>{const b=await chromium.launch();let errs=[];const ctx=await b.newContext({...devices['iPhone 13']});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  async function page(save,tag){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errs.push(tag+' console: '+m.text())});
    await p.goto(FILE);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,save]);await p.reload();await p.waitForTimeout(400);return p}
  const shot=async(p,n)=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,n+'.png')})};
  const tap=async(p,sel)=>{const e=await p.$(sel);if(e){await e.click().catch(()=>{});await p.waitForTimeout(150);return true}return false};
  const overflow=async(p,tag)=>{const w=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);if(w>2)errs.push(tag+': horizontal overflow '+w+'px')};
  // fresh start
  {const p=await page(null,'fresh');await shot(p,'00-setup');await tap(p,'[data-a="pick"]');await tap(p,'[data-a="sarc"][data-v="tac"]');await overflow(p,'setup picked');await shot(p,'00-setup-picked');await tap(p,'[data-a="start"]');await p.waitForTimeout(300);await shot(p,'01-home');await overflow(p,'fresh home');
    for(const t of ['season','recruit','team','legacy','home']){await tap(p,`[data-a="tab"][data-v="${t}"]`);await overflow(p,'fresh '+t);await shot(p,'02-'+t)}
    // recruiting: find, add to board, open a prospect sheet, set a plan
    await tap(p,'[data-a="tab"][data-v="recruit"]');await tap(p,'[data-a="rt"][data-v="find"]');await overflow(p,'recruit find');await shot(p,'06-recruit-find');
    for(let i=0;i<4;i++)await tap(p,'.radd');await tap(p,'[data-a="rt"][data-v="board"]');await overflow(p,'recruit board');await shot(p,'06-recruit-board');
    if(await tap(p,'.rmain')){await p.waitForTimeout(300);await overflow(p,'recruit sheet');await shot(p,'06-recruit-sheet');await tap(p,'[data-a="rsc"]');await tap(p,'[data-a="ro"]');await tap(p,'[data-a="rcn"][data-v$=":2"]');await tap(p,'[data-a="rnl"][data-v$=":1"]');
      await p.evaluate(()=>{const s=document.querySelector('.psheet');if(s)s.scrollTop=9999});await shot(p,'06-recruit-sheet2');await tap(p,'.psheet .btn[data-a="rq"]')}
    await tap(p,'[data-a="rt"][data-v="class"]');await overflow(p,'recruit class');await shot(p,'06-recruit-class');await tap(p,'[data-a="tab"][data-v="home"]');
    await tap(p,'[data-a="tab"][data-v="legacy"]');for(const g of ['coach','school','hist']){await tap(p,`[data-a="lseg"][data-v="${g}"]`);await overflow(p,'fresh legacy '+g);await shot(p,'02-legacy-'+g)}await tap(p,'[data-a="tab"][data-v="home"]');
    if(await tap(p,'[data-a="play"]')){await tap(p,'[data-a="skip"]');await shot(p,'03-game');for(let i=0;i<12;i++){if(!(await tap(p,'[data-a="oc"]')))await tap(p,'[data-a="dc"]')}await overflow(p,'fresh game');await shot(p,'04-game-mid');await tap(p,'[data-a="fin"]');await tap(p,'[data-a="done"]')}
    for(let i=0;i<14;i++){if(!(await tap(p,'[data-a="sim"]')))await tap(p,'[data-a="adv"]')}await shot(p,'05-late');
    await tap(p,'[data-a="tab"][data-v="recruit"]');await tap(p,'[data-a="rt"][data-v="board"]');await overflow(p,'recruit late');await shot(p,'07-recruit-late');for(const k of ['class','portal']){if(await tap(p,`[data-a="rt"][data-v="${k}"]`)){await overflow(p,'recruit late '+k);await shot(p,'07-recruit-'+k)}}
    // players: roster rows, player card, depth chart swap, practice plan, hub reminder, composure strip, offseason steps
    await tap(p,'[data-a="tab"][data-v="team"]');await overflow(p,'team roster');await shot(p,'08-team-roster');await tap(p,'[data-a="rpos"][data-v="RB"]');await shot(p,'08-team-rb');
    if(await tap(p,'.li.pr[data-a="pl"]')){await p.waitForTimeout(300);await overflow(p,'player sheet');await shot(p,'08-player-sheet');await tap(p,'[data-a="pwo"]');await tap(p,'[data-a="prs"]');await shot(p,'08-player-sheet2');await tap(p,'.psheet .btn.wide')}
    await tap(p,'[data-a="tv"][data-v="dep"]');await overflow(p,'depth chart');await tap(p,'.li[data-a="dsw"]');await shot(p,'08-depth-sel');await tap(p,'.li[data-a="dsw"]:nth-child(2)');await overflow(p,'depth chart swapped');await shot(p,'08-depth-swapped');
    await tap(p,'[data-a="tv"][data-v="prac"]');await tap(p,'[data-a="ppl"][data-v="1:0"]');await tap(p,'[data-a="ppl"][data-v="3:2"]');await overflow(p,'practice');await shot(p,'08-practice');await p.evaluate(()=>{const m=document.getElementById('main');if(m)m.scrollTop=9999});await shot(p,'08-practice2');
    await tap(p,'[data-a="tab"][data-v="home"]');
    for(let i=0;i<12;i++){if(await p.$('.steps'))break;if(await tap(p,'[data-a="play"]')){await tap(p,'[data-a="skip"]');for(let k=0;k<10;k++){if(!(await tap(p,'[data-a="oc"]')))await tap(p,'[data-a="dc"]')}await overflow(p,'game composure');await shot(p,'09-game-composure');await tap(p,'[data-a="fin"]');await tap(p,'[data-a="done"]');await shot(p,'09-home-reminder')}else if(!(await tap(p,'[data-a="sim"]')))await tap(p,'[data-a="adv"]')}
    for(let i=0;i<12&&!(await p.$('.steps'));i++){if(!(await tap(p,'[data-a="sim"]')))await tap(p,'[data-a="adv"]')}
    if(await p.$('.steps')){for(let i=0;i<8;i++){await tap(p,'[data-a="plPers"]');await tap(p,'[data-a="plMv"]');await tap(p,'[data-a="plCt"]');await overflow(p,'offseason step '+i);await shot(p,'10-off-step'+i);if(!(await tap(p,'[data-a="next"]')))break}
      await tap(p,'[data-a="tab"][data-v="team"]');await overflow(p,'offseason team');await shot(p,'10-off-team');await tap(p,'[data-a="tab"][data-v="home"]');await tap(p,'[data-a="stay"]');await p.waitForTimeout(300);await tap(p,'[data-a="tab"][data-v="team"]');await tap(p,'[data-a="tv"][data-v="ros"]');await tap(p,'[data-a="rpos"][data-v="WR"]');await overflow(p,'year 2 team');await shot(p,'11-year2-wr')}else errs.push('fresh: never reached the offseason');
    await p.close()}
  const FX=path.join(__dirname,'..','tests','fixtures');
  for(const f of fs.readdirSync(FX)){const p=await page(fs.readFileSync(path.join(FX,f),'utf8'),f);const txt=await p.evaluate(()=>document.body.innerText);if(/Pick your school|Choose your school/i.test(txt)&&!/fresh/.test(f))errs.push(f+': save did not load, setup screen shown');
    await shot(p,'fx-'+f.replace('.json',''));for(const t of ['season','recruit','team','legacy','home']){await tap(p,`[data-a="tab"][data-v="${t}"]`)}await overflow(p,f);await p.close()}
  await b.close();if(errs.length){console.error(errs.join('\n'));process.exit(1)}console.log('browser smoke test passed');})();
