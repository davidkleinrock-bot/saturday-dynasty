// Cloud save round trip in a real browser, against a stand-in for the artifact viewer's db:
// documents over 200 KB are refused (the real store has a size cap), and every reload starts with EMPTY
// localStorage (the viewer does not keep it). A dynasty must still come back, after play, from the cloud alone.
// Then backups (84-backups.js): weekly copies are written, the ring caps at 5 + 3 season starts, Restore from the
// Dynasty menu goes back to an earlier week (and keeps the state it left), and a build whose upgrade throws opens the
// raw save, says so, and leaves the account copy byte for byte as it was.
// Usage: node tools/pw-cloud.cjs [screenshot-dir]
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
const store=new Map(),CAP=200*1024;let refused=0,writes=0;
const ok=(c,m)=>{if(!c){console.log('FAIL '+m);process.exit(1)}console.log('ok   '+m)};
(async()=>{const b=await chromium.launch();const errs=[];
  const open=async(file='index.html')=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
    await ctx.exposeBinding('__dbOp',(_,op,key,val)=>{if(op==='get')return store.has(key)?store.get(key):null;
      if(op==='set'){if(val.length>CAP){refused++;throw new Error('document too large')}writes++;store.set(key,val);return true}
      if(op==='del'){store.delete(key);return true}});
    await ctx.addInitScript(()=>{window.__dt=0;const n0=Date.now;Date.now=()=>n0()+window.__dt; // the test moves the clock on
      localStorage.clear();localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));
      const doc=(c,id)=>{const k=c+'/'+id;return{get:async()=>{const v=await window.__dbOp('get',k);return{exists:v!=null,data:()=>v==null?undefined:JSON.parse(v)}},
        set:async o=>{await window.__dbOp('set',k,JSON.stringify(o))},delete:async()=>{await window.__dbOp('del',k)}}};
      const db={collection:c=>({doc:id=>doc(c,id)})},user={id:async()=>'u_test'};
      window.claude={use:async n=>n==='db'?db:n==='user'?user:null}});
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
    await p.goto('file://'+root+'/'+file);await p.waitForTimeout(800);return{ctx,p}};
  const U='data/users/u_test/',idx=()=>{const v=store.get(U+'backups');return v?JSON.parse(JSON.parse(v).j):null};
  const bkDocs=()=>[...store.keys()].filter(k=>/\/backup-\d+$/.test(k)).map(k=>k.split('/').pop()).sort();
  const sim=async(p,n,hop)=>{for(let i=0;i<n;i++){if(hop)await p.evaluate(h=>{window.__dt+=h},hop);
    await p.evaluate(()=>{const g=document.querySelector('[data-a=sim]')||document.querySelector('[data-a=adv]');g&&g.click()});await p.waitForTimeout(600);await p.evaluate(()=>{const x=document.querySelector('.shx');x&&x.click()});await p.waitForTimeout(300)}};
  const head=p=>p.evaluate(()=>(document.querySelector('header.top')?.innerText||'').replace(/\s+/g,' ').trim());
  // 1) new dynasty, a couple of sims, then leave
  let {ctx,p}=await open();
  const tap=async(sel,w=450)=>{await p.click(sel);await p.waitForTimeout(w)};
  if(await p.$('[data-a=dmnew]'))await tap('[data-a=dmnew]',700);
  await p.fill('#cname','Cloud Coach');await tap('[data-a=su][data-v="st:1"]');await tap('[data-a=su][data-v="cf:3"]');
  const pk=await p.$$eval('[data-a=su][data-v^="sel:"]',L=>L.map(x=>x.dataset.v));await tap(`[data-a=su][data-v="${pk[2]}"]`);
  await tap('[data-a=su][data-v="st:2"]');await tap('[data-a=start]',900);
  ok(!!(await p.$('[data-a=adv],[data-a=sim]')),'a new dynasty started');
  for(let i=0;i<3;i++){await p.evaluate(()=>{const g=document.querySelector('[data-a=sim]')||document.querySelector('[data-a=adv]');g&&g.click()});await p.waitForTimeout(600);await p.evaluate(()=>{const x=document.querySelector('.shx');x&&x.click()});await p.waitForTimeout(300)}
  const before=await p.evaluate(()=>document.querySelector('header.top')?.innerText||document.body.innerText.slice(0,200));
  await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(2500);
  ok(refused===0,'no cloud write was refused (pieces stay under the 200 KB cap)');
  const man=store.get('data/users/u_test/dynasty');ok(man&&JSON.parse(man).z===1,'the manifest doc is written ('+[...store.keys()].length+' docs, '+writes+' writes)');
  const big=Math.max(...[...store.values()].map(v=>v.length));ok(big<CAP,'largest doc '+Math.round(big/1024)+' KB');
  if(out)await p.screenshot({path:out+'cloud-1-before.png'});await ctx.close();
  // 2) reopen with empty localStorage: the dynasty must come back from the cloud
  ({ctx,p}=await open());await p.waitForTimeout(1500);
  const menu=await p.evaluate(()=>document.body.innerText);
  const cont=await p.$('[data-a=dmgo]');if(cont){await cont.click();await p.waitForTimeout(500)}
  const after=await p.evaluate(()=>document.querySelector('header.top')?.innerText||document.body.innerText.slice(0,200));
  if(out)await p.screenshot({path:out+'cloud-2-after.png'});
  ok(after.replace(/\s+/g,' ').trim()===before.replace(/\s+/g,' ').trim(),'the same dynasty, same week and record, came back with no local storage ('+before.replace(/\s+/g,' ').slice(0,60)+')');
  await ctx.close();
  // 3) the menu says where the save is
  ({ctx,p}=await open());await p.waitForTimeout(1500);
  const mb=await p.$('header.top .mnb');if(mb){await mb.click();await p.waitForTimeout(3000)}
  const foot=await p.evaluate(()=>document.querySelector('.dm-foot')?.innerText||'');console.log('     menu footer: '+foot);
  if(out)await p.screenshot({path:out+'cloud-3-menu.png'});
  ok(/saved to your account|syncing/.test(foot),'the menu reports the cloud save');
  await ctx.close();
  // 4) backups: weekly copies (the clock moves 2 hours a week), capped at 5 + 3
  {const i0=idx();ok(i0&&i0.L.length>=1,'backups were written while playing ('+(i0?i0.L.map(x=>x.why).join(', '):'none')+')')}
  ({ctx,p}=await open());await p.waitForTimeout(1500);{const c=await p.$('[data-a=dmgo]');if(c){await c.click();await p.waitForTimeout(500)}}
  await sim(p,8,2*3600e3);await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(3000);
  {const I=idx(),r=I.L.filter(x=>x.kind==='r'),se=I.L.filter(x=>x.kind==='s');
    ok(r.length===5,'the ring holds 5 copies ('+r.map(x=>x.ph+' '+x.w+'-'+x.l).join(', ')+')');ok(se.length>=1&&se.length<=3,'season-start copies: '+se.length);
    const D=bkDocs();ok(D.length<=8&&D.every(k=>/^backup-[0-7]$/.test(k)),'backup docs stay within backup-0..7: '+D.join(','));
    ok(refused===0,'no backup was refused by the size cap')}
  const weekNow=await head(p);
  // 5) restore an earlier week from the Dynasty menu
  await p.click('header.top .mnb');await p.waitForTimeout(500);ok(!!(await p.$('[data-a=bk]')),'the Dynasty menu has a Backups row');
  await p.click('[data-a=bk]');await p.waitForTimeout(800);
  const rows=await p.$$eval('.bk-row',L=>L.map(r=>({k:r.querySelector('[data-a=bkr]').dataset.v,t:r.innerText.replace(/\s+/g,' ')})));
  ok(rows.length>=5,'Backups lists '+rows.length+' copies');if(out)await p.screenshot({path:out+'cloud-4-backups.png'});
  {const sm=await p.$$eval('.bk-go,.dm-back',L=>L.map(e=>e.getBoundingClientRect()).filter(r=>r.height<44||r.width<44).length);ok(sm===0,'Backups tap targets 44px+')}
  const old=rows.filter(r=>/Weekly/.test(r.t)).pop();ok(!!old,'an older weekly copy: '+old.t);
  await p.click(`[data-a=bkr][data-v="${old.k}"]`);await p.waitForTimeout(300);ok(!!(await p.$('[data-a=bkyes]')),'Restore asks first');
  if(out)await p.screenshot({path:out+'cloud-5-confirm.png'});
  const leftSrc=idx().L.filter(x=>x.kind==='r').sort((a,b)=>b.t-a.t)[0].src;
  await p.click('[data-a=bkyes]');await p.waitForTimeout(2500);
  const back=await head(p);ok(back&&back!==weekNow,'restored: '+back+' (was '+weekNow+')');
  ok(idx().L.some(x=>x.why==='Before restore'||x.src===leftSrc),'the state it left is kept as a backup ('+(idx().L.find(x=>x.why==='Before restore'||x.src===leftSrc)||{}).why+')');
  await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(2500);await ctx.close();
  ({ctx,p}=await open());await p.waitForTimeout(1500);{const c=await p.$('[data-a=dmgo]');if(c){await c.click();await p.waitForTimeout(500)}}
  ok((await head(p))===back,'the restored point is what the account holds now');await ctx.close();
  // 6) a build whose upgrade throws: raw save, a toast, the account copy untouched
  const html=fs.readFileSync(root+'/index.html','utf8').replace(/const SD_BUILD='([^']*)'/,"const SD_BUILD='$1-next'").replace("onUpgrade(s=>{s.sid??=''});","onUpgrade(s=>{s.sid??=''});onUpgrade(s=>{throw new Error('test upgrade failure')});");
  const tmp='.pw-uptest.html';fs.writeFileSync(root+'/'+tmp,html);
  try{const snap=JSON.stringify([...store.entries()].filter(([k])=>/\/dynasty(-p\d+-\d+)?$/.test(k)).sort());
    ({ctx,p}=await open(tmp));const toasts=[];await p.exposeFunction('__toast',t=>toasts.push(t));
    await p.evaluate(()=>{const t=document.getElementById('toast');new MutationObserver(()=>window.__toast(t.textContent)).observe(t,{childList:true,characterData:true,subtree:true})});
    await p.waitForTimeout(2500);const foot=await p.evaluate(()=>document.querySelector('.dm-foot')?.innerText||'');
    {const c=await p.$('[data-a=dmgo]');if(c){await c.click();await p.waitForTimeout(500)}}
    ok(!!(await p.$('header.top')),'the raw save still opens: '+(await head(p)));
    await sim(p,1,2*3600e3);await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(3000);
    ok(toasts.some(t=>/couldn't convert/.test(t))||/could not convert/.test(foot),'the player is told ('+(toasts.find(t=>/convert/.test(t))||foot)+')');
    const now=JSON.stringify([...store.entries()].filter(([k])=>/\/dynasty(-p\d+-\d+)?$/.test(k)).sort());
    ok(now===snap,'the account copy is byte for byte what it was');
    ok(idx().L.some(x=>x.why==='Before update'),'the pre-update copy is in Backups');
    if(out)await p.screenshot({path:out+'cloud-6-upfail.png'});await ctx.close()}
  finally{fs.unlinkSync(root+'/'+tmp)}
  console.log('ERRORS',errs.length,errs.slice(0,3));await b.close();process.exit(errs.length?1:0)})();
