/* ---------- weeks & postseason ---------- */
function mergeStats(g){for(const id in g.ps){const p=S.ros.find(x=>x.i==id);if(!p)continue;for(const k in g.ps[id])p.s[k]=(p.s[k]||0)+g.ps[id][k]}const pl=playedIds(g);for(const p of S.ros)if(pl.has(p.i))p.gp=(p.gp||0)+1}
function finishUser(g){const gm=uGame();if(!gm){S.live=null;return}gm.hs=g.s[gm.h];gm.as=g.s[gm.a];gm.ot=g.ot?1:0;mergeStats(g);
  const won=winner(gm)===S.u,op=oth(gm,S.u),us=g.s[S.u],them=g.s[op];const lab=gLabel(gm);
  let pts=won?10+(S.rk[op]<=25?6:0)+(gm.rv?8:0)+(S.ph==='po3'||S.ph==='p4'?40:gm.b||(S.ph==='po1'&&gm.n)?15:isPost()?20:S.ph==='ccg'?25:0):2;S.pts+=pts;
  if(gm.rv){if(won)S.coach.rw++;else S.coach.rl++;news(`${won?tn(S.u)+' keep':tn(op)+' take'} the ${esc(T(S.u).tr)}.`)}
  const vis=S.pool.filter(p=>p.vs);for(const p of vis){p.vs=0;const g2=(won?rf(30,45):rf(8,15))*rMult(p)*(gm.rv?1.25:1)*(1+coachBonus('visit'));p.ui+=g2}
  if(vis.length)news(`${vis.length} recruit${vis.length>1?'s':''} on campus saw a ${won?'win. Big boost to interest':'loss. Interest barely moved'}.`);
  S.lastRes={won,us,them,op,lab,ot:gm.ot,rk:S.rk[op],pts};news(`${won?'Win':'Loss'}: ${tn(S.u)} ${us}, ${rkTag(op)}${tn(op)} ${them}${gm.ot?' (OT)':''}. ${lab}.`);
  emit('userGameDone',gm,g,won);
  S.live=null;completeRound()}
