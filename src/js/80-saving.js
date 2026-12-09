/* ---------- saving ---------- */
let DB=null,UID=null,cloudOK=false,inflight=false,pend=false,ctimer=null;
function save(){if(!S)return;S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}cloudPush()}
function loadLocal(){try{const j=localStorage.getItem(KEY);if(j){const s=JSON.parse(j);if(s&&s.v===1&&s.T)return s}}catch(e){}return null}
function cloudPush(){if(!cloudOK)return;clearTimeout(ctimer);ctimer=setTimeout(doPush,1200)}
async function doPush(){if(!DB||!S)return;if(inflight){pend=true;return}inflight=true;try{await DB.collection('data/users/'+UID).doc('dynasty').set({j:JSON.stringify(S),at:S.at})}catch(e){}inflight=false;if(pend){pend=false;doPush()}}
function withTO(p,ms){return Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))])}
async function cloudInit(){try{const C=window.claude;if(!C||!C.use)return;const db=await C.use('db'),user=await C.use('user');if(!db||!user)return;UID=await user.id();if(!UID)return;DB=db;
  const snap=await withTO(DB.collection('data/users/'+UID).doc('dynasty').get(),10000);
  if(snap&&snap.exists){const d=snap.data();if(d&&d.j){const rs=JSON.parse(d.j);if(rs&&rs.v===1&&rs.T&&(!S||(rs.at||0)>(S.at||0))){S=rs;try{localStorage.setItem(KEY,d.j)}catch(e){}UI.prevX=null;render();toast('Dynasty loaded from your account')}}}
  cloudOK=true;if(S&&(!snap||!snap.exists||(S.at||0)>((snap.data()||{}).at||0)))cloudPush()}catch(e){}}

