/* ---------- saving ---------- */
let DB=null,UID=null,cloudOK=false,inflight=false,pend=false,ctimer=null;
function save(){if(!S)return;S.at=Date.now();if(typeof slClaim==='function')slClaim(); // every dynasty has a slot (83-slots.js)
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(typeof slQuota==='function')slQuota()}cloudPush()}
function okSave(s){return !!(s&&(s.v===1||s.v===SAVE_V)&&s.T)}
// Brings any accepted save (v1 or v2) up to the current shape. Safe to run more than once.
// The raw save is kept first (bkPre, 84-backups.js): a save from another build is backed up before it changes,
// and if an upgrade throws the raw save is what opens (bkUpFail), and nothing is written to the account.
function upgradeSave(s){if(!okSave(s))return null;const prev=S,raw=typeof bkPre==='function'?bkPre(s):null;S=s;
  try{for(const f of UPGRADES)f(s);s.v=SAVE_V}catch(e){if(raw==null)throw e;S=prev;return bkUpFail(s,raw,e)}finally{S=prev}return s}
function loadLocal(){try{const j=localStorage.getItem(KEY);if(j){const s=JSON.parse(j);if(okSave(s))return upgradeSave(s)}}catch(e){}return null}
function cloudPush(){if(!cloudOK)return;clearTimeout(ctimer);ctimer=setTimeout(doPush,1200)}
/* Cloud saves. A dynasty is ~300 KB of JSON, too big for one cloud document, and the old single-document write
   failed without a word. Now a save is compressed (the save-code format, 82-transfer.js), cut into pieces of
   CL_CH characters and written as '<name>-p<gen>-<i>'; then the small manifest doc '<name>' {z:1,g,n,len,at}
   points at them. Pieces go to the generation the manifest does not use, so a write that dies half way leaves
   the last good save readable. Old single-doc saves ({j}) still load. CLS keeps the last outcome for the menu. */
const CL_CH=120000,CLG={},CLS={ok:0,err:'',fail:0,warn:0,rt:0};
/* CLA: the 'at' of the account copy as this page last read or wrote it (-1: never read). Before a write replaces an
   account copy this page has not seen (another device played on, or the boot read failed), that copy is kept as a
   backup first: an emptier or older state never silently replaces a fuller one. */
let CLA=-1;
async function clGuard(at){const m=await withTO(clRef('dynasty').get(),10000);const d=m&&m.exists&&m.data();if(!d||!(d.z||d.j))return;
  const ca=d.at||0;if(ca===CLA||ca===at)return;
  const r=await cloudGetBig('dynasty');const c=r&&(r.code||r.j);if(!c)return;let s=null;try{s=await decodeSave(c)}catch(e){return}if(!okSave(s))return;
  const ok=await bkWrite({m:slMeta(s,s.sid||''),src:(s.sid||'')+'|'+(s.at||0),bv:s.bv||'',code:Promise.resolve(r.code||JSON.stringify(s))},'Replaced by this device','r');
  if(!ok)throw new Error('could not keep the account copy');CLA=ca}
const clRef=n=>DB.collection('data/users/'+UID).doc(n);
async function cloudPutBig(name,text,at){
  if(CLG[name]==null){try{const m=await withTO(clRef(name).get(),10000);const d=m&&m.exists&&m.data();CLG[name]=d&&d.z?d.g:-1}catch(e){CLG[name]=-1}}
  const g=CLG[name]===0?1:0,n=Math.max(1,Math.ceil(text.length/CL_CH));
  for(let i=0;i<n;i++)await withTO(clRef(name+'-p'+g+'-'+i).set({c:text.slice(i*CL_CH,(i+1)*CL_CH)}),20000);
  await withTO(clRef(name).set({z:1,g,n,len:text.length,at:at||0}),20000);CLG[name]=g}
