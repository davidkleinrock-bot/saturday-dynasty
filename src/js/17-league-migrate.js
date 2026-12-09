/* ---------- league migration for v1 saves ----------
   v1 shipped 40 invented schools with nicknames in 4 conferences. Old dynasties keep their league shape, ids, schedules and results;
   schools that still carry their v1 default name are renamed to a state/place name with its school colors, and nicknames are no longer shown.
   V1T row: [v1 school, v1 nickname, v1 abbr, v1 main, v1 trim, new school] in v1 team-id order. */
const V1CF=['Coastal League','Heartland League','Southern Pines','Frontier Conference'];
const V1T=[['Kingsbridge','Knights','KNG','#5b2a86','#e0c068','Clemson'],['Harbor City','Gulls','HBC','#1d4e89','#f2c14e','Florida State'],['Marlow State','Marauders','MAR','#a4161a','#f5f3f4','Miami'],['Wexford','Wolves','WEX','#2b2d42','#8d99ae','Georgia Tech'],['Pinecrest Tech','Engineers','PTC','#c75000','#222222','Virginia Tech'],['Bayport','Pelicans','BAY','#0f7c8c','#f4a259','North Carolina'],['Ashford','Foxes','ASH','#7a1f2b','#e9c46a','North Carolina State'],['Grayson State','Bison','GSU','#3b5b2a','#d9b26f','West Virginia'],['Saltmarsh','Herons','SAL','#4a6fa5','#ffffff','Syracuse'],['Cedar Ridge','Rams','CDR','#146b3a','#f1e4c3','Pittsburgh'],['Prairie State','Stampede','PRS','#9b1d20','#f0e6d2','Ohio State'],['Ironwood','Miners','IRW','#1c3144','#d4a017','South Bend'],['Fort Lyle','Cavalry','FTL','#1f3a93','#e74c3c','Michigan State'],['Ridgeway','Rangers','RDG','#006d5b','#f2f2f2','Michigan'],['Maple Falls','Lumberjacks','MPF','#8c2f1b','#7fd1a5','Wisconsin'],['Blue River','Otters','BRV','#0b6e99','#ffd166','Iowa'],['Clearwater Tech','Comets','CWT','#3a0ca3','#4cc9f0','Nebraska'],['Redfield','Raptors','RED','#b5121b','#f1f1f1','Minnesota'],['Hollow Creek','Hornets','HOL','#222222','#ffc300','Illinois'],['Granite Bluff','Goats','GRB','#5c677d','#e5e5e5','Northern Illinois'],['Magnolia State','Monarchs','MAG','#6a0d2f','#f5d0a9','Georgia'],['Palmetto Bay','Sharks','PAL','#005f73','#94d2bd','Alabama'],['Delta Valley','Gators','DEL','#1b5e20','#ff8f00','Auburn'],['Live Oak','Lions','LOK','#4b2e83','#d8c690','Florida'],['Tidewater','Titans','TDW','#0a2342','#2ca58d','Louisiana State'],['Cypress Point','Cougars','CYP','#b23a48','#fcb9b2','Tennessee'],['Bayou Tech','Bayhawks','BYT','#3d405b','#e07a5f','Kentucky'],['Copper Springs','Coyotes','CPS','#b87333','#2e2e2e','Mississippi'],['Crescent Bay','Crusaders','CRB','#12355b','#ff5a6e','New Orleans'],['Sable Coast','Stingrays','SAB','#2f3e46','#a7d1b1','Memphis'],['Canyon State','Condors','CNY','#bf360c','#ffe0b2','Texas'],['Summit Valley','Eagles','SUM','#0d47a1','#ffca28','Oregon'],['Sierra Tech','Sentinels','SIT','#37474f','#ff7043','Washington'],['Timberline','Bears','TBL','#3e2723','#a5d6a7','Oklahoma'],['Mesa Grande','Mustangs','MES','#8e24aa','#fdd835','Arizona State'],['Silver Peak','Scorpions','SLP','#455a64','#cfd8dc','Southern California'],['High Desert','Hawks','HDH','#e65100','#4e342e','Palo Alto'],['Westport','Sea Lions','WSP','#00695c','#fff59d','Arizona'],['Redrock','Rattlers','RRK','#a1260d','#f4e1c1','Boise State'],['Golden Plains','Pronghorns','GPL','#8a6a00','#ffe08a','Fresno State']];
MIG.push(s=>{
  if(!s.cfn){const n=Math.max(...s.T.map(t=>t.cf||0))+1;s.cfn=Array.from({length:n},(_,c)=>V1CF[c]||'Conference '+(c+1))}
  for(const t of s.T){if(t.rg==null)t.rg=t.cf;if(t.bp==null)t.bp=t.pr}
  if(s.lgm)return;s.lgm=1;
  /* [old text, new text] pairs to fix stored news and logs; longest first */
  const rep=[],used=new Set(s.T.map(t=>t.n));
  for(const t of s.T){const d=V1T[t.id],old=t.n,nick=t.m;
    if(d&&s.T.length===V1T.length&&t.n===d[0]&&!used.has(d[5])){const nw=TD0.find(x=>x[0]===d[5]);if(nw){t.n=nw[0];used.add(t.n);if(t.ab===d[2])t.ab=nw[2];if(t.c1===d[3]&&t.c2===d[4]){t.c1=nw[3];t.c2=nw[4]}}}
    if(nick){rep.push([esc(old+' '+nick),esc(t.n)]);rep.push([esc(nick).toUpperCase()+'!',esc(t.n).toUpperCase()+'!'])}
    if(old!==t.n)rep.push([esc(old),esc(t.n)])}
  rep.sort((a,b)=>b[0].length-a[0].length);
  const fix=x=>{if(typeof x!=='string')return x;for(const [a,b] of rep)if(x.includes(a))x=x.split(a).join(b);return x};
  if(Array.isArray(s.news))s.news=s.news.map(fix);
  if(s.ev&&s.ev.tx)s.ev.tx=fix(s.ev.tx);
  if(s.live&&Array.isArray(s.live.log))for(const l of s.live.log)if(l&&l.tx)l.tx=fix(l.tx);
  const nm=id=>s.T[id]?s.T[id].n:null;
  for(const id in s.rec||{}){const d=V1T[id],r=s.rec[id];if(d&&r&&nm(id))for(const k in r)if(r[k]&&r[k].n===d[0])r[k].n=nm(id)}
  for(const c of s.champs||[])if(nm(c.id))c.n=nm(c.id);
  for(const h of s.hist||[]){const d=V1T[h.id];if(d&&h.n===d[0]&&nm(h.id)&&s.T.length===V1T.length)h.n=nm(h.id)}
});
/* Optional, offseason only: move an old 40-team dynasty into the current league. The 40 schools keep their ids, names, colors,
   ratings and history and take the conference seats of the schools they were renamed after; the rest of the league joins as new teams. */
