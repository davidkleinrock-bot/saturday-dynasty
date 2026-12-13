// Phone walkthrough of the "feel" round: live game with the composure meter, then swipe through weekly recaps.
// Usage: node tools/pw-feel.cjs [screenshot-dir]   (needs playwright; screenshots are optional)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Swipe Coach',30);while(!T.uGame())T.completeRound();if(T.S.rw)T.S.rw.auto=1;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s)},save);
  const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())}) // the three.js CDN may be unreachable; the 2D field covers it;p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  const cdp=await ctx.newCDPSession(p);
  const swipe=async(x0,y0,x1,y1)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/8,y:y0+(y1-y0)*i/8}]});await p.waitForTimeout(16)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(450)};
  const kind=async()=>p.evaluate(()=>{const s=document.querySelector('.show');return s?(/s-(\w+)/.exec(s.className)||[])[1]+':'+(document.querySelector('.fl-hint')||{}).textContent:null});
  await shot('01-hub');
  // live game
  await p.tap('[data-a=play]');await p.waitForTimeout(300);await p.tap('.intro');await p.waitForTimeout(300);
  const seen=[];let shots=0,rat=0;
  for(let i=0;i<230;i++){const st=await p.evaluate(()=>{const m=document.querySelector('.momb');return{over:!!document.querySelector('[data-a=done]'),half:!!document.querySelector('[data-a=gdhalf]'),who:m?m.querySelector('.mwho').textContent:'',w:m?m.querySelector('.mtr i').style.width:'',cls:m?m.className:'',inf:(document.querySelector('.inf b')||{}).textContent}});
    if(st.over)break;if(st.half){await shot('03-half');await p.tap('[data-a=gdhalf]');continue}
    seen.push(st.who+' '+st.w);
    if(i===3)await shot('02-game-start');
    if(/roll/.test(st.cls)&&shots<2){shots++;await shot('02-game-swing'+shots)}
    if(/Composure|rattled|Starters/.test(st.inf||'')&&rat<2){rat++;await shot('02-game-info'+rat)}
    const sel=await p.$('.call.sg')?'.call.sg':'.call';await p.tap(sel);await p.waitForTimeout(40)}
  console.log('composure readings',[...new Set(seen)].slice(0,40).join(' | '));
  console.log('log lines',await p.evaluate(()=>[...document.querySelectorAll('.log span')].map(x=>x.textContent).filter(t=>/rattled|confidence|settled|second string|starters/.test(t)).join(' / ')));
  if(!(await p.$('[data-a=done]'))){await p.tap('[data-a=fin]');await p.waitForTimeout(300)}
  await shot('04-final');await p.tap('[data-a=done]');await p.waitForTimeout(500);
  // recap: swipe through
  console.log('recap 1 first',await kind());
  await swipe(320,430,70,440);const k2=await kind();await swipe(70,430,320,440);const k1=await kind();console.log('swipe fwd ->',k2,' back ->',k1);
  await swipe(200,600,200,300);console.log('after vertical drag',await kind());
  await p.tap('.fl-ft .btn.pri');await p.waitForTimeout(300);console.log('after Next tap',await kind());
  if(await p.$('.fl-prev')){await p.tap('.fl-prev');await p.waitForTimeout(300);console.log('after Back tap',await kind())}
  {const ks=[];let k,g=0;while((k=await kind())&&g++<12){ks.push(k);await shot('05-w1-'+k.split(':')[0]);if(k.startsWith('t25')){await p.waitForTimeout(5400);await shot('05-w1-t25-done')}await swipe(320,430,70,440)}console.log('recap 1',ks.join(' , '))}
  await p.waitForTimeout(300);await shot('06-hub-after');
  const allk=new Set();let one1=0;
  for(let w=0;w<9;w++){const sim=await p.$('[data-a=sim]')||await p.$('[data-a=adv]');if(!sim)break;await sim.tap();await p.waitForTimeout(350);
    const first=await kind();if(!first){console.log('no show week',w);continue}
    const ks=[];let k,g=0;while((k=await kind())&&g++<12){const n=k.split(':')[0];ks.push(n);if(!allk.has(n)){allk.add(n);await shot('07-'+n)}await swipe(320,430,70,440)}
    console.log('week',w,ks.join(','));
    if(ks.includes('rec')){const one=await p.$('.fl-r1');console.log('  hub one-liner:',one?await one.textContent():'(visit card or none)');if(one&&!one1){one1=1;await shot('08-hub-oneline')}}}
  // settings
  await p.tap('nav [data-v=legacy]');await p.waitForTimeout(300);await p.tap('.mn-row[data-v="legacy:set"]');await p.waitForTimeout(300);await shot('09-settings');
  await p.tap('.fl-set .tgl');await p.waitForTimeout(200);console.log('options after toggle',JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).opt)));
  console.log('page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
