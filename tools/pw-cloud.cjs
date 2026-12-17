// Cloud save round trip in a real browser, against a stand-in for the artifact viewer's db:
// documents over 200 KB are refused (the real store has a size cap), and every reload starts with EMPTY
// localStorage (the viewer does not keep it). A dynasty must still come back, after play, from the cloud alone.
// Usage: node tools/pw-cloud.cjs [screenshot-dir]
const {chromium}=require('playwright'),path=require('path');
const root=path.resolve(__dirname,'..'),out=process.argv[2]?path.resolve(process.argv[2])+'/':null;
const store=new Map(),CAP=200*1024;let refused=0,writes=0;
const ok=(c,m)=>{if(!c){console.log('FAIL '+m);process.exit(1)}console.log('ok   '+m)};
(async()=>{const b=await chromium.launch();const errs=[];
  const open=async()=>{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
    await ctx.exposeBinding('__dbOp',(_,op,key,val)=>{if(op==='get')return store.has(key)?store.get(key):null;
      if(op==='set'){if(val.length>CAP){refused++;throw new Error('document too large')}writes++;store.set(key,val);return true}
      if(op==='del'){store.delete(key);return true}});
    await ctx.addInitScript(()=>{localStorage.clear();localStorage.setItem('saturday-dynasty-slots',JSON.stringify({v:1,act:null,L:[],open:1,del:[]}));
      const doc=(c,id)=>{const k=c+'/'+id;return{get:async()=>{const v=await window.__dbOp('get',k);return{exists:v!=null,data:()=>v==null?undefined:JSON.parse(v)}},
        set:async o=>{await window.__dbOp('set',k,JSON.stringify(o))},delete:async()=>{await window.__dbOp('del',k)}}};
      const db={collection:c=>({doc:id=>doc(c,id)})},user={id:async()=>'u_test'};
      window.claude={use:async n=>n==='db'?db:n==='user'?user:null}});
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
    await p.goto('file://'+root+'/index.html');await p.waitForTimeout(800);return{ctx,p}};
  // 1) new dynasty, a couple of sims, then leave
  let {ctx,p}=await open();
  const tap=async(sel,w=450)=>{await p.click(sel);await p.waitForTimeout(w)};
  if(await p.$('[data-a=dmnew]'))await tap('[data-a=dmnew]',700);
  await p.fill('#cname','Cloud Coach');await tap('[data-a=su][data-v="st:1"]');await tap('[data-a=su][data-v="cf:9"]');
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
  console.log('ERRORS',errs.length,errs.slice(0,3));await b.close();process.exit(errs.length?1:0)})();
