/* ---------- dynasty slots: several saved dynasties, one open at a time ----------
   Storage (localStorage):
     saturday-dynasty-v1          the OPEN dynasty, plain JSON, exactly as before (never renamed). An old save
                                  found there becomes the first slot automatically.
     saturday-dynasty-slots       a small index {v,act,L:[meta],open,del:[ids]}: act is the id of the dynasty in
                                  the key above (or null), L holds one meta line per dynasty for the menu, open is
                                  the "open straight to my dynasty" option, del are deleted ids (so a cloud copy is
                                  not brought back).
     saturday-dynasty-slot-<id>   every OTHER dynasty, as a save code from 82-transfer.js ('SD1g.' gzip where the
                                  browser has CompressionStream, else 'SD1j.'): a ~300 KB save packs to ~50 KB.
   Each save carries its slot id in S.sid (onUpgrade below fills '' and the slot code assigns the id).
   Switching: the open dynasty is packed into its slot key first, then the chosen one is unpacked into the main
   key, and only then is its slot key removed. Any step that fails (storage full, bad data) puts everything back
   as it was and says so in a toast: a dynasty is never dropped.
   Cloud (80-saving.js, the artifact store): doc 'dynasty' still holds the open dynasty. Other dynasties go to
   docs 'slot-<id>' plus an index doc 'slots'; cloudInit brings back any that this device does not have.
   A cloud copy of a DIFFERENT dynasty never replaces the open one: it is filed as another slot instead.
   Node: globalThis.__SL exports the pieces for tools/test-slots.mjs. */
const SLX='saturday-dynasty-slots',slotKey=id=>'saturday-dynasty-slot-'+id;
const SL={ix:null,busy:0,qt:0,del:null,UI0:null};
onUpgrade(s=>{s.sid??=''});
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
// never Math.random: seeded test runs must not shift (tools/lib-seeded.mjs)
let slN=0;const slNewId=()=>{let r='';try{if(typeof crypto!=='undefined'&&crypto.getRandomValues)r=Array.from(crypto.getRandomValues(new Uint8Array(3)),b=>b.toString(36)).join('')}catch(e){}return Date.now().toString(36)+(++slN).toString(36)+r};
function slRead(){try{const o=JSON.parse(lsGet(SLX)||'null');if(o&&Array.isArray(o.L))return o}catch(e){}return null}
function slIx(){if(!SL.ix){const o=slRead()||{};SL.ix={v:1,act:o.act??null,L:Array.isArray(o.L)?o.L:[],open:o.open?1:0,del:Array.isArray(o.del)?o.del:[]}}return SL.ix}
function slWrite(){const ix=slIx();ix.del=ix.del.slice(-60);return lsSet(SLX,JSON.stringify(ix))}
// What the menu shows for one save: school, coach, year, record, phase, last played.
function slMeta(s,id){const prev=S;S=s;try{const t=s.T[s.u]||{},rc=recs(),r=rc[s.u]||{w:0,l:0};
    return{id,n:String(t.n||'Dynasty'),ab:String(t.ab||''),c1:t.c1||'#2c7c44',c2:t.c2||'#ffffff',co:String((s.coach&&s.coach.n)||'Coach'),yr:s.yr,w:r.w|0,l:r.l|0,ph:s.ph==='off'?'Offseason':phShort(),at:s.at||0,live:s.live?1:0,lvl:(s.coach&&s.coach.lvl)||1,fp:slFp(s)}}
  catch(e){return{id,n:'Dynasty',ab:'',c1:'#2c7c44',c2:'#ffffff',co:'Coach',yr:s&&s.yr,w:0,l:0,ph:'',at:(s&&s.at)||0,live:0,lvl:1}}finally{S=prev}}
const slEnt=id=>slIx().L.find(e=>e.id===id);
function slPut(m){const ix=slIx(),i=ix.L.findIndex(e=>e.id===m.id);if(i>=0)ix.L[i]=m;else ix.L.push(m)}
// The menu list: the open dynasty first (live numbers), then the rest by last played.
function slList(){const ix=slIx();if(S&&S.sid)slPut(slMeta(S,S.sid));return ix.L.slice().sort((a,b)=>((b.id===ix.act&&!!S)-(a.id===ix.act&&!!S))||(b.at||0)-(a.at||0))}
// Same dynasty? By slot id when both have one, else by coach, first school and first season.
const slFp=s=>{const c=s.coach||{},h=s.hist||[];return (c.n||'')+'|'+((c.jobs&&c.jobs[0])??'')+'|'+(h.length?h[h.length-1].y:s.yr)};
const slSame=(a,b)=>a.sid&&b.sid?a.sid===b.sid:slFp(a)===slFp(b);
// Gives the open dynasty a slot (new games, imports, old saves). Called from save() and at boot.
function slClaim(){if(!S)return;const ix=slIx();if(!S.sid){S.sid=ix.act&&!slEnt(ix.act)?ix.act:slNewId()}
  if(ix.act!==S.sid){ix.act=S.sid;slPut(slMeta(S,S.sid));slWrite()}else if(!slEnt(S.sid)){slPut(slMeta(S,S.sid));slWrite()}}
