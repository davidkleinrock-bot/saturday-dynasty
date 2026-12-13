// Dynasty slots (src/js/83-slots.js) and the Dynasty menu actions (90b-layers.js), headless:
//  1. a save made by the original build (v1 key only) becomes slot 1 and loads
//  2. a second dynasty; switch back and forth several times while playing both; nothing is lost
//  3. delete asks first, Keep it keeps it, Delete removes only that dynasty
//  4. a live game survives switching away and back
//  5. storage full: save() toasts instead of throwing; a switch that cannot fit rolls back with both dynasties intact
//  6. a cloud copy of another dynasty is filed as a slot, never opened over the current one
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const KEY='saturday-dynasty-v1',SLX='saturday-dynasty-slots',isSlot=k=>k.startsWith('saturday-dynasty-slot-');
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
  const store={},Q={limit:Infinity,fail:null,toasts:[]};const used=()=>Object.entries(store).reduce((n,[k,v])=>n+k.length+v.length,0);
  const quotaErr=()=>{const e=new Error('QuotaExceededError');e.name='QuotaExceededError';return e};
  const localStorage={getItem:k=>store[k]??null,removeItem:k=>{delete store[k]},key:i=>Object.keys(store)[i]??null,get length(){return Object.keys(store).length},
    setItem:(k,v)=>{v=String(v);if(Q.fail&&Q.fail(k))throw quotaErr();const n=used()-(k in store?k.length+store[k].length:0)+k.length+v.length;if(n>Q.limit)throw quotaErr();store[k]=v}};
  const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Uint8Array,CompressionStream,DecompressionStream,localStorage};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
  const el=id=>{const o={innerHTML:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]};
    if(id==='toast')Object.defineProperty(o,'textContent',{set(v){Q.toasts.push(v)},get(){return ''}});else o.textContent='';return o};
  ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>id==='ball'?null:el(id),documentElement:el(),body:el(),head:null};
  return {T:ctx.__T,L:ctx.__SL,store,Q,ctx}}