function completeRound(){
  for(const gm of roundGames())if(gm.hs==null)quickGame(gm);
  for(const gm of roundGames()){const w=winner(gm),l=loser(gm);if(!hasU(gm)&&S.rk[l]<=10&&S.rk[w]>S.rk[l]+6)news(`Upset: ${rkTag(w)}${tn(w)} beat #${S.rk[l]} ${tn(l)} ${Math.max(gm.hs,gm.as)}-${Math.min(gm.hs,gm.as)}.`)}
  emit('roundDone',S.ph,S.wk);
  if(S.ph!=='po3'&&S.ph!=='p4')recruitWeek();
  for(const p of S.pool)p.vs=0;
  S.mod={off:0,def:0};S.wkey++;S.ev=null;
  rankAll();
  if(S.ph==='reg'){const pub0=wkNo(S.wk)===9;S.wk++;if(S.wk<S.sch.length)newEvent();
    if(pub0&&crPub())news(`The Playoff Committee releases its first ranking. ${tn(selTop())} sit at #1${S.cr[S.u]<=25?`, ${tn(S.u)} at #${S.cr[S.u]}`:''}.`);
    if(S.wk>=S.sch.length){S.ph='ccg';S.ccg=confs().map(c=>{const st=standings(c);return{h:st[0],a:st[1],hs:null,as:null,c:false,cf:c}});if(S.ccg.some(hasU))news(`${tn(S.u)} are headed to the ${esc(cfn(T(S.u).cf))} championship game.`)}}
  else if(S.ph==='ccg'){S.cch=S.ccg.map(winner);S.ccg.forEach(g=>news(`${tm(winner(g))} win the ${esc(cfn(g.cf))} title.`));setPostseason()}
  else if(S.ph==='p1'){const w=S.po[0].map(winner),sd=S.seed;S.po[1]=[0,1,2,3].map(i=>pg(sd[i],w[3-i],2));S.ph='p2';postNews()}
  else if(S.ph==='p2'){const w=S.po[1].map(winner);S.po[2]=[[0,3],[1,2]].map(([x,y])=>pg(w[x],w[y],3));S.ph='p3';postNews()}
  else if(S.ph==='p3'){const w=S.po[2].map(winner);S.po[3]=[pg(w[0],w[1],4)];S.ph='p4';postNews()}
  else if(S.ph==='p4'){endSeason()}
  // v1 saves that were already inside the old 8-team playoff finish it in the old format
  else if(S.ph==='po1'){const w=S.po[0].map(winner);S.po[1]=[[0,1],[2,3]].map(([x,y])=>({h:w[x],a:w[y],hs:null,as:null,c:false}));S.ph='po2'}
  else if(S.ph==='po2'){const w=S.po[1].map(winner);S.po[2]=[{h:w[0],a:w[1],hs:null,as:null,c:false}];S.ph='po3'}
  else if(S.ph==='po3'){endSeason()}
}
/* ---------- 12-team playoff and bowls ----------
   Field: the five highest-ranked conference champions + seven at-large, by the Committee ranking.
   Seeds 1-4 (byes) are the four highest-ranked champions; seeds 5-12 follow the ranking.
   First round 5v12, 6v11, 7v10, 8v9 at the higher seed; quarterfinals 1-4 host; then semis and title game.
   Every other 6+ win school is paired into a named bowl (CPU games too). */
const seedOf=id=>(S.seed||[]).indexOf(id)+1;
const uAlive=()=>isPost()&&seedOf(S.u)>0&&!S.po.some(r=>r.some(g=>g.hs!=null&&loser(g)===S.u));   // user still alive in the playoff
const selTop=()=>{const r=selRank();return S.T.map(t=>t.id).sort((a,b)=>r[a]-r[b])[0]};
function pg(x,y,rd){const sx=seedOf(x),sy=seedOf(y),hi=!sy||(sx&&sx<sy)?x:y;return{h:hi,a:hi===x?y:x,hs:null,as:null,c:false,po:rd}}
function pickField(rk){const ids=S.T.map(t=>t.id).sort((a,b)=>rk[a]-rk[b]),chs=[...new Set(S.cch||[])].sort((a,b)=>rk[a]-rk[b]);
  const auto=chs.slice(0,Math.min(5,chs.length)),f=new Set(auto);for(const id of ids){if(f.size>=12)break;f.add(id)}
  const byes=auto.slice(0,4),rest=[...f].filter(id=>!byes.includes(id)).sort((a,b)=>rk[a]-rk[b]);return [...byes,...rest]}
function pickBowls(rk,field,wins){const fs=new Set(field),el=S.T.map(t=>t.id).filter(id=>!fs.has(id)&&wins(id)>=6).sort((a,b)=>rk[a]-rk[b]);
  const n=Math.min(BOWLS.length,Math.floor(el.length/2));let pool=el.slice(0,n*2);
  if(n&&el.includes(S.u)&&!pool.includes(S.u))pool[pool.length-1]=S.u;   // the user always gets a bid when eligible
  const met=new Set(allGames().map(g=>g.h<g.a?g.h+'_'+g.a:g.a+'_'+g.h)),out=[];
  while(pool.length>1){const a=pool.shift();let j=pool.findIndex((b,k)=>k<5&&T(b).cf!==T(a).cf&&!met.has(a<b?a+'_'+b:b+'_'+a));if(j<0)j=0;const b=pool.splice(j,1)[0];out.push([a,b])}
  return out}
function setPostseason(){const rk=selRank(),rc=recs();
  const field=pickField(rk);S.seed=field;
  S.po=[[],[],[],[]];S.po[0]=[[4,11],[5,10],[6,9],[7,8]].map(([x,y])=>pg(field[x],field[y],1));
  S.bowls=pickBowls(rk,field,id=>rc[id].w).map(([a,b],k)=>({h:a,a:b,hs:null,as:null,c:false,b:1,n:BOWLS[k]}));S.bowl=null;
  news(`The 12-team playoff field is set. ${tn(field[0])} are the top seed.`);
  const sd=seedOf(S.u),ub=uBowl();
  if(sd)news(sd<=4?`${tn(S.u)} are the #${sd} seed and earn a first-round bye!`:`${tn(S.u)} are in the playoff as the #${sd} seed${sd<=8?' and host a first-round game':''}!`);
  else if(ub)news(`${tn(S.u)} accept a bid to the ${esc(ub.n)} against ${tn(oth(ub,S.u))}.`);
  else news(`${tn(S.u)} miss the playoff${rc[S.u].w>=6?' and are left out of the bowl picture':' and stay home for the holidays'}.`);
  S.ph='p1'}
function postNews(){if(roundGames().some(hasU))news(`${tn(S.u)} ${S.ph==='p2'&&seedOf(S.u)<=4?'open their playoff run in':'advance to'} the ${roundName().replace('Playoff ','').toLowerCase()}.`)}
/* Projections for the Bowls screen before the field is set: projected conference champs = current leaders,
   projected wins = current wins + remaining games at the current win rate. */
function postProj(){const rc=recs(),rk=selRank(),left={};for(const g of S.sch.slice(S.ph==='reg'?S.wk:S.sch.length).flat())if(g.hs==null){left[g.h]=(left[g.h]||0)+1;left[g.a]=(left[g.a]||0)+1}
  const cch=S.ph==='ccg'?S.ccg.map(g=>S.rk[g.h]<S.rk[g.a]?g.h:g.a):confs().map(c=>standings(c)[0]),keep=S.cch;S.cch=cch;const field=pickField(rk);S.cch=keep;
  const pw=id=>{const r=rc[id],gp=r.w+r.l,p=gp?r.w/gp:.5;return r.w+(left[id]||0)*p};
  return{field,cch,bowls:pickBowls(rk,field,pw).map(([a,b],k)=>({h:a,a:b,n:BOWLS[k]}))}}

