// Phone check (390x844) for the league sliders and the synthesized sound layer.
// Usage: node tools/pw-sound.cjs [screenshot-dir]   (needs playwright; the 3D library is not needed: gfx is '2d')
// Walks: settings (sliders, Sound / Haptics toggles) -> one tap to start a game (that tap unlocks audio) ->
// a few snaps and a simmed drive -> mute and unmute in the game day options -> final whistle -> back to the hub.
// It listens to the game's output with an AnalyserNode, so "is there sound / is it silent" is measured, not assumed.
const {chromium}=require('playwright');const path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
(async()=>{
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Sound Coach',30);while(!T.uGame())T.completeRound();T.S.opt.gfx='2d';if(T.S.rw)T.S.rw.auto=1;const save=JSON.stringify(T.S);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{if(!localStorage.getItem("saturday-dynasty-slots"))localStorage.setItem("saturday-dynasty-slots",JSON.stringify({v:1,act:null,L:[],open:1,del:[]})); // open straight to the dynasty (skip the Dynasty menu)
    if(!localStorage.getItem('saturday-dynasty-v1'))localStorage.setItem('saturday-dynasty-v1',s);
    window.__buzz=[];try{navigator.vibrate=p=>{window.__buzz.push(p);return true}}catch(e){}},save);
  const p=await ctx.newPage();const errs=[],fails=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  const chk=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails.push(m)};
  const shot=async n=>{if(out)await p.screenshot({path:out+n+'.png'})};
  const opt=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).opt);
  const sfx=()=>p.evaluate(()=>{const X=window.__SFX;return{ac:!!X.ac,state:X.ac?X.ac.state:null,bed:!!X.bed,live:X.live.size,out:X.out?X.out.gain.value:null,n:{...X.n},tm:X.tm.size}});
  // loudest sample and average level seen over `ms`
  const hear=ms=>p.evaluate(async ms=>{const X=window.__SFX;if(!X.ac)return{peak:0,rms:0};if(!X.__an){X.__an=X.ac.createAnalyser();X.__an.fftSize=2048;X.out.connect(X.__an)}const d=new Float32Array(2048);let peak=0,sq=0,n=0;const t0=performance.now();
    while(performance.now()-t0<ms){X.__an.getFloatTimeDomainData(d);for(const v of d){peak=Math.max(peak,Math.abs(v));sq+=v*v;n++}await new Promise(r=>setTimeout(r,40))}return{peak:+peak.toFixed(3),rms:+Math.sqrt(sq/n).toFixed(4)}},ms);
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);
  chk(!(await sfx()).ac,'page load: no AudioContext before a gesture');
  // ---- settings
  await p.tap('[data-a=tab][data-v=legacy]');await p.waitForTimeout(250);await p.tap('.mn-row[data-v="legacy:set"]');await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('.sl-card').previousElementSibling.scrollIntoView({block:'start'}));await p.waitForTimeout(200);await shot('01-settings-sliders');
  const w=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,vw:innerWidth,rows:[...document.querySelectorAll('.sl-in')].map(e=>Math.round(e.getBoundingClientRect().height)),tg:[...document.querySelectorAll('[data-a=sfxopt]')].map(e=>Math.round(e.getBoundingClientRect().height))}));
  chk(w.sw<=w.vw,'settings: no sideways scroll at 390px');chk(w.rows.length===5&&w.rows.every(h=>h>=44),'five sliders, each a 44px+ touch target ('+w.rows+')');chk(w.tg.length===2&&w.tg.every(h=>h>=44),'Sound and Haptics toggles are 44px+ ('+w.tg+')');
  const bb=await p.locator('[data-sl=ups]').boundingBox();await p.touchscreen.tap(bb.x+8,bb.y+bb.height/2);await p.waitForTimeout(250);
  chk((await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).set.ups))===0,'tapping the left end of Upsets stores Low');
  chk((await p.textContent('[data-slv=ups]'))==='Low','and the label reads Low');
  const b2=await p.locator('[data-sl=ups]').boundingBox();await p.touchscreen.tap(b2.x+b2.width/2,b2.y+b2.height/2);await p.waitForTimeout(250);
  chk((await p.evaluate(()=>JSON.parse(localStorage.getItem('saturday-dynasty-v1')).set.ups))===2,'tapping the middle puts it back on Standard');
  await p.evaluate(()=>document.querySelector('[data-a=sfxopt]').scrollIntoView({block:'center'}));await p.waitForTimeout(200);await shot('02-settings-sound');
  let o=await opt();chk(o.snd===1&&o.hap===1,'Sound and Haptics default to on');
  await p.tap('[data-a=sfxopt][data-v=snd]');await p.waitForTimeout(200);await p.tap('[data-a=sfxopt][data-v=hap]');await p.waitForTimeout(200);o=await opt();chk(o.snd===0&&o.hap===0,'both toggles switch off and save');await shot('03-settings-sound-off');
  await p.tap('[data-a=sfxopt][data-v=snd]');await p.waitForTimeout(200);await p.tap('[data-a=sfxopt][data-v=hap]');await p.waitForTimeout(200);o=await opt();chk(o.snd===1&&o.hap===1,'and back on');
  chk(!(await sfx()).bed,'toggling in settings starts no crowd outside a game');
  // ---- game: the Play tap is the unlocking gesture
  await p.tap('[data-a=tab][data-v=home]');await p.waitForTimeout(250);await p.tap('[data-a=play]');await p.waitForTimeout(500);
  let s=await sfx();chk(s.ac&&s.state==='running','the Play tap unlocks audio (context '+s.state+')');chk(s.bed,'entrance: the crowd bed is running');
  const hi=await hear(900);chk(hi.peak>.01,'entrance is audible (peak '+hi.peak+', rms '+hi.rms+')');await shot('04-intro');
  await p.tap('.intro');await p.waitForTimeout(250);const ko=await hear(700);s=await sfx();chk(s.n.whistle>=1&&s.n.roar>=1,'kickoff roar and whistle');chk(ko.peak>.02&&ko.peak<1,'kickoff level is audible and not clipping (peak '+ko.peak+')');
  let peak=0,snaps=0;
  for(let i=0;i<14;i++){if(await p.$('[data-a=done]'))break;if(await p.$('[data-a=gdhalf]')){await p.tap('[data-a=gdhalf]');continue}const sel=await p.$('.call.sg')?'.call.sg':'.call';await p.tap(sel);snaps++;const h=await hear(260);peak=Math.max(peak,h.peak)}
  s=await sfx();chk(snaps>=5&&s.n.whistle>=snaps-2,snaps+' snaps played, '+s.n.whistle+' whistles');chk(peak>.01&&peak<1,'snap sounds are audible and never clip (loudest sample '+peak+')');await shot('05-game');
  await p.evaluate(()=>window.__SFX.dbg('td'));const td=await hear(1900);chk(td.peak>.05&&td.peak<1,'staged touchdown: stinger over the roar is loud but does not clip (peak '+td.peak+')');chk((await p.evaluate(()=>window.__buzz)).some(x=>Array.isArray(x)&&x[0]===70),'and it buzzes');
  await p.evaluate(()=>window.__SFX.dbg('to',1));const to=await hear(900);chk(to.peak>.02&&to.peak<1,'staged turnover is audible (peak '+to.peak+')');await p.waitForTimeout(1200);
  const bed=await hear(1500);chk(bed.rms>.002&&bed.rms<.2,'the crowd bed sits under the game (rms '+bed.rms+')');
  if(await p.$('[data-a=drive]')){const n0=(await sfx()).n;await p.tap('[data-a=drive]');await p.waitForTimeout(300);const n1=(await sfx()).n;chk(n1.whistle+n1.drum-n0.whistle-n0.drum<=2,'a simmed drive voices one moment, not every snap')}
  // ---- mute in the game day options: instant silence
  await p.evaluate(()=>{const d=[...document.querySelectorAll('details')].find(x=>/Game day options/.test(x.textContent));if(d){d.open=true;d.scrollIntoView({block:'center'})}});await p.waitForTimeout(250);await shot('06-game-options');
  await p.tap('[data-a=sfxopt][data-v=snd]');s=await sfx();const q=await p.evaluate(()=>{const X=window.__SFX,d=new Float32Array(2048);return new Promise(r=>setTimeout(()=>{X.__an.getFloatTimeDomainData(d);r(Math.max(...d.map(Math.abs)))},120))});
  chk(s.out===0&&!s.bed&&s.live===0&&s.tm===0,'Sound off: output gain 0, bed and every voice stopped, nothing scheduled, as soon as the tap returns');chk(q<.001,'and the output is silent 120 ms later (peak '+q.toFixed(4)+')');
  await p.evaluate(()=>window.scrollTo(0,0));
  for(let i=0;i<3;i++){if(await p.$('[data-a=done]'))break;if(await p.$('[data-a=gdhalf]')){await p.tap('[data-a=gdhalf]');continue}await p.tap(await p.$('.call.sg')?'.call.sg':'.call');await p.waitForTimeout(120)}
  s=await sfx();chk(!s.bed&&s.live===0,'muted snaps make no sound');
  await p.evaluate(()=>{const e=document.querySelector('[data-a=sfxopt][data-v=snd]');if(e)e.scrollIntoView({block:'center'})});await p.tap('[data-a=sfxopt][data-v=snd]');await p.waitForTimeout(400);s=await sfx();chk(s.bed&&s.state==='running'&&s.out>0,'Sound back on: the crowd returns');
  // ---- finish: final whistle and buzz, then the hub is quiet
  if(!(await p.$('[data-a=done]'))){await p.evaluate(()=>{const e=document.querySelector('[data-a=fin]');if(e)e.scrollIntoView({block:'center'})});await p.tap('[data-a=fin]');await p.waitForTimeout(400)}
  const fin=await hear(1600);const bz=await p.evaluate(()=>window.__buzz);chk(bz.some(x=>Array.isArray(x)&&x[0]===220),'final whistle buzz ('+JSON.stringify(bz.slice(-3))+')');chk(fin.peak>.01,'final whistle is audible (peak '+fin.peak+')');await shot('07-final');
  await p.tap('[data-a=done]');await p.waitForTimeout(2600);s=await sfx();chk(!s.bed&&s.state==='suspended','back on the hub: crowd faded out, audio context asleep ('+s.state+')');
  // the sound layer adds no frame work: time 120 frames on the hub with the context alive
  const fr=await p.evaluate(()=>new Promise(r=>{let n=0,t0=performance.now(),mx=0,l=t0;const f=()=>{const t=performance.now();mx=Math.max(mx,t-l);l=t;if(++n<60)requestAnimationFrame(f);else r({avg:+((t-t0)/60).toFixed(2),max:+mx.toFixed(1)})};requestAnimationFrame(f)}));
  console.log('frames with sound loaded: avg '+fr.avg+' ms, worst '+fr.max+' ms (the layer runs no code per frame)');
  chk(errs.length===0,'no console errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close();if(fails.length){console.log(fails.length+' check(s) failed');process.exit(1)}console.log('PW SOUND OK');
})();
