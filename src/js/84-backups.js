/* ---------- backups: saves stay safe across updates ----------
   Cloud only (the artifact store, 80-saving.js); the viewer does not keep localStorage, the account does.
   Docs:  'backup-0'..'backup-4'  the rolling ring: the last 5 copies (weekly, before risky actions, before an update)
          'backup-5'..'backup-7'  one per season start, the last 3 seasons
          each written with cloudPutBig (compressed pieces + manifest, ~95 KB a copy, so one piece)
          'backups'               small index {j:JSON {v,ri,si,L:[entry],last:{at,key}}, at}
   entry: {k (doc), kind 'r'|'s', why, t (written), src 'sid|at' (the state kept), bv, plus slMeta: id,n,ab,c1,c2,co,yr,w,l,ph,at}
   When:  weekly (roundDone) at most once per in-game week AND once per real hour; every newSeason (season slot);
          before a release, a schedule edit, deleting a dynasty, an import, a new dynasty, a restore (2 min throttle each);
          before an update: upgradeSave (80-saving.js) keeps the raw save of any save stamped with another build
          (S.bv, onUpgrade below) and it is written once the account is reachable.
   An upgrade that throws: upgradeSave falls back to the raw save (bkUpFail), a toast says so, and BK.broken stops
   every cloud write of the open dynasty for the session, so the account copy is never replaced by a broken state.
   The same state is never kept twice in the ring (src). Writes are queued one at a time (BK.q).
   Node: inert (no DB); globalThis.__BK exports the pure index logic for tools/test-backup.mjs. */
const BK_RING=5,BK_SEAS=3,BK_HOUR=3600e3,BK_THR=120e3;
const BK={ix:null,q:Promise.resolve(),pre:[],broken:'',fails:0,rk:{},busy:0,load:0,err:''};
onUpgrade(s=>{s.bv=typeof SD_BUILD!=='undefined'?SD_BUILD:''}); // build stamp: set on every load, so a new build is noticed once
const bkOn=()=>typeof DB!=='undefined'&&!!DB&&!!UID&&typeof document!=='undefined';
const bkIx0=()=>({v:1,ri:0,si:0,L:[],last:{at:0,key:''}});
/* ----- index logic (pure; tested headless) ----- */
// Which doc a new copy goes to, and the index after it is in. Returns {ix,k} or {ix,k:null} when the same state is
// already kept in the ring. kind 's': one per season (same dynasty and year replaces itself), last BK_SEAS seasons.
function bkPlace(ix,e){ix=ix||bkIx0();const L=ix.L.slice();let k;
  if(e.kind==='s'){const same=L.find(x=>x.kind==='s'&&x.id===e.id&&x.yr===e.yr);k=same?same.k:'backup-'+(BK_RING+(ix.si%BK_SEAS));if(!same)ix={...ix,si:(ix.si+1)%BK_SEAS}}
  else{if(L.some(x=>x.kind==='r'&&x.src===e.src))return{ix,k:null};k='backup-'+(ix.ri%BK_RING);ix={...ix,ri:(ix.ri+1)%BK_RING}}
  return{ix:{...ix,L:L.filter(x=>x.k!==k).concat([{...e,k}])},k}}
// Weekly copies: a new in-game week AND an hour since the last one.
const bkDue=(ix,key,now)=>{const l=(ix&&ix.last)||{at:0,key:''};return l.key!==key&&now-(l.at||0)>=BK_HOUR};
const bkKey=s=>s.yr+'-'+s.ph+'-'+s.wk;
/* ----- cloud ----- */
function bkIdx(){if(BK.ix)return Promise.resolve(BK.ix);if(BK.ixP)return BK.ixP;
  BK.ixP=withTO(clRef('backups').get(),10000).then(sn=>{const d=sn&&sn.exists&&sn.data();let o=null;try{o=d&&d.j?JSON.parse(d.j):null}catch(e){}
    BK.ix=o&&Array.isArray(o.L)?{...bkIx0(),...o}:bkIx0();return BK.ix}).finally(()=>{BK.ixP=null});return BK.ixP}
const bkIdxPut=()=>withTO(clRef('backups').set({j:JSON.stringify(BK.ix),at:Date.now()}),20000);
// A snapshot taken NOW (encodeSave reads the save before its first await), written later.
function bkSnap(s){const m=slMeta(s,s.sid||'');return{m,src:(s.sid||'')+'|'+(s.at||0),bv:s.bv||'',code:encodeSave(s)}}
function bkWrite(sn,why,kind){const run=async()=>{if(!bkOn())return false;
    try{const ix=await bkIdx(),e={...sn.m,kind:kind||'r',why,t:Date.now(),src:sn.src,bv:sn.bv},p=bkPlace(ix,e);if(!p.k)return true;
      const code=await sn.code;await cloudPutBig(p.k,code,sn.m.at);BK.ix=p.ix;await bkIdxPut();BK.err='';if(UI.menu&&UI.bk)render();return true}
    catch(x){BK.err=(x&&x.message)||'error';return false}};
  const r=BK.q.then(run,run);BK.q=r.catch(()=>{});return r}