// Boot: an old single save becomes slot 1; index lines whose data is gone are dropped.
function slBoot(){const ix=slIx();SL.UI0=JSON.stringify(UI);
  if(S){const had=!!S.sid;slClaim();if(!had)lsSet(KEY,JSON.stringify(S))} // keep the id with the save, without touching S.at
  else if(ix.act){const id=ix.act;ix.act=null;if(!lsGet(slotKey(id)))ix.L=ix.L.filter(e=>e.id!==id)}
  ix.L=ix.L.filter(e=>e.id===ix.act||lsGet(slotKey(e.id))!=null);slWrite();return ix}
const slOpenStraight=()=>!!slIx().open;
// Called from save() when localStorage refuses the write (quota). The dynasty stays open and in memory.
function slQuota(){const n=Date.now();if(n-SL.qt<20000)return;SL.qt=n;
  if(typeof document!=='undefined')toast(slIx().L.length>1?'Phone storage is full, so this could not save. Delete an old dynasty in the menu to make room.':'Phone storage is full, so this could not save. Free up browser storage and keep playing.')}
// Clean per-dynasty screen state when another dynasty opens.
function slUIReset(){let o=null;try{o=JSON.parse(SL.UI0||'null')}catch(e){}
  if(o){for(const k of Object.keys(UI))if(!(k in o)&&k!=='saMute')delete UI[k];Object.assign(UI,o)}
  UI.tab='home';UI.open=null;UI.sid=null;UI.edit=null;UI.reset=0;UI.prevX=null;UI.intro=0;UI.anim=1;UI.menu=0;UI.show=null;UI.sel=null;UI.su=null;UI.draft=null}
// Packs the open dynasty into its slot key (the main key is left alone). false when storage is full.
async function slStash(){if(!S)return true;slClaim();const s=S,id=s.sid;let code;try{code=await encodeSave(s)}catch(e){return false}
  if(!lsSet(slotKey(id),code))return false;slPut(slMeta(s,id));slWrite();slCloudSlot(id,code,s.at);return true}
const slMsg=m=>{if(typeof document!=='undefined')toast(m)};
// Open dynasty `id` from its slot. The open one (if any) is packed away first. Resolves true on success.
async function slOpen(id){const ix=slIx();if(S&&S.sid===id){UI.menu=0;UI.anim=1;render();return true}
  if(SL.busy)return false;SL.busy=1;
  try{const raw=lsGet(slotKey(id));if(raw==null){ix.L=ix.L.filter(e=>e.id!==id);slWrite();slMsg("That dynasty's save is missing");render();return false}
    let s=null;try{s=xfCheck(await decodeSave(raw))}catch(e){}
    if(!s){slMsg("That dynasty's save couldn't be opened");return false}
    s.sid=id;const cur=S;
    if(cur&&!(await slStash())){slMsg('Phone storage is full. Delete an old dynasty to switch.');return false}
    const j=JSON.stringify(s);
    if(!lsSet(KEY,j)){lsDel(slotKey(id)); // make room with the copy we already hold in memory
      if(!lsSet(KEY,j)){lsSet(slotKey(id),raw);if(cur)lsDel(slotKey(cur.sid));slMsg('Phone storage is full. Delete an old dynasty to switch.');return false}}
    lsDel(slotKey(id));ix.act=id;S=s;slPut(slMeta(s,id));slWrite();
    slUIReset();if(typeof XF!=='undefined')XF.at=-1;
    render();if(typeof cloudPush==='function')cloudPush();slCloudGone(id);slMsg('Welcome back to '+T(S.u).n);return true}
  finally{SL.busy=0}}
// Leave the open dynasty (packed into its slot) and start the new-dynasty setup.
async function slNew(){if(SL.busy)return false;SL.busy=1;
  try{if(S){if(!(await slStash())){slMsg('Phone storage is full. Delete an old dynasty to start another.');return false}lsDel(KEY);slIx().act=null;slWrite();S=null}
    slUIReset();UI.draft=null;UI.su=null;UI.sel=null;render();return true}finally{SL.busy=0}}
