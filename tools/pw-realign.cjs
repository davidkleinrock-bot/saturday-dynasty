// Phone check (390x844) of the real league: the setup school picker with conference tabs, conference standings,
// Top 25 and scores in the League section, and an older save rolled into the real league.
// Usage: node tools/pw-realign.cjs [screenshot-dir] [72-team save JSON (optional)]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/realign-shots')+'/';
const savePath=process.argv[3]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty.json';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();
  const page=async(save)=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(s&&!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save||null);
    const p=await ctx.newPage();p.errs=[];p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_NAME|net::/.test(m.text()))p.errs.push(m.text())});p.on('pageerror',e=>p.errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);return p};
  const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||document.body.scrollWidth>innerWidth+1);
  // 1. setup picker
  {const p=await page(null),tap=async(s,w=450)=>{await p.tap(s);await p.waitForTimeout(w)};
    await p.fill('#cname','Realign Coach');await tap('[data-a=su][data-v="st:1"]',700);
    const chips=await p.$$eval('.setup .chips .chip[data-v^="cf:"]',L=>L.map(x=>x.textContent.trim()));
    ok(chips.join('|')==='SEC|Big Ten|ACC|Big 12|Pac-12|Mountain West|American|Sun Belt|MAC|C-USA|Independent','conference tabs: '+chips.join(', '));
    const names=async()=>p.$$eval('.pkl .pk .t',L=>L.map(x=>x.textContent));
    let L=await names();ok(L.length===16&&L.includes('Alabama')&&L.includes('Texas A&M')&&L.includes('South Carolina')&&L.includes('Auburn'),'SEC tab: 16 schools incl. Auburn, Texas A&M, South Carolina');
    await p.screenshot({path:out+'01-setup-sec.png'});ok(!(await wide(p)),'no sideways scroll (SEC)');
    await tap('[data-a=su][data-v="cf:8"]',600);L=await names();ok(L.length===17&&L.includes('Clemson')&&L.includes('Stanford')&&L.includes('Southern Methodist'),'ACC tab: 17 schools incl. Clemson');
    const clem=await p.$$eval('.pkl .pk',L=>{const x=L.find(e=>e.querySelector('.t').textContent==='Clemson');return x&&x.dataset.v});
    await tap(`[data-a=su][data-v="${clem}"]`,800);await p.screenshot({path:out+'02-setup-acc-clemson.png'});
    const det=await p.textContent('#pkd');ok(/South Carolina/.test(det)&&/Palmetto Lantern/.test(det),'Clemson detail names South Carolina and the trophy');
    // the tab row scrolls sideways inside itself, the page does not
    const sc=await p.$eval('.setup .chips',e=>({sw:e.scrollWidth,cw:e.clientWidth}));ok(sc.sw>sc.cw,'chip row scrolls on its own ('+sc.sw+' > '+sc.cw+')');
    await p.$eval('.setup .chips .chip[data-v="cf:16"]',e=>e.scrollIntoView({inline:'center'}));await tap('[data-a=su][data-v="cf:16"]',600);
    L=await names();ok(L.join(',')==='Notre Dame,Connecticut','Independent tab: Notre Dame, Connecticut');await p.screenshot({path:out+'03-setup-independent.png'});
    ok(!(await wide(p)),'no sideways scroll (picker)');
    await tap('[data-a=su][data-v="cf:8"]',500);await tap(`[data-a=su][data-v="${clem}"]`,500);
    await tap('[data-a=su][data-v="st:2"]',500);const t0=Date.now();await tap('[data-a=start]',300);await p.waitForSelector('header.top .mnb',{timeout:15000});
    console.log('     start dynasty took '+(Date.now()-t0)+' ms');
    // 2. League: standings, Top 25, scores
    await tap('nav .sb-t[data-v=league]',600);await p.screenshot({path:out+'04-league-home.png'});
    await tap('#main .mn-row[data-v="league:conf"]',700);
    const sc2=await p.$$eval('#main .chips .chip',L=>L.map(x=>x.textContent.trim()));ok(sc2.length===11&&sc2.includes('ACC'),'standings tabs: '+sc2.join(', '));
    const rows=await p.$$eval('#main .list .li .t',L=>L.map(x=>x.textContent));ok(rows.length===17&&rows.some(t=>/Clemson/.test(t)),'ACC standings: 17 rows with Clemson');
    await p.screenshot({path:out+'05-standings-acc.png'});
    await tap('#main .chips .chip[data-v="c6"]',600);ok((await p.$$('#main .list .li')).length===16,'SEC standings: 16 rows');await p.screenshot({path:out+'06-standings-sec.png'});
    await p.$eval('#main .chips .chip[data-v="c16"]',e=>e.scrollIntoView({inline:'center'}));await tap('#main .chips .chip[data-v="c16"]',600);
    ok(/no conference schedule/.test(await p.textContent('#main')),'independents tab explains no title game');await p.screenshot({path:out+'07-standings-ind.png'});
    ok(!(await wide(p)),'no sideways scroll (standings)');
    await tap('.mn-sh .mn-bk',400);await tap('#main .mn-row[data-v="league:t25"]',700);await p.screenshot({path:out+'08-top25.png'});
    await tap('.mn-sh .mn-bk',400);await tap('#main .mn-row[data-v="league:scores"]',700);await p.screenshot({path:out+'09-scores.png'});ok(!(await wide(p)),'no sideways scroll (scores)');
    // sim a few weeks by tapping, and time each tap
    await tap('nav .sb-t[data-v=home]',500);await p.screenshot({path:out+'09b-home.png'});const ms=[];
    for(let i=0;i<6;i++){const t=await p.evaluate(()=>{const b=document.querySelector('.mn-foot .cta [data-a=sim],.mn-foot .cta [data-a=adv]');if(!b)return -1;const t=performance.now();b.click();return Math.round(performance.now()-t)});
      if(t<0){await p.screenshot({path:out+'09c-stuck.png'});break}ms.push(t);await p.waitForTimeout(400);
      for(let k=0;k<6;k++){const x=await p.$('[data-a=shskip],[data-a=done]');if(!x)break;await x.tap().catch(()=>{});await p.waitForTimeout(250)}
      await tap('nav .sb-t[data-v=home]',300).catch(()=>{})}
    console.log('     week taps: '+ms.join(', ')+' ms');
    await tap('nav .sb-t[data-v=league]',500);await tap('#main .mn-row[data-v="league:conf"]',700);await p.screenshot({path:out+'10-standings-after-weeks.png'});
    ok(!p.errs.length,'no console errors (new dynasty) '+p.errs.join(' | '))}
  // 3. an older save after its rollover into the real league
  if(fs.existsSync(savePath)){const {T,store}=await import(root+'/tools/smoke.mjs');store['saturday-dynasty-v1']=fs.readFileSync(savePath,'utf8');T.S=T.loadLocal();
    const yr=T.S.yr;let g=0;while(T.S.yr===yr&&g++<400){const S=T.S;if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound()}
    T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};const p=await page(JSON.stringify(T.S)),tap=async(s,w=450)=>{await p.tap(s);await p.waitForTimeout(w)};
    await p.screenshot({path:out+'11-oldsave-hub.png'});
    await tap('nav .sb-t[data-v=league]',600);await tap('#main .mn-row[data-v="league:news"]',700);
    ok(/Realignment/.test(await p.textContent('#main')),'news shows the realignment');await p.screenshot({path:out+'12-oldsave-news.png'});
    await tap('.mn-sh .mn-bk',400);await tap('#main .mn-row[data-v="league:conf"]',700);
    const on=await p.$eval('#main .chips .chip.on',e=>e.textContent.trim());ok(on==='SEC','Georgia opens on the SEC standings');
    ok((await p.$$('#main .list .li')).length===16,'16 SEC schools');await p.screenshot({path:out+'13-oldsave-sec.png'});ok(!(await wide(p)),'no sideways scroll (old save)');
    ok(!p.errs.length,'no console errors (old save) '+p.errs.join(' | '))}
  await b.close();console.log('REALIGN PHONE OK')})().catch(e=>{console.error(e);process.exit(1)});
