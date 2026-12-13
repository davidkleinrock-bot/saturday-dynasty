/* ---------- saving ---------- */
let DB=null,UID=null,cloudOK=false,inflight=false,pend=false,ctimer=null;
function save(){if(!S)return;S.at=Date.now();if(typeof slClaim==='function')slClaim(); // every dynasty has a slot (83-slots.js)
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(typeof slQuota==='function')slQuota()}cloudPush()}
function okSave(s){return !!(s&&(s.v===1||s.v===SAVE_V)&&s.T)}
// Brings any accepted save (v1 or v2) up to the current shape. Safe to run more than once.
function upgradeSave(s){if(!okSave(s))return null;const prev=S;S=s;try{for(const f of UPGRADES)f(s);s.v=SAVE_V}finally{S=prev}return s}
function loadLocal(){try{const j=localStorage.getItem(KEY);if(j){const s=JSON.parse(j);if(okSave(s))return upgradeSave(s)}}catch(e){}return null}
function cloudPush(){if(!cloudOK)return;clearTimeout(ctimer);ctimer=setTimeout(doPush,1200)}
async function doPush(){if(!DB||!S)return;if(inflight){pend=true;return}inflight=true;try{await DB.collection('data/users/'+UID).doc('dynasty').set({j:JSON.stringify(S),at:S.at})}catch(e){}inflight=false;if(pend){pend=false;doPush()}}
function withTO(p,ms){return Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))])}
async function cloudInit(){try{const C=window.claude;if(!C||!C.use)return;const db=await C.use('db'),user=await C.use('user');if(!db||!user)return;UID=await user.id();if(!UID)return;DB=db;
  const snap=await withTO(DB.collection('data/users/'+UID).doc('dynasty').get(),10000);
  if(snap&&snap.exists){const d=snap.data();if(d&&d.j){const rs=JSON.parse(d.j);if(okSave(rs)&&await slFromCloud(rs)){UI.prevX=null;render();toast('Dynasty loaded from your account')}}}
  cloudOK=true;if(S&&(!snap||!snap.exists||(S.at||0)>((snap.data()||{}).at||0)))cloudPush();await slCloudPull();slCloudIdx()}catch(e){}}