// -> {code,at} | {j,at} (old single-doc save) | null when there is nothing (or a torn write)
async function cloudGetBig(name){const sn=await withTO(clRef(name).get(),10000);if(!sn||!sn.exists)return null;const d=sn.data()||{};
  if(d.j)return {j:d.j,at:d.at||0};if(!d.z||!(d.n>0))return null;CLG[name]=d.g;
  const ps=await Promise.all(Array.from({length:d.n},(_,i)=>withTO(clRef(name+'-p'+d.g+'-'+i).get(),20000)));
  const t=ps.map(p=>p&&p.exists&&p.data()?p.data().c||'':'').join('');return t.length===d.len?{code:t,at:d.at||0}:null}
async function cloudReadSave(name){const r=await cloudGetBig(name);if(!r)return null;if(r.j)return JSON.parse(r.j);return await decodeSave(r.code)}
async function doPush(){if(!DB||!S)return;if(BK.broken){CLS.err='update';return} // a save an update could not convert never replaces the account copy (84-backups.js)
  if(inflight){pend=true;return}inflight=true;const at=S.at;
  try{const code=encodeSave(S);await clGuard(at);await cloudPutBig('dynasty',await code,at);CLA=at;CLS.ok=Date.now();CLS.err='';CLS.fail=0;if(UI.menu)render()}
  catch(e){CLS.fail++;CLS.err=(e&&e.message)||'error';if(Date.now()-CLS.warn>60000){CLS.warn=Date.now();try{toast("Couldn't save to your account. Retrying")}catch(x){}}
    clearTimeout(ctimer);ctimer=setTimeout(doPush,Math.min(60000,5000*CLS.fail))}
  inflight=false;if(pend){pend=false;doPush()}}
// leaving the app (switching apps, locking the phone, closing the tab) saves right away instead of after the 1.2 s wait
function cloudFlush(){if(!cloudOK||!S)return;clearTimeout(ctimer);doPush()}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>{if(document.hidden)cloudFlush()});if(typeof addEventListener==='function')addEventListener('pagehide',cloudFlush)}
function cloudLine(){if(typeof DB==='undefined'||!DB)return ' · not signed in to your account, saved on this device only';
  if(typeof BK!=='undefined'&&BK.broken)return ' · <b style="color:var(--bad,#ff8a7a)">this update could not convert your save, so your account copy is left as it was</b>';
  if(CLS.fail)return ' · <b style="color:var(--bad,#ff8a7a)">not saved to your account yet, retrying</b>';
  if(CLS.ok){const m=Math.round((Date.now()-CLS.ok)/60000);return ' · saved to your account '+(m<1?'just now':m+' min ago')}
  return cloudOK?' · syncing with your account':' · connecting to your account'}
function withTO(p,ms){return Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))])}
async function cloudInit(){try{const C=window.claude;if(!C||!C.use)return;const db=await C.use('db'),user=await C.use('user');if(!db||!user)return;UID=await user.id();if(!UID)return;DB=db;
  // a read that fails is retried; until the account copy has been read, nothing is written over it
  let rs=null,raw=null,read=false;try{raw=await cloudGetBig('dynasty');read=true}catch(e){}
  if(!read){CLS.err='read';CLS.rt++;if(CLS.rt<8)setTimeout(cloudInit,Math.min(60000,4000*CLS.rt));return}
  CLA=raw?raw.at||0:0;try{if(raw)rs=raw.j?JSON.parse(raw.j):await decodeSave(raw.code)}catch(e){rs=null}
  if(rs&&okSave(rs)&&await slFromCloud(rs)){UI.prevX=null;render();toast('Dynasty loaded from your account')}
  if(typeof bkInit==='function')bkInit();
  cloudOK=true;if(S&&read&&(!rs||(S.at||0)>(rs.at||0)))cloudPush();else if(S)CLS.ok=Date.now();await slCloudPull();slCloudIdx();if(UI.menu)render()}catch(e){CLS.err=(e&&e.message)||'error'}}

