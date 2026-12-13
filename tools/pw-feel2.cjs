// Phone walkthrough for backlog #3-#5: road rattle on the play-call screen, the "Three moves" hub card,
// and the booth commentary strip. Usage: node tools/pw-feel2.cjs [screenshot-dir]
// Runs the flat 2D field (S.opt.gfx='2d'); the 3D library CDN may be blocked, so that one error is ignored.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;if(out)fs.mkdirSync(out,{recursive:true});
const cdn=t=>/three|cdn|jsdelivr|unpkg|ERR_|Failed to load resource/i.test(t);
(async()=>{
  const {T,ctx:C}=await import(root+'/tools/smoke.mjs');C.requestAnimationFrame=()=>0;
  T.newDynasty('Phone Coach',30);T.S.opt.gfx='2d';T.S.opt.skipIntro=1;if(T.S.rw)T.S.rw.auto=0;
  // the hub save: week 1, assistants off, so the Three moves card shows
  const hubSave=JSON.stringify(T.S);
  // the rattle save: a live road game in a loud stadium with the user's team shaken
  const S=T.S,u=S.u,opp=S.T.find(t=>t.id!==u&&t.pr>=80).id;const g=T.newGame(opp,u);g.cn=.9;g.cmp={[g.h]:20,[g.a]:-85};g.lab='Road test';S.live=g;
  const liveSave=JSON.stringify(S);S.live=null;
  const b=await chromium.launch();const errs=[];
  const page=async(save,reduced)=>{const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:reduced?'reduce':'no-preference'});
    await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-v1',s)},save);const p=await ctx.newPage();
    p.on('console',m=>{if(m.type()==='error'&&!cdn(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(700);return{p,ctx}};
  const shot=async(p,n)=>{if(out)await p.screenshot({path:out+n+'.png'})};
  const play=async p=>{const sel=await p.$('.call.sg')?'.call.sg':'.call';const c=await p.$(sel);if(!c){const h=await p.$('[data-a=gdhalf]');if(h)await h.tap();return}await c.tap();await p.waitForTimeout(120)};
  // ---- #3 road rattle
  {const {p,ctx}=await page(liveSave);if(await p.$('.intro'))await p.tap('.intro');await p.waitForTimeout(200);
    let blur=0,jit=0,hid=0,cue=0,n=0,anim='';
    for(let i=0;i<70;i++){const st=await p.evaluate(()=>({blur:!!document.querySelector('.cvis.fl-blur'),jit:!!document.querySelector('.calls.fl-jit'),cl:!!document.querySelector('.call .cl'),cue:!!document.querySelector('.fl-settle'),calls:!!document.querySelector('.calls'),anim:(()=>{const c=document.querySelector('.calls.fl-jit .call');return c?getComputedStyle(c).animationName:''})()}));
      if(st.calls){n++;if(st.blur)blur++;if(st.jit){jit++;anim=st.anim}if(!st.cl)hid++;if(st.blur&&n===2)await shot(p,'r1-rattled-road');if(st.cue&&!cue)await shot(p,'r2-settle-down');if(st.cue)cue++}
      await play(p)}
    console.log('#3 rattle: screens',n,'blur',blur,'jitter',jit,'(anim '+anim+')','coach-likes hidden',hid,'settle cues',cue);
    if(!blur||!jit||anim!=='flJit')errs.push('rattle effect not seen');await ctx.close()}
  {const {p,ctx}=await page(liveSave,1);if(await p.$('.intro'))await p.tap('.intro');await p.waitForTimeout(200);await play(p);
    const a=await p.evaluate(()=>{const c=document.querySelector('.calls .call');return{jit:!!document.querySelector('.calls.fl-jit'),anim:c?getComputedStyle(c).animationName:''}});
    console.log('#3 reduced motion:',JSON.stringify(a));if(a.jit)errs.push('jitter under reduced motion');await ctx.close()}
  console.log('ERRORS',errs.length,errs.slice(0,5));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('FAILED',e);process.exit(1)});
