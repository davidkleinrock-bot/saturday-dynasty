/* ---------- polls & rankings ----------
   S.pw: power ranking (under the hood). S.rk: Media poll (the headline Top 25, used by rkTag and the rest of the game).
   S.ck: Coaches poll. S.cfp: playoff committee ranking, out for the last five weeks of the regular season and used for seeding.
   S.prk / S.pck / S.pcf hold last week's ranks. All are {teamId: rank}. */
const hsh=(a,b)=>{let x=(Math.imul(a+1,2654435761)^Math.imul(b+7,40503))>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;x=Math.imul(x,3266489917)>>>0;x^=x>>>16;return(x>>>0)/4294967296};
const hgs=(id,salt)=>(hsh(id,salt)+hsh(id,salt+977)+hsh(id,salt+1987)-1.5)*2;
function powerScores(rc){const sc={},sos={};for(const t of S.T){const r=rc[t.id],gp=r.w+r.l;let s=.5;if(gp){s=0;for(const o of r.op){const q=rc[o];s+=(q.w+q.l)?q.w/(q.w+q.l):.5}s/=r.op.length}sos[t.id]=s;sc[t.id]=gp?r.w*9-r.l*11+(r.pf-r.pa)/gp*.3+(t.off+t.def)/2*.55+s*14:(t.off+t.def)/2*.6+t.pr*.25}return{sc,sos}}
/* The committee: the power score plus schedule strength, wins over ranked teams, bad losses and conference titles. No voter noise. */
function cfpScores(sc,sos){const n=S.T.length,pw=S.pw,q={},o={};for(const t of S.T)q[t.id]=0;
  for(const g of allGames()){if(g.hs==null)continue;const w=winner(g),l=loser(g);q[w]+=pw[l]<=10?3:pw[l]<=25?2:pw[l]<=n/2?.5:0;q[l]-=pw[w]>n*.6?3:pw[w]>25?1:0}
  const ch=S.ccg.filter(g=>g.hs!=null).map(winner);for(const t of S.T)o[t.id]=sc[t.id]+q[t.id]*1.6+(sos[t.id]-.5)*12+(ch.includes(t.id)?5:0);return o}
/* One poll: blend each team's score with the score its old spot is worth (voter inertia), add noise, then make sure every team that lost this week drops. */
function pollRank(sc,prev,inertia,noise,lost,salt){const ids=S.T.map(t=>t.id),n=ids.length,sorted=ids.map(id=>sc[id]).sort((a,b)=>b-a),v={};
  for(const id of ids){const p=prev&&prev[id];v[id]=(p?(1-inertia)*sc[id]+inertia*sorted[Math.min(n,p)-1]:sc[id])+(noise?noise*hgs(id,salt):0)}
  const ord=ids.slice().sort((a,b)=>v[b]-v[a]||a-b);
  if(prev)for(const id of ord.filter(x=>lost.has(x)&&prev[x]).sort((a,b)=>prev[b]-prev[a])){const i=ord.indexOf(id),want=Math.min(n-1,prev[id]);if(i<want){ord.splice(i,1);ord.splice(want,0,id)}}
  const out={};ord.forEach((id,i)=>out[id]=i+1);return out}
const cfpOn=()=>S.ph==='ccg'||(S.ph==='reg'&&S.wk>=S.sch.length-5&&S.sch[S.wk]&&S.sch[S.wk].some(g=>g.hs!=null));
function rankAll(){const rc=recs(),{sc,sos}=powerScores(rc),ids=S.T.map(t=>t.id),lost=new Set(roundGames().filter(g=>g.hs!=null).map(loser));
  const key=S.yr+':'+S.wkey,again=S.rkk===key,has=o=>o&&Object.keys(o).length?o:null,salt=(S.yr*131+S.wkey)*4;S.rkk=key;
  S.pw={};ids.slice().sort((a,b)=>sc[b]-sc[a]||a-b).forEach((id,i)=>S.pw[id]=i+1);
  if(!again){S.prk={...S.rk};S.pck={...(S.ck||S.rk)}}
  S.rk=pollRank(sc,has(S.prk),.3,3.2,lost,salt);S.ck=pollRank(sc,has(S.pck),.45,2.4,lost,salt+1);
  if(cfpOn()){if(!again)S.pcf=S.cfp?{...S.cfp}:null;S.cfp=pollRank(cfpScores(sc,sos),has(S.pcf),0,0,lost,0)}
  else if(S.ph==='reg'){S.cfp=null;S.pcf=null}}
MIG.push(s=>{if(!s.ck||!Object.keys(s.ck).length)s.ck={...(s.rk||{})};if(!s.pck)s.pck={...(s.prk||s.ck)};if(!s.pw)s.pw={...(s.rk||{})};if(s.cfp===undefined)s.cfp=null;if(s.pcf===undefined)s.pcf=null});
/* The ranking that seeds the playoff: the committee's once it is out, the Media poll before that. */
const seedRk=()=>S.cfp||S.rk;
Object.assign(TEST,{pollRank,powerScores,cfpOn,genSched});