// before a risky action: a snapshot of the open dynasty, at most once per BK_THR per reason
function bkRisky(why){if(!bkOn()||!S||BK.broken)return null;const n=Date.now();if(BK.rk[why]&&n-BK.rk[why]<BK_THR)return null;BK.rk[why]=n;return bkWrite(bkSnap(S),why,'r')}
function bkWeek(){if(!bkOn()||!S||BK.broken)return;const key=bkKey(S);
  bkIdx().then(ix=>{if(!bkDue(ix,key,Date.now()))return;ix.last={at:Date.now(),key};return bkWrite(bkSnap(S),'Weekly','r')}).catch(()=>{})}
if(typeof on==='function'){
  on('roundDone',()=>{if(bkOn())setTimeout(bkWeek,0)}); // after the round's own save, so the copy is a whole week
  on('newSeason',()=>{if(bkOn())setTimeout(()=>{if(S&&!BK.broken)bkWrite(bkSnap(S),'New season','s')},0)})}
/* ----- updates ----- */
// upgradeSave calls this first: the raw save as JSON (its fallback), and a pre-update copy is queued when the save
// was stamped by another build.
function bkPre(s){let raw=null;try{raw=JSON.stringify(s)}catch(e){}
  if(raw&&typeof document!=='undefined'&&(s.at||0)>0&&s.bv!==(typeof SD_BUILD!=='undefined'?SD_BUILD:'')&&!BK.pre.some(x=>x.src===(s.sid||'')+'|'+s.at)){BK.pre.push({src:(s.sid||'')+'|'+s.at,raw});if(BK.pre.length>4)BK.pre.shift();if(bkOn())setTimeout(bkFlushPre,0)}
  return raw}
function bkFlushPre(){while(BK.pre.length){const x=BK.pre.shift();let s=null;try{s=JSON.parse(x.raw)}catch(e){continue}
  const sn={m:slMeta(s,s.sid||''),src:x.src,bv:s.bv||'',code:encodeSave(s)};bkWrite(sn,'Before update','r')}}
function bkUpFail(s,raw,err){BK.fails++;BK.broken=(err&&err.message)||'upgrade failed';
  try{console.warn('Saturday Dynasty: an update could not convert this save:',err)}catch(e){}
  let r=null;try{r=raw?JSON.parse(raw):null}catch(e){}
  if(typeof document!=='undefined')setTimeout(()=>{try{toast("This update couldn't convert your save. It opens as it was, and your account copy is kept safe.")}catch(e){}},400);
  return r&&okSave(r)?r:null}
// cloudInit: the account is reachable
function bkInit(){if(!bkOn())return;bkIdx().then(()=>{bkFlushPre();if(UI.menu)render()}).catch(()=>{})}
/* ----- restore ----- */
async function bkRestore(k){if(BK.busy||!bkOn())return false;BK.busy=1;
  try{const ix=await bkIdx(),e=ix.L.find(x=>x.k===k);if(!e){toast('That backup is gone');return false}
    const r=await cloudGetBig(k);const code=r&&(r.code||r.j);if(!code){toast("That backup couldn't be read");return false}
    const f0=BK.fails;let s=null;try{s=xfCheck(await decodeSave(code))}catch(x){}if(!s){toast("That backup couldn't be opened");return false}
    if(S&&!BK.broken)await bkWrite(bkSnap(S),'Before restore','r'); // the state you leave is kept too
    const sid=e.id||s.sid||'';
    if(S&&(sid?S.sid===sid:slSame(S,s))){s.sid=S.sid;S=s}
    else if(sid&&slEnt(sid)){s.sid=sid;let c2=code;if(c2[0]==='{')c2=await encodeSave(s);if(!lsSet(slotKey(sid),c2)){toast('Phone storage is full. Delete an old dynasty first.');return false}
      slPut(slMeta(s,sid));slWrite();if(!(await slOpen(sid)))return false}
    else{s.sid=sid&&!slIx().del.includes(sid)?sid:'';if(!(await slAdopt(s)))return false}
    if(BK.fails===f0)BK.broken='';S.at=Date.now();slUIReset();UI.bk=0;UI.bkC=null;if(typeof XF!=='undefined')XF.at=-1;save();render();
    toast('Restored '+T(S.u).n+', '+e.yr+' '+e.ph);return true}
  catch(x){toast("Couldn't restore that backup");return false}finally{BK.busy=0}}