const canExpand=()=>!!S&&S.T.length===V1T.length&&S.cfn.length===V1CF.length&&S.cfn.every((n,i)=>n===V1CF[i]);
function expandLeague(){if(!canExpand()||S.ph!=='off')return false;const at=[],used=new Set(S.T.map(t=>t.n)),n0=S.T.length;
  for(const t of S.T){const k=TD0.findIndex(d=>d[0]===V1T[t.id][5]);if(k<0||at[k])return false;at[k]=t}
  TD0.forEach((d,k)=>{let t=at[k];if(t){t.cf=d[6];t.rg=d[7];t.bp=d[5]}else{t=at[k]=newTeam(d,S.T.length);if(used.has(t.n))t.n+=' Tech';S.T.push(t);for(const r of [S.rk,S.prk,S.ck,S.pck,S.pw])if(r)r[t.id]=S.T.length}});
  setRivals(at);S.cfn=CONF.slice();S.lgx=S.yr;news(`The league grows to ${S.T.length} schools in ${S.cfn.length} conferences. ${tn(S.u)} join the ${esc(cfN(T(S.u).cf))}.`);return S.T.length>n0}
ACT.expand=()=>{if(!canExpand()||S.ph!=='off')return;if(!UI.xp){UI.xp=1;render();return}UI.xp=0;if(expandLeague()){save();render();toast('Welcome to the '+cfN(T(S.u).cf))}};
addSlot('legacy.league',()=>canExpand()?`<details class="set" data-k="lg" ${(UI.dk||{}).lg||UI.xp?'open':''}><summary>League</summary><div><p class="mu sm">This dynasty plays in the original 40-school, 4-conference league. You can move it into the ${TD0.length}-school national league with ${CONF.length} conferences. Your schools keep their names, colors, ratings and history. Conferences, rivalries and trophies change, and it cannot be undone.</p>${S.ph==='off'?`<button class="btn sm" data-a="expand" style="margin-bottom:14px;${UI.xp?'background:#a4161a;color:#fff;border-color:#a4161a':''}">${UI.xp?'Tap again to expand':'Expand the league'}</button>`:'<p class="mu sm" style="margin-bottom:14px">Available in the offseason, before you start the next year.</p>'}</div></details>`:'');
Object.assign(TEST,{V1T,expandLeague,canExpand});
