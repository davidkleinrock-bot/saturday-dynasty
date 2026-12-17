// Phone check (390x844) that the depth chart and roster list show each player's potential (ceiling and room to grow).
// Usage: node tools/pw-potential.cjs [screenshot-dir]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/pot-shots')+'/';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
(async()=>{fs.mkdirSync(out,{recursive:true});
  const {T}=await import(root+'/tools/smoke.mjs');T.newDynasty('Pot Coach',24);T.S.opt={...(T.S.opt||{}),gfx:'2d',skipShow:1,skipIntro:1};T.autoRecruit();
  const save=JSON.stringify(T.S);const b=await chromium.launch();const errs=[];
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(s=>{localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));if(!sessionStorage.getItem('seeded')){localStorage.setItem('saturday-dynasty-v1',s);sessionStorage.setItem('seeded','1')}},save);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto('file://'+root+'/index.html');await p.waitForTimeout(900);
  const tap=async(s,w=400)=>{await p.tap(s);await p.waitForTimeout(w)};
  await tap('.sb-t[data-v="team"]');await tap('.mn-row[data-v="team:dep"]');
  const rows=await p.$$eval('.drow',L=>L.map(r=>{const b=r.querySelector('.potb');return b&&[b.querySelector('b').textContent,b.querySelector('i').textContent]}));
  ok(rows.length>0&&rows.every(Boolean),'every depth row has a potential badge: '+JSON.stringify(rows));
  const chk=await p.evaluate(()=>[...document.querySelectorAll('.drow')].every(r=>{const o=+r.querySelector('.rob').firstChild.textContent,b=+r.querySelector('.potb b').textContent;return b>=o-8}));
  ok(chk,'potential sits at or near/above each overall');
  await p.screenshot({path:out+'01-depth-qb.png'});
  await tap('.chip[data-v="WR"]');await p.screenshot({path:out+'02-depth-wr.png'});
  const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);ok(!over,'no sideways scroll');
  await tap('.mn-bk');await tap('.mn-row[data-v="team:ros"]');
  ok((await p.$$('.rrow .potb')).length>5,'roster list shows potential');await p.screenshot({path:out+'03-roster.png'});
  ok(!errs.length,'no console errors '+errs.join(' | '));await b.close();console.log('POTENTIAL OK')})().catch(e=>{console.error(e);process.exit(1)});
