/* ---------- roster control: release, suspend, depth moves (logic; views in 93b-manage-views.js) ----------
   Release (cut) works mid-season and in the offseason. A released player leaves S.ros for good, drops out of the
   manual depth chart (S.dc) and so out of every later lineup and box score, and frees his scholarship: recruiting
   class space comes straight from openSpots(), which counts S.ros. The game has no chemistry meter, so the cost of
   cutting a starter mid-season uses the existing weekly locker-room modifier (S.mod, the one weekly decisions move):
   -1 offense or defense for this week's game, plus a news item. Released players with some talent may land at a
   CPU school through the portal at season's end (a news line; CPU rosters are not modelled player by player).
   Limits: never below ROS_MIN players, never below posMin(pos) at a position the release touches, and in season
   never fewer healthy players than starters there. No releases while a game is live.
   Suspend: p.sus = the round (S.wkey) he sits; planOf treats him as a week off, so he only plays if nobody else can.
   State: S.cutL [{i,n,p,o,yr,st,tm?}] (released players, newest last, kept short), p.sus. */
const ROS_MIN=45;
const posMin=pos=>(START[pos]||1)+(pos==='K'||pos==='P'?0:1);
onUpgrade(S=>{S.cutL??=[];if(!Array.isArray(S.cutL))S.cutL=[]});
const isStarter=p=>POS.some(q=>starters(q).includes(p));
// '' if these players can go, else the reason
function cutBlock(ids){ids=[].concat(ids).map(Number);const set=new Set(ids);if(!S||S.live)return 'Finish the game in progress first.';
  const L=S.ros.filter(p=>set.has(p.i));if(!L.length)return 'Pick a player first.';
  const left=S.ros.filter(p=>!set.has(p.i));if(left.length<ROS_MIN)return `A roster needs at least ${ROS_MIN} players. This would leave ${left.length}.`;
  for(const pos of new Set(L.map(p=>p.p))){const at=left.filter(p=>p.p===pos),fit=at.filter(p=>!(p.inj>0)),m=posMin(pos);
    if(at.length<m)return `You need at least ${m} ${pos}${m>1?'s':''} on the roster. This would leave ${at.length}.`;
    if(S.ph!=='off'&&fit.length<START[pos])return `Only ${fit.length} healthy ${pos}${fit.length===1?'':'s'} would be left, and ${START[pos]} must start.`}
  return ''}
// what a release would do, for the confirmation sheet
function cutInfo(ids){ids=[].concat(ids).map(Number);const set=new Set(ids),L=S.ros.filter(p=>set.has(p.i)),b=openSpots(),keep=S.ros;
  let a=b;try{S.ros=keep.filter(p=>!set.has(p.i));a=openSpots()}finally{S.ros=keep}
  const st=L.filter(isStarter),inS=S.ph!=='off';
  return {L,st,spB:b,spA:a,off:inS&&st.some(p=>OW[p.p]),def:inS&&st.some(p=>DW[p.p]),sr:L.filter(p=>p.y>=4).length,why:cutBlock(ids)}}
function cutPlayers(ids){ids=[].concat(ids).map(Number);const why=cutBlock(ids);if(why)return {err:why};const inf=cutInfo(ids),set=new Set(ids);
  S.ros=S.ros.filter(p=>!set.has(p.i));for(const k in S.dc){S.dc[k]=S.dc[k].filter(i=>!set.has(i));if(!S.dc[k].length)delete S.dc[k]}
  if(UI.open!=null&&set.has(UI.open))UI.open=null;
  if(inf.off)S.mod.off=(S.mod.off||0)-1;if(inf.def)S.mod.def=(S.mod.def||0)-1;
  const stI=new Set(inf.st.map(p=>p.i));
  for(const p of inf.L){S.cutL.push({i:p.i,n:p.f+' '+p.l,p:p.p,o:p.o,yr:S.yr,st:stI.has(p.i)?1:0});
    if(stI.has(p.i)||p.o>=75)news(`${tn(S.u)} release ${p.p} ${esc(p.f+' '+p.l)}${stI.has(p.i)?', a starter,':''} ${S.ph==='off'?'this offseason':'in the middle of the season'}.`)}
  if(S.cutL.length>40)S.cutL=S.cutL.slice(-40);
  calcUR();emit('rosterCut',inf.L);return {ok:1,inf}}
// portal landing spots for released players, decided when the season ends
on('endSeason',()=>{for(const c of S.cutL||[]){if(c.yr!==S.yr||c.tm!=null)continue;c.tm=-1;if(c.o<58||R()>.6)continue;
  const L=S.T.filter(t=>t.id!==S.u&&t.pr<=60+c.o*.3);const t=L.length?pick(L):null;if(!t)continue;c.tm=t.id;
  news(`Released by ${tn(S.u)}, ${c.p} ${esc(c.n)} lands at ${tn(t.id)} through the transfer portal.`)}});
/* suspension: sits this round's game */
const susOn=p=>!!p&&p.sus!=null&&p.sus===S.wkey&&S.ph!=='off';
function suspend(id){const p=S.ros.find(x=>x.i===+id);if(!p||S.ph==='off'||S.live)return false;if(susOn(p)){p.sus=null;return true}
  if(!uGame())return false;p.sus=S.wkey;return true}
/* depth: move a player within his position's order (S.dc), to the top, or one slot either way */
function depthMove(id,how){const p=S.ros.find(x=>x.i===+id);if(!p||p.inj>0)return false;const L=depth(p.p).map(x=>x.i),i=L.indexOf(p.i);if(i<0)return false;
  if(how==='top'){if(i===0)return false;L.splice(i,1);L.unshift(p.i)}else if(how==='up'){if(i===0)return false;[L[i-1],L[i]]=[L[i],L[i-1]]}
  else if(how==='down'){if(i>=L.length-1)return false;[L[i+1],L[i]]=[L[i],L[i+1]]}else return false;S.dc[p.p]=L;calcUR();return true}
// why a position change is not possible right now ('' = it is)
function posMoveWhy(p,to){if(!PMV[p.p]||!PMV[p.p].includes(to))return 'Not a position he can learn.';if(p.pmv===S.yr)return 'He already changed position this year.';
  if(S.live)return 'Finish the game first.';if(S.ros.filter(x=>x.p===p.p).length<=NEED[p.p]&&S.ros.length>=64)return `You are thin at ${p.p} and the roster is full, so no walk-on can replace him.`;return ''}
