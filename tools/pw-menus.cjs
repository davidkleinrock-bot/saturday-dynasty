// Phone walkthrough of the section navigation at 390x844 (flat 2D field): every section home (feature card + menu
// rows), every menu row opened and backed out of, the status strip, the feature card (dots, swipe), and a full
// recruiting week done only through the new screens (scout, call, offer, visit), then the week simmed from Coach
// Central. Records each section home's scroll height (target: under ~1.3 screens). Zero console errors.
// Usage: node tools/pw-menus.cjs [screenshot-dir]   (needs playwright)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/menus-shots/pw')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Menu Coach',14);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};
  T.autoRecruit();T.S.rw.auto=0;
  // play on to a week with a home game, so official visits are open
  for(let i=0;i<12;i++){const g=T.uGame();if(i>=2&&g&&g.h===T.S.u)break;if(g)T.act('sim');else T.completeRound()}
  ok(T.uGame()&&T.uGame().h===T.S.u,'staged a home game week');T.UI.show=null;
  // make sure at least one board prospect has us in his top 5 without an offer yet, so the visit can be booked
  {const p=T.S.pool.find(q=>q.b&&q.cm==null&&!q.lo&&!q.of&&!q.v&&q.sg>=1&&(T.ranks(q).findIndex(x=>x.id===T.S.u)+1||99)<=5)||T.S.pool.find(q=>q.b&&q.cm==null&&!q.lo&&!q.v);
    p.of=0;p.v=0;p.sc=0;p.ac=0;p.sl=0;p.sw=0;p.sg=Math.max(1,p.sg);p.ui=Math.max(p.ui,...T.ranks(p).map(x=>x.v))+1;p.fav=1;}
  T.S.hrs=Math.max(T.S.hrs,30);const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem('saturday-dynasty-slots'))localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const shot=async n=>{await p.screenshot({path:out+n+'.png'})};const tap=async(sel,w=350)=>{await p.tap(sel);await p.waitForTimeout(w)};
  const has=s=>p.$(s).then(Boolean),txt=s=>p.textContent(s).then(t=>(t||'').replace(/\s+/g,' ').trim());
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  ok(await has('nav.secbar .sb-t.on[data-v=home]'),'opens on Coach Central with the section bar');
  ok(!(await has('nav:not(.secbar)')),'no bottom nav: the section bar is the only navigation');
  ok(await has('.mn-foot .cta [data-a=sim]')&&await has('.mn-foot .mstrip'),'Coach Central keeps the Play/Sim bar above the status strip');
  // every section home
  const H={};const secs=await p.$$eval('nav.secbar .sb-t',L=>L.map(x=>x.dataset.v));ok(secs.length===6,'six sections: '+secs.join(', '));
  for(const s of secs){await tap(`nav.secbar .sb-t[data-v=${s}]`,450);
    ok(await has('#main .mn-fc')&&(await p.$$('#main .mn-row')).length>=3,`${s}: one feature card and a short list of menu rows`);
    const [sh,ch]=await p.evaluate(()=>{const m=document.getElementById('main');return[m.scrollHeight,m.clientHeight]});H[s]=+((sh-ch+844)/844).toFixed(2);
    await shot('home-'+s);
    // open every row, check it is its own page with a back control (or another section), then come back
    const rows=await p.$$eval('#main .mn-row',L=>L.map(x=>[x.dataset.a,x.dataset.v,x.querySelector('b').textContent]));
    for(const [a,v,n] of rows){await tap(`nav.secbar .sb-t[data-v=${s}]`,200);await tap(`#main .mn-row[data-a="${a}"][data-v="${v}"]`,350);
      const sub=await has('.mn-sh .mn-bk'),on=await p.$eval('nav.secbar .sb-t.on',e=>e.dataset.v);
      ok(sub||(a==='tab'&&on===v),`${s} > ${n}: opens ${sub?'a sub page with Back':'the '+on+' section'}`);
      ok((await p.$eval('#main',e=>e.textContent.trim().length))>20,`${s} > ${n}: page has content`);
      if(sub){await tap('.mn-sh .mn-bk',300);const back=await has('#main .mn-fc')||await has('.mn-sh');ok(back,`${s} > ${n}: Back works`)}}}
  // tap targets on the new screens: 44px or more both ways
  const small=async()=>p.evaluate(()=>[...document.querySelectorAll('.mn-row,.ms-c,.sb-t,.sb-ar,.mn-dots button,.mn-bk,.rpa,.rwc,.rwm,.chips.rch .chip,.seg.rpt button,.rpage .rb')].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:e.textContent.trim().slice(0,14),w:Math.round(r.width),h:Math.round(r.height)}}).filter(x=>x.w&&(x.h<44||x.w<44)));
  console.log('section home heights (screens):',JSON.stringify(H));
  for(const [s,h] of Object.entries(H))ok(h<=1.3,`${s} home fits in ${h} screens (target under 1.3)`);
  // section bar arrows and re-tapping the current tab
  await tap('nav.secbar .sb-t[data-v=team]');await tap('nav.secbar .sb-ar.nx');ok(await p.$eval('nav.secbar .sb-t.on',e=>e.dataset.v)==='legacy','right arrow moves to the next section');
  await tap('nav.secbar .sb-ar.pv');ok(await p.$eval('nav.secbar .sb-t.on',e=>e.dataset.v)==='team','left arrow moves back');
  await tap('#main .mn-row[data-v="team:dep"]');await tap('nav.secbar .sb-t.on');ok(await has('#main .mn-fc')&&!(await has('.mn-sh')),'tapping the current section returns to its home');
  // feature card: dots and a swipe move it without a re-render; tapping a slide opens it
  await tap('nav.secbar .sb-t[data-v=league]',400);const fc='#main .mn-fc';const n=+(await p.$eval(fc,e=>e.dataset.n));ok(n>=2,'League feature card has '+n+' stories');
  await tap(`${fc} .mn-dots button:nth-child(2)`,600);ok((await p.$eval(fc,e=>e.dataset.i))==='1','tapping a dot shows that story');
  const bx=await p.$eval(fc,e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]});
  await p.mouse.move(bx[0]+bx[2]*.8,bx[1]+bx[3]*.4);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(bx[0]+bx[2]*(.8-.07*i),bx[1]+bx[3]*.4);await p.mouse.up();await p.waitForTimeout(600);
  ok((await p.$eval(fc,e=>e.dataset.i))==='2','swiping left moves to the next story, and is not taken as a tap');ok(!(await has('.mn-sh')),'the swipe did not open the story');
  await shot('league-feature-swiped');
  await tap(`${fc} .mn-fs[data-i],${fc} .mn-fs:nth-child(3)`,400);ok(await has('.mn-sh .mn-bk'),'tapping the story opens its page');
  // status strip: each cell jumps to where you act on it
  const cells=await p.$$eval('.mstrip .ms-c',L=>L.map(x=>[x.dataset.a,x.dataset.v,x.getAttribute('aria-label')]));ok(cells.length>=2,'status strip: '+cells.map(c=>c[2]).join(' | '));
  for(const [a,v,l] of cells){await tap(`.mstrip .ms-c[data-a="${a}"][data-v="${v}"]`,350);const on=await p.$eval('nav.secbar .sb-t.on',e=>e.dataset.v);
    ok(a==='tab'?on===v:a==='pgo'?on==='legacy':on==='home',`strip "${l}" jumps to ${on}`)}
  // ---- a full recruiting week through the new screens ----
  await tap('nav.secbar .sb-t[data-v=recruit]',450);ok(await has('#main .rwk'),'Recruiting home shows the This week panel');
  {const sm=await small();ok(!sm.length,'section bar, rows, panel and strip tap targets are 44px+ '+JSON.stringify(sm))}
  const h0=+(await txt('.rwk .big')).match(/\d+/)[0];await shot('recruit-home');
  await tap('.rwk .rwc[data-v="recruit:board"]',400);ok(await has('.chips.rch .chip.on[data-v=board]'),'This week > Calls opens the board with the Board chip on');
  for(const k of ['offers','visits','class','find','board']){await tap(`.chips.rch [data-v=${k}]`,300);ok(await has(`.chips.rch .chip.on[data-v=${k}]`),'board chip '+k)}
  await shot('recruit-board');
  // the favourite we staged sorts to the top
  await tap('.rlist .prw',450);ok(await has('.rpage .rpas'),'a prospect opens as his own page with big action buttons');await shot('prospect');
  {const sm=await small();ok(!sm.length,'prospect page tap targets are 44px+ '+JSON.stringify(sm))}
  const hrs=async()=>+(await txt('.mstrip .ms-c[data-v=recruit] b')).match(/\d+/)[0];
  let H1=await hrs();await tap('.rpas [data-a=rsc]',400);let H2=await hrs();ok(H2===H1-2,`Scout costs 2h (${H1} -> ${H2})`);
  await tap('.seg.rpt [data-v=con]',250);const freeCall=await p.$('.rgrid.c4 .rb:not([disabled])');await freeCall.tap();await p.waitForTimeout(350);
  ok(await has('.rgrid.c4 .rb.on'),'a weekly call is set');let H3=await hrs();ok(H3<H2,`the call takes hours (${H2} -> ${H3})`);
  await tap('.rpas [data-a=ro]',400);ok(await has('.rpas [data-a=rpull]'),'Offer made: the tile shows Offered (tap to pull)');let H4=await hrs();ok(H4===H3-1,'Offer costs 1h');
  const vis=await p.$('.rpas [data-a=rvis]');const vdis=await vis.getAttribute('disabled');const why=await p.$$eval('.rpw p',L=>L.map(x=>x.textContent));
  ok(vdis===null,'Visit is open after the offer'+(why.length?' ('+why.join(' / ')+')':''));await vis.tap();await p.waitForTimeout(400);
  ok(await has('.rpas [data-a=rvis].on'),'official visit booked');ok(await hrs()===H4-6,'visit costs 6h');await shot('prospect-week-done');
  // disabled actions say why
  await p.evaluate(()=>{document.querySelectorAll('.seg.rpt [data-v=pitch]').forEach(x=>x.click())});await p.waitForTimeout(300);await tap('.seg.rseg [data-v=hard]',300);await shot('prospect-pitch');
  await tap('.mn-sh .mn-bk',400);ok(await has('.chips.rch'),'Back returns to the board');
  await tap('.mn-sh .mn-bk',400);ok(await has('#main .rwk'),'Back again: Recruiting home');const h1=+(await txt('.rwk .big')).match(/\d+/)[0];ok(h1<h0,`hours left went down on the panel (${h0} -> ${h1})`);
  ok((await txt('.rwk .rwc[data-v="recruit:visits"] b')).startsWith('1/'),'panel counts the booked visit');
  // ---- sim the week from Coach Central: the weekly loop ----
  const wk0=await txt('header.top .phc');let taps=0;await tap('nav.secbar .sb-t[data-v=home]',400);taps++;
  await tap('.mn-foot .cta [data-a=sim]',900);taps++;
  for(let i=0;i<3&&!(await has('#main .mn-fc'));i++){const x=await p.$('.shx,[data-a=shx],[data-a=gdx]');if(!x)break;await x.tap();taps++;await p.waitForTimeout(400)}
  if(await has('.mn-foot .cta [data-a=adv]')){await tap('.mn-foot .cta [data-a=adv]',900);taps++}
  const wk1=await txt('header.top .phc');ok(wk1!==wk0,`the week moved on (${wk0} -> ${wk1}) in ${taps} taps from another section`);ok(taps<=6,'weekly loop is 6 taps or fewer');
  await shot('hub-after-week');
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,'no sideways scroll');
  console.log('HEIGHTS',JSON.stringify(H));console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
