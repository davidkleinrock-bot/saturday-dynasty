// Phone walkthrough (390x844, 2d) of Upgrades & projects: Program home (the row), the page (fund, AD switch, reserve
// sweep, area chips, best buys, every area, season spending), a buy (fund and ledger), Budget & facilities (link, a
// maxed line's next level, Keep going), the School dashboard link. Checks 44px tap targets, sideways scroll, console
// errors. Uses the user's save if it is at the scratchpad path (never copied into the repo), else a staged one.
// Usage: node tools/pw-spend.cjs [screenshot-dir] [usersave.json]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
const usp=process.argv[3]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const {boot,playSeasons}=await import(root+'/tools/lib-seeded.mjs');const html=fs.readFileSync(root+'/index.html','utf8');
  const T=boot(html,17,{requestAnimationFrame:()=>0}).T;
  if(fs.existsSync(usp)){T.S=T.upgradeSave(JSON.parse(fs.readFileSync(usp,'utf8')));console.log('using the user save:',T.S.yr,T.S.ph,Math.round(T.S.pts))}
  else{T.newDynasty('Spend Coach',14);playSeasons(T,1);T.fundAdd(500,'Staged','other');console.log('staged save:',T.S.yr,T.S.ph)}
  const S=T.S;S.opt={...(S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};if(S.pol)S.pol.dem=null;
  S.bst.lv.st=4;S.spd.t.f_st=2;S.spd.t.r_qb=1;S.spd.b.d_vb={t:1,y:S.yr+1}; // a maxed line with prestige levels and a project under way, to show them
  const save1=JSON.stringify(S);
  const b=await chromium.launch();const errs=[];let k=0;const shot=async(p,n)=>{if(out)await p.screenshot({path:out+String(++k).padStart(2,'0')+'-'+n+'.png'})};
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-v1',s);if(!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}))},save1);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/three|cdn|ERR_|Failed to load resource/i.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)errs.push('FAIL '+m)};
  const has=async s=>!!(await p.$(s)),tap=async s=>{await p.tap(s);await p.waitForTimeout(280)};
  const small=async(s,n)=>{const z=(await p.$$eval(s,els=>els.filter(e=>e.offsetParent!==null).map(e=>{const r=e.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))}))).filter(v=>v<44);if(z.length)errs.push(`${n}: ${z.length} tap targets under 44px (${z.slice(0,4).join(',')})`);return z.length};
  const wide=async n=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1))errs.push('sideways scroll: '+n)};
  const text=async s=>(await p.textContent(s).catch(()=>'')||'').replace(/\s+/g,' ').trim();
  const top=async()=>{await p.evaluate(()=>{const m=document.getElementById('main');if(m)m.scrollTop=0;window.scrollTo(0,0)});await p.waitForTimeout(100)};
  const to=async sel=>{await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.scrollIntoView({block:'start'})},sel);await p.waitForTimeout(150)};
  const st=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')));
  await tap('[data-a=tab][data-v=legacy]');ok(await has('[data-a=mnrow][data-v="legacy:spend"]'),'Program menu: an Upgrades & projects row');await shot(p,'program-home');await small('.mn-row','program rows');
  await tap('[data-a=mnrow][data-v="legacy:spend"]');let t=await text('#main');ok(/Program fund/.test(t)&&/Best buys/.test(t)&&/Tiers owned/.test(t),'the page draws');
  await shot(p,'spend-top');await wide('spend');await small('.sp-chips button','area chips');await small('.sc-tog','AD switch');await small('.sp-sw .sc-seg button','sweep');
  await to('.sp-l');await shot(p,'spend-best');await small('.sp-b','buy buttons');
  const s0=await st(),b0=await p.$eval('.sp-l [data-a=spbuy]:not([disabled]), .sp-l [data-a=bstup]:not([disabled])',e=>e.getAttribute('data-a')+':'+e.getAttribute('data-v')).catch(()=>'');
  if(b0){await tap(`.sp-l [data-a="${b0.split(':')[0]}"][data-v="${b0.split(':')[1]}"]`);const s1=await st();ok(s1.pts<s0.pts,`best buy ${b0}: fund ${Math.round(s0.pts)} -> ${Math.round(s1.pts)}`);ok(s1.fund.log[0].n<0,'its ledger line: '+s1.fund.log[0].tx)}
  for(const a of ['fac','pos','med','rec','gd','stf','stad','camp','sch','ssn']){await top();await tap(`.sp-chips [data-v=${a}]`);await to('.sp-l');t=await text('.sp-l');ok(t.length>60&&!/undefined|NaN/.test(t),'area '+a+': '+t.slice(0,70));await wide(a);await small('.sp-b','buttons '+a);
    if(['fac','pos','stad','ssn'].includes(a))await shot(p,'spend-'+a)}
  await top();await tap('.sp-chips [data-v=pos]');const s2=await st();await to('.sp-l');await tap('[data-a=spbuy][data-v=r_ol]');const s3=await st();ok(s3.spd.t.r_ol===1&&s3.pts<s2.pts,'offensive line room tier 1 bought');
  await top();await tap('.sp-chips [data-v=ssn]');await to('.sp-l');await tap('[data-a=sprc][data-v=din]');ok((await st()).spd.rc.din.n===1,'a donor dinner');
  await top();await tap('[data-a=spauto]');ok((await st()).spd.auto===1,'the AD spends surplus: on');await tap('[data-a=spauto]');ok((await st()).spd.auto===0,'and off');
  await tap('.sp-sw [data-v="600"]');ok((await st()).spd.sw===600,'reserve sweep 600');await shot(p,'spend-settings');await tap('.sp-sw [data-v="0"]');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('h2')].find(h=>/Recent purchases/.test(h.textContent));if(e)e.scrollIntoView()});await shot(p,'spend-log');
  await tap('[data-a=mnrow][data-v="legacy:boost"]');t=await text('#main');ok(/Upgrades & projects/.test(t)&&await has('[data-a=mnrow][data-v="legacy:spend"]'),'Budget & facilities links to the page');await shot(p,'budget-top');
  ok(/Build level 7|Level 7 costs/.test(t)&&/Level 6:/.test(t),'a maxed stadium line shows its next prestige level');
  await p.evaluate(()=>{const e=[...document.querySelectorAll('.fac')].pop();if(e)e.scrollIntoView()});await shot(p,'budget-stadium');await small('.fac .btn','facility buttons');await small('.upg .up .btn','upgrade buttons');
  await p.evaluate(()=>{const e=document.querySelector('.upg');if(e)e.scrollIntoView()});await shot(p,'budget-upgrades');ok(await has('.upg [data-v="legacy:spend"]'),'maxed program upgrades: Keep going');
  await top();await tap('[data-a=mnback]');await tap('[data-a=mnrow][data-v="legacy:econ"]');ok(await has('#main [data-v="legacy:spend"]'),'School dashboard links to the page');
  await to('#main [data-v="legacy:spend"]');await shot(p,'school-link');
  console.log('ERRORS',errs.length,errs);await b.close();process.exit(errs.length?1:0)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