// Delete a dynasty for good (the menu asks first).
function slDelete(id){const ix=slIx();
  if(S&&S.sid===id){lsDel(KEY);S=null;ix.act=null;if(typeof DB!=='undefined'&&DB)DB.collection('data/users/'+UID).doc('dynasty').delete().catch(()=>{})}
  else lsDel(slotKey(id));
  ix.L=ix.L.filter(e=>e.id!==id);if(!ix.del.includes(id))ix.del.push(id);slWrite();slCloudGone(id);return true}
// A save from elsewhere (import) becomes the open dynasty; the current one is kept as a slot.
async function slAdopt(s){if(S&&!(await slStash())){slMsg('Phone storage is full. Delete an old dynasty first.');return false}
  const ix=slIx();if(!s.sid||slEnt(s.sid)||ix.del.includes(s.sid))s.sid=slNewId();S=s;ix.act=null;slClaim();return true}
/* ----- cloud: other dynasties as extra docs ----- */
const slDoc=n=>DB.collection('data/users/'+UID).doc(n);
function slCloudIdx(){if(typeof DB==='undefined'||!DB||!cloudOK)return;const ix=slIx();slDoc('slots').set({j:JSON.stringify({L:ix.L.filter(e=>e.id!==ix.act),del:ix.del}),at:Date.now()}).catch(()=>{})}
function slCloudSlot(id,code,at){if(typeof DB==='undefined'||!DB||!cloudOK)return;cloudPutBig('slot-'+id,code,at).then(()=>slCloudIdx(),()=>{try{toast("Couldn't copy that dynasty to your account")}catch(e){}})} // pieces, like the open dynasty (80-saving.js)
function slCloudGone(id){if(typeof DB==='undefined'||!DB||!cloudOK)return;slDoc('slot-'+id).delete().catch(()=>{});slCloudIdx()}
// cloudInit found doc 'dynasty' (rs, already parsed). Returns true when it changed what is open.
async function slFromCloud(rs){const ix=slIx();
  if(S?slSame(S,rs):!ix.L.length){if(S&&(rs.at||0)<=(S.at||0))return false;const was=!!S;const sid=S&&S.sid;S=upgradeSave(rs);if(sid)S.sid=sid;slClaim();lsSet(KEY,JSON.stringify(S));if(!was)UI.menu=1;return true}
  if(rs.sid&&ix.del.includes(rs.sid))return false;
  const e=rs.sid?ix.L.find(x=>x.id===rs.sid&&x.id!==ix.act):ix.L.find(x=>x.id!==ix.act&&x.fp===slFp(rs));
  if(e&&(rs.at||0)<=(e.at||0))return false;
  const up=upgradeSave(rs);if(!up)return false;up.sid=e?e.id:(rs.sid||slNewId());let code;try{code=await encodeSave(up)}catch(x){return false}
  if(!lsSet(slotKey(up.sid),code))return false;slPut(slMeta(up,up.sid));slWrite();
  if(!e)slMsg('Found '+String(up.T[up.u].n)+' in your account. It is in your dynasty menu.');return false}
// After cloudInit: bring down dynasties this device has never seen.
async function slCloudPull(){if(typeof DB==='undefined'||!DB)return 0;let n=0;
  try{const sn=await withTO(slDoc('slots').get(),10000);if(!sn||!sn.exists)return 0;const d=sn.data(),o=d&&d.j?JSON.parse(d.j):null;if(!o||!Array.isArray(o.L))return 0;const ix=slIx();
    for(const id of o.del||[])if(!ix.del.includes(id))ix.del.push(id);
    for(const m of o.L){if(!m||!m.id||slEnt(m.id)||ix.del.includes(m.id)||(S&&S.sid===m.id))continue;
      const r=await cloudGetBig('slot-'+m.id).catch(()=>null);const j=r&&(r.code||r.j);if(!j)continue;
      let s=null;try{s=xfCheck(await decodeSave(j))}catch(e){}if(!s)continue;s.sid=m.id;if(!lsSet(slotKey(m.id),j))break;slPut(slMeta(s,m.id));n++}
    slWrite();if(n){slMsg(n===1?'1 more dynasty restored from your account':n+' more dynasties restored from your account');render()}}catch(e){}return n}
if(typeof document==='undefined')globalThis.__SL={SL,slIx,slRead,slBoot,slList,slMeta,slOpen,slNew,slDelete,slAdopt,slStash,slClaim,slFromCloud,slCloudPull,slQuota,slSame,slotKey,SLX,KEY,reset:()=>{SL.ix=null}};
