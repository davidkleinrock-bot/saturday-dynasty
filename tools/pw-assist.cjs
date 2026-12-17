// Phone walkthrough (390x844, flat 2D field) of the assistant recruiting strategy: the This week panel row, the
// Assistant strategy page (presets, star floor, position priorities, home-region focus), a pinned prospect the
// assistants leave alone, the weekly summary line after a simmed week, tap target sizes, and the weekly sim loop
// (no more than 6 taps). Zero console errors.
// Usage: node tools/pw-assist.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/assist-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Assist Coach',30);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};T.autoRecruit();
  const pre=JSON.stringify(T.S);
  const b=await chromium.launch();const errs=[];
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},pre);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=380)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  const small=async sel=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:e.textContent.trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&(x.h<44||x.w<44)),sel);
  const sv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')));
  // ---- Recruiting home: the strategy row on the This week panel ----
  await tap('nav.secbar .sb-t[data-v=recruit]',500);ok(await has('.rwk .rwa'),'This week panel has the assistant Strategy row');
  ok((await txt('.rwk .rwa')).includes('Balanced'),'it starts on Balanced: '+await txt('.rwk .rwa'));
  await p.$eval('.rwk .rwa',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await shot('01-recruit-home');
  {const sm=await small('.rwk .rwa,.rwk .btn');ok(!sm.length,'panel tap targets 44px+ '+JSON.stringify(sm))}
  // ---- strategy page ----
  await tap('.rwk .rwa',450);ok((await txt('.mn-sh h1'))==='Assistant strategy','the row opens the Assistant strategy page');
  ok((await p.$$('.asp')).length===5,'five presets listed');await shot('02-strategy');
  {const sm=await small('.asp,.asps button,.seg button,.tgl,.acts .btn,.mn-bk');ok(!sm.length,'strategy page tap targets 44px+ '+JSON.stringify(sm))}
  await tap('.asp[data-v=up]',450);ok(await has('.asp.on[data-v=up]'),'Long-term upside selected');
  await tap('[data-a=rgyf][data-v="3"]');ok(await has('[data-a=rgyf][data-v="3"].on'),'star floor 3★+');
  for(const q of ['QB','CB','S'])await tap(`[data-a=rgyp][data-v=${q}]`,250);await tap('[data-a=rgyp][data-v=WR]',300);
  ok((await p.$$('.asps button.on')).length===3,'three position priorities; a fourth is refused');
  await tap('[data-a=rgyh]');ok(await has('.tgl.on[data-a=rgyh]'),'home-region focus on');
  await p.evaluate(()=>{const m=document.getElementById('main');if(m)m.scrollTop=9999});await p.waitForTimeout(200);await shot('03-strategy-tuned');
  {const s=await sv();ok(s.rw.as.k==='up'&&s.rw.as.fl===3&&s.rw.as.pos.join()==='QB,CB,S'&&s.rw.as.home===1,'the choices are saved: '+JSON.stringify(s.rw.as))}
  await tap('[data-a=rasst]',400);ok((await sv()).rw.auto===1,'assistants switched on from the strategy page');
  await tap('.mn-sh .mn-bk',400);ok((await txt('.rwk .rwa')).includes('Long-term upside'),'panel shows the new strategy: '+await txt('.rwk .rwa'));
  // ---- pin a prospect (a 2★ the 3★+ floor would never keep) ----
  // the assistants filled the board, so make room first: remove one name from his page, as a player would
  await tap('.mn-row[data-v="recruit:board"]',450);{const id=await p.$eval('.rlist .prw[data-a=ropen]:not(.mine)',e=>e.dataset.v);await tap(`.rlist .prw[data-a=ropen][data-v="${id}"]`,450);
    await p.$eval('[data-a=rx]',e=>e.scrollIntoView({block:'center'}));await tap('[data-a=rx]',450)}
  await tap('[data-a=rt][data-v=find]',450);await tap('[data-a=rfo]',350);await p.selectOption('[data-rf=rs]','2');await p.waitForTimeout(350);
  const pid=+(await p.$eval('.rlist .prw[data-a=ropen]',e=>e.dataset.v));ok(pid>0,'found a 2★ prospect to pin via the Stars filter');
  await tap(`.rlist .prw[data-a=ropen][data-v="${pid}"]`,450);
  ok(await has('[data-a=rfav]'),'his page is open');await tap('[data-a=rfav]',400);ok(await has('[data-a=rfav].on'),'pinned with the star');await shot('04-pinned');
  // ---- a simmed week: the summary line, the pin untouched ----
  await tap('nav.secbar .sb-t[data-v=home]',450);let taps=0;const sim=await p.$('[data-a=sim]')||await p.$('[data-a=adv]');await sim.tap();taps++;await p.waitForTimeout(700);
  for(let i=0;i<8;i++){if(await p.$('[data-a=sim]')||await p.$('[data-a=adv]'))break;const nx=await p.$('.shx')||await p.$('.fl-ft .btn.pri');if(!nx)break;await nx.tap();taps++;await p.waitForTimeout(450)}
  ok(taps<=6,'a simmed week takes '+taps+' tap(s) back to the next Sim');
  {const s=await sv(),q=s.pool.find(x=>x.i===pid);ok(q&&q.b&&q.fav,'the pinned 2★ is still on the board under a 3★+ floor');ok(s.rw.alog&&/^Assistants \(Long-term upside\)/.test(s.rw.alog.tx),'assistants ran with the strategy: '+s.rw.alog.tx);
    ok(s.pool.filter(x=>x.b&&!x.fav&&x.cm!==s.u).every(x=>x.st>=3),'every other board name meets the 3★+ floor')}
  await tap('nav.secbar .sb-t[data-v=recruit]',500);ok((await txt('.rwk .rwal')).startsWith('Assistants (Long-term upside)'),'the This week panel shows what the assistants did');
  await p.$eval('.rwk .rwa',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await shot('05-panel-summary');
  if(await has('.mn-row[data-v="recruit:sum"]')){await tap('.mn-row[data-v="recruit:sum"]',450);ok((await txt('.rsum')).includes('Assistants (Long-term upside)'),'Last week lists the assistants line');await shot('06-last-week')}
  await b.close();
  ok(!errs.length,'no console errors'+(errs.length?': '+errs.join(' | '):''));
  console.log('assistant walkthrough OK · screenshots in '+out)})().catch(e=>{console.error(e);process.exit(1)});