const sim=(T,n)=>{for(let i=0;i<n;i++){const s=T.S;if(s.live){T.act('fin');T.act('done');continue}if(s.ph==='off'){if(s.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.act('adv')}};
const J=x=>JSON.stringify(x);
// a v1 save straight from the original build
const O=boot('../original/index.v1.html');O.T.newDynasty('Old Coach',12);for(let i=0;i<4;i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}const v1=J(O.T.S);
const B=boot('../index.html'),{T,L,store,Q}=B;
// 1) v1 save -> slot 1
store[KEY]=v1;T.S=T.loadLocal();ok(T.S&&T.S.v===2,'v1 save loads');ok(!store[SLX],'no index before boot');
let ix=L.slBoot();const A_id=T.S.sid;ok(A_id&&ix.act===A_id&&ix.L.length===1,'v1 save became slot 1 (the open dynasty)');
ok(JSON.parse(store[KEY]).sid===A_id,'slot id stored with the save in the unchanged v1 key');ok(JSON.parse(store[KEY]).at===JSON.parse(v1).at,'claiming the slot does not touch the save time');
ok(L.slBoot().L.length===1&&T.S.sid===A_id,'booting again keeps one slot');
sim(T,3);const aName=T.S.T[T.S.u].n;ok(JSON.parse(store[KEY]).sid===A_id,'playing on saves to the v1 key');
// 2) a second dynasty
let A=J(T.S);ok(await L.slNew(),'New dynasty');ok(T.S===null&&!store[KEY],'setup with nothing open');ok(Object.keys(store).filter(isSlot).length===1,'first dynasty packed in a slot');
const packed=store[Object.keys(store).find(isSlot)];ok(/^SD1g\./.test(packed)&&packed.length<A.length/3,'packed with gzip: '+packed.length+' chars vs '+A.length);
T.newDynasty('Second Coach',40);T.act('tab','home');sim(T,2);const B_id=T.S.sid;ok(B_id&&B_id!==A_id,'second dynasty has its own slot');ok(L.slIx().act===B_id&&L.slIx().L.length===2,'index lists both');
let Bj=J(T.S);
for(let round=0;round<3;round++){
  ok(await L.slOpen(A_id),'round '+round+': open the first');ok(J(T.S)===A,'round '+round+': first dynasty identical ('+aName+', '+T.S.yr+', week '+T.S.wk+')');
  ok(JSON.parse(store[KEY]).sid===A_id&&Object.keys(store).filter(isSlot).length===1&&store['saturday-dynasty-slot-'+B_id],'round '+round+': open one in v1 key, other in its slot');
  sim(T,2);A=J(T.S);
  ok(await L.slOpen(B_id),'round '+round+': open the second');ok(J(T.S)===Bj,'round '+round+': second dynasty identical');sim(T,1);Bj=J(T.S)}
const fields=s=>[s.u,s.yr,s.ph,s.wk,s.coach.n,s.coach.xp,s.pts,s.ros.length,s.pool.length,s.news[0]].join('|');
const bF=fields(T.S);await L.slOpen(A_id);ok(fields(T.S)===fields(JSON.parse(A)),'key fields of the first match after play on both');await L.slOpen(B_id);ok(fields(T.S)===bF,'key fields of the second match');
// the menu list
const list=L.slList();ok(list[0].id===B_id&&list[1].id===A_id&&list[1].n===aName,'menu: open dynasty first, then the other with its school');
ok(/dm-cont/.test(T.menuView())&&T.menuView().includes(aName),'menu renders both');
// 3) delete with confirm
T.UI.menu=1;T.act('dmdel',A_id);ok(T.UI.dmDel===A_id&&store['saturday-dynasty-slot-'+A_id],'delete asks first (nothing removed)');ok(T.menuView().includes('dm-cf'),'confirm panel shows');
T.act('dmno');ok(T.UI.dmDel==null&&L.slIx().L.length===2,'Keep it keeps it');
// a third dynasty to delete
T.act('dmnew');for(let i=0;i<100&&T.S;i++)await new Promise(r=>setTimeout(r,20));ok(T.S===null,'menu New dynasty leaves the open one packed');T.newDynasty('Third Coach',5);T.act('tab','home');sim(T,1);const C_id=T.S.sid;ok(L.slIx().L.length===3,'three dynasties');
T.act('dmdel',A_id);T.act('dmyes',A_id);ok(!store['saturday-dynasty-slot-'+A_id]&&!L.slList().some(e=>e.id===A_id),'deleted the first dynasty');ok(T.S&&T.S.sid===C_id&&store['saturday-dynasty-slot-'+B_id],'the open and the other dynasty untouched');
ok(L.slIx().del.includes(A_id),'deleted id remembered (a cloud copy will not come back)');
// Program > Settings delete (the old Start over) removes only the open dynasty
T.UI.menu=0;T.act('reset');T.act('reset');ok(T.S===null&&!store[KEY]&&store['saturday-dynasty-slot-'+B_id]&&T.UI.menu===1,'Settings delete removes only the open dynasty and shows the menu');
// 4) a live game survives switching
ok(await L.slOpen(B_id),'open the second again');T.UI.menu=0;while(!T.uGame())T.act('adv');T.act('play');T.act('skip');for(let i=0;i<12&&T.S.live&&!T.S.live.over;i++){if(T.UI.half)T.act('gdhalf');T.act(T.S.live.pos===T.S.u?'oc':'dc',T.S.live.pos===T.S.u?'ps':'bl')}
const live=J(T.S.live);ok(T.S.live&&T.S.live.log.length>3,'a live game in progress');
T.act('menu');ok(T.UI.menu===1&&J(T.S.live)===live,'menu keeps the live game');ok(L.slList()[0].live===1,'menu marks the game in progress');
ok(await L.slNew(),'leave it for a new dynasty');T.newDynasty('Fourth Coach',22);T.act('tab','home');sim(T,1);const D_id=T.S.sid;
ok(await L.slOpen(B_id),'back to the live game');ok(T.S.live&&J(T.S.live)===live,'live game identical after switching');
for(let n=0;T.S.live&&n<900;n++){if(T.UI.half)T.act('gdhalf');if(T.S.live.over){T.act('done');break}T.act('auto')}ok(!T.S.live&&T.S.lastRes,'and it plays to the end');
// 5) storage full
{const before=store[KEY];Q.fail=k=>k===KEY;Q.toasts.length=0;L.SL.qt=0;let threw=false;try{T.act('adv')}catch(e){threw=true}
 ok(!threw&&Q.toasts.some(t=>/storage is full/i.test(t)),'save() with storage full: friendly toast, no throw');ok(store[KEY]===before,'old save untouched');Q.fail=null}
{const cur=J(T.S),slotD=store['saturday-dynasty-slot-'+D_id],keys=Object.keys(store).sort().join();Q.fail=k=>isSlot(k);Q.toasts.length=0;
 ok(!(await L.slOpen(D_id)),'switch refused when the open dynasty cannot be packed');ok(J(T.S)===cur&&store['saturday-dynasty-slot-'+D_id]===slotD&&Object.keys(store).sort().join()===keys,'nothing changed');ok(Q.toasts.some(t=>/storage is full/i.test(t)),'and it says so');Q.fail=null}
{const cur=J(T.S),curKey=store[KEY],slotD=store['saturday-dynasty-slot-'+D_id];Q.fail=k=>k===KEY;Q.toasts.length=0;
 ok(!(await L.slOpen(D_id)),'switch refused when the chosen dynasty cannot be unpacked');ok(J(T.S)===cur&&store[KEY]===curKey,'open dynasty still open and saved');
 ok(store['saturday-dynasty-slot-'+D_id]===slotD,'the chosen dynasty is back in its slot');ok(!store['saturday-dynasty-slot-'+T.S.sid],'no stray copy of the open dynasty');Q.fail=null}
{Q.limit=Object.entries(store).reduce((n,[k,v])=>n+k.length+v.length,0)+2000;const cur=J(T.S),keys=Object.keys(store).sort().join();
 const r=await L.slOpen(D_id);ok(r?T.S.sid===D_id:J(T.S)===cur&&Object.keys(store).sort().join()===keys,'tight quota: the switch either fits or rolls back ('+(r?'fit':'rolled back')+')');
 ok(L.slList().length===2&&L.slList().every(e=>e.id===T.S.sid||store['saturday-dynasty-slot-'+e.id]),'both dynasties still stored');Q.limit=Infinity;if(r)await L.slOpen(B_id)}
// 6) cloud copies
{const cur=J(T.S),other=JSON.parse(J(T.S));other.sid='cloudonly1';other.coach.n='Cloud Coach';other.at=Date.now()+60000;
 ok(!(await L.slFromCloud(other))&&J(T.S)===cur,'a newer cloud copy of another dynasty does not replace the open one');ok(L.slList().some(e=>e.id==='cloudonly1')&&store['saturday-dynasty-slot-cloudonly1'],'it is filed as a slot');
 const same=JSON.parse(J(T.S));same.at=Date.now()+120000;same.pts=12345;ok(await L.slFromCloud(same)&&T.S.pts===12345&&T.S.sid===same.sid,'a newer cloud copy of the open dynasty loads');
 const gone=JSON.parse(J(T.S));gone.sid=C_id;gone.at=Date.now()+200000;ok(!(await L.slFromCloud(gone))&&!L.slList().some(e=>e.id===C_id),'a deleted dynasty is not brought back from the cloud');
 ok(await L.slOpen('cloudonly1')&&T.S.coach.n==='Cloud Coach','the filed cloud dynasty opens from the menu')}
// an import is added, the open dynasty kept
{const n=L.slList().length,cur=T.S.sid,imp=JSON.parse(v1);ok(await L.slAdopt(T.upgradeSave(imp)),'import adopted');ok(L.slList().length===n+1&&store['saturday-dynasty-slot-'+cur]&&T.S.sid!==cur,'import added as a new dynasty, the open one kept')}
console.log('slots tests OK');
// the League layer and the hub render at every phase of two seasons (every segment), and the v1 save too
{const seen=new Set();T.UI.menu=0;const segs=['news','scores','t25','conf','post','awards','records'];
 const y0=T.S.yr;for(let i=0;i<90&&T.S.yr<y0+2;i++){const ph=T.S.ph;if(!seen.has(ph)){seen.add(ph);for(const sg of segs){T.UI.lseg=sg;const h=T.leagueView(T.recs());ok(h.includes('lg-seg')&&h.length>200,'league '+sg+' at '+ph)}
   T.UI.tab='home';const hv=ph==='off'?'':T.homeView(T.recs());ok(!/feedc/.test(hv),'hub without the league feed at '+ph)}sim(T,1)}
 ok(seen.has('off')&&seen.has('reg')&&[...seen].some(p=>/^p/.test(p)),'phases covered: '+[...seen])}
console.log('league layer OK');