/* ----- Dynasty menu: Backups ----- */
const bkAgo=t=>{if(!t)return '';const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
function bkRow(){const n=BK.ix?BK.ix.L.length:null;
  return `<button class="dm-opt bk-open" data-a="bk"><span class="grow"><b>Backups</b><small>${!bkOn()?'Kept in your account when you play from Claude':n==null?'Copies in your account · restore an earlier point':n?n+' saved '+(n===1?'copy':'copies')+' in your account · restore an earlier point':'None yet · made as you play'}</small></span>${ico('chev',18)}</button>`}
function bkView(){if(typeof offCss==='function')offCss('bk-css',BK_CSS);
  if(bkOn()&&!BK.ix&&!BK.load){BK.load=1;bkIdx().then(()=>{BK.load=0;if(UI.menu&&UI.bk)render()},x=>{BK.load=0;BK.err=(x&&x.message)||'error';if(UI.menu&&UI.bk)render()})}
  const L=BK.ix?BK.ix.L.slice().sort((a,b)=>(b.t||0)-(a.t||0)):[];
  const conf=e=>`<div class="dm-cf" role="alertdialog" aria-label="Restore backup"><p><b>Go back to ${esc(e.n)}, ${esc(String(e.yr))} ${esc(e.ph)}?</b><span>Your dynasty as it is now is backed up first, so you can come back to it.</span></p><div class="dm-cfb"><button class="btn" data-a="bkno">Cancel</button><button class="btn pri" data-a="bkyes" data-v="${esc(e.k)}">Restore</button></div></div>`;
  const row=e=>UI.bkC===e.k?conf(e):`<div class="bk-row" style="--c1:${esc(e.c1)}">${slBadge(e,40)}<span class="grow"><b>${esc(e.n)} · ${esc(String(e.yr))}</b><span>${esc(e.ph)} · ${e.w|0}-${e.l|0} · Coach ${esc(e.co)}</span><small>${esc(e.why||'')}${e.kind==='s'?' · season start':''} · saved ${bkAgo(e.at||e.t)}</small></span><button class="btn bk-go" data-a="bkr" data-v="${esc(e.k)}">Restore</button></div>`;
  const body=!bkOn()?'<p class="mu">Backups are kept in your account. Open the game from Claude, signed in, and they are made as you play.</p>'
    :!BK.ix?`<p class="mu">${BK.err?"Couldn't reach your account. Try again in a moment.":'Loading backups…'}</p>`
    :L.length?L.map(row).join(''):'<p class="mu">No backups yet. One is made each week you play (at most once an hour), at the start of every season, and before a release, a schedule edit, a delete, an import or an update.</p>';
  return `<div class="dm bk"><button class="dm-back" data-a="bkx">${ico('chev',18)}Dynasties</button><div class="dm-pad bk-pad"><h2>Backups</h2>
    <p class="mu sm">The last ${BK_RING} copies (weekly, and before risky changes or an update) and the start of each of the last ${BK_SEAS} seasons. Restoring keeps your current dynasty as a backup too.</p>${body}</div></div>`}
const BK_CSS=`.dm .bk-pad{padding-top:calc(72px + env(safe-area-inset-top,0px))}.bk-pad h2{margin-top:4px}
.bk-row{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;margin:0 0 8px;border-radius:16px;background:var(--pn);border:1px solid var(--ln2);border-left:4px solid var(--c1)}
.bk-row .grow{min-width:0;display:flex;flex-direction:column;gap:2px}.bk-row b{font:800 17px/1.05 var(--d);text-transform:uppercase}.bk-row span>span{font-size:14px;color:var(--ink)}.bk-row small{font-size:12px;color:var(--mu)}
.bk-go{flex:none;min-height:44px;min-width:84px;padding:0 12px}.bk-open .ic{flex:none;opacity:.7}`;
// actions: backups before risky ones (never stops them), and the Backups screen (95-actions.js calls this first)
function bkAct(a,v){
  if(a==='rmyes')bkRisky('Before a release');
  else if(a==='sbgo'||a==='sbpick'||a==='sbmove'||a==='sbflip'||a==='sbgen')bkRisky('Before a schedule edit');
  else if(a==='dmnew')bkRisky('Before a new dynasty');
  else if(a==='dmyes'){if(S&&S.sid===v)bkRisky('Before delete');else if(bkOn()){const e=slEnt(v),c=lsGet(slotKey(v));if(e&&c)bkWrite({m:{...e},src:v+'|'+(e.at||0),bv:'',code:Promise.resolve(c)},'Before delete','r')}}
  if(a==='bk'){UI.menu=1;UI.bk=1;UI.bkC=null;UI.anim=1;render();return true}
  if(a==='bkx'){UI.bk=0;UI.bkC=null;UI.anim=1;render();return true}
  if(a==='bkr'){UI.bkC=v;render();return true}
  if(a==='bkno'){UI.bkC=null;render();return true}
  if(a==='bkyes'){UI.bkC=null;render();bkRestore(v);return true}
  return false}
if(typeof document==='undefined')globalThis.__BK={UPGRADES,BK,bkPlace,bkDue,bkKey,bkIx0,bkPre,bkUpFail,BK_RING,BK_SEAS,BK_HOUR};
