/* ---------- dynasty setup & schedule ---------- */
/* Conference names live in the save (S.cfn) so old 4-conference dynasties and the current league both work. */
const cfN=c=>((S&&S.cfn)||CONF)[c]||'Conference',cfS=c=>cfN(c).split(' ')[0];
const cfIds=c=>S.T.filter(t=>t.cf===c).map(t=>t.id);
const newTeam=(d,id)=>({id,n:d[0],m:'',ab:d[2],c1:d[3],c2:d[4],cf:d[6],rg:d[7],pr:d[5],bp:d[5],fac:cl(Math.round((d[5]-50)/9)+ri(-1,1),1,5),aca:ri(1,5),riv:null,tr:null,off:cl(d[5]+ri(-3,3),50,95),def:cl(d[5]+ri(-3,3),50,95)});
/* Rivalries and trophies for the current league; at[k] is the team sitting in TD0 slot k. */
function setRivals(at){const pair=(A,B,tr)=>{if(!A||!B)return;A.riv=B.id;B.riv=A.id;A.tr=B.tr=tr};let b=0;
  for(const c of LEAGUE){c[2].forEach((tr,k)=>pair(at[b+2*k],at[b+2*k+1],tr));b+=c[1].length}
  const ix=n=>at[TD0.findIndex(d=>d[0]===n)];for(const [x,y,tr] of XRIV)pair(ix(x),ix(y),tr)}
function newDynasty(coach,uid,cust){
  S={v:SAVE_V,at:0,yr:2027,pid:0,u:uid,T:TD0.map(newTeam),cfn:CONF.slice(),
    coach:{n:coach||'Coach',rep:35,w:0,l:0,nt:0,cc:0,bw:0,po:0,yrs:0,sec:60,ten:0,rw:0,rl:0,jobs:[uid]},pts:20,up:{str:0,rec:0},idn:null,ev:null,mod:{off:0,def:0},wkey:0,hist:[],champs:[],rec:{},news:[],ph:'reg',wk:0,hrs:50,pool:[],ros:[],sch:[],ccg:[],fr:[],po:[[],[],[]],bowl:null,bowls:[],live:null,rk:{},prk:{}};
  setRivals(S.T);
  if(cust){const t=T(uid);if(cust.n)t.n=cust.n;if(cust.ab)t.ab=cust.ab.toUpperCase().slice(0,4);if(cust.c1)t.c1=cust.c1;if(cust.c2)t.c2=cust.c2}
  S.ros=genRoster(T(uid));for(const f of MIG)f(S);calcUR();newSeason();
}
/* Round robin by the circle method; null is the idle slot for odd groups. Round 0 pairs slot i with slot n-1-i. */
function rr(ids){const n=ids.length,a=ids.slice(),out=[];for(let r=0;r<n-1;r++){const rd=[];for(let i=0;i<n/2;i++)if(a[i]!=null&&a[n-1-i]!=null)rd.push([a[i],a[n-1-i]]);out.push(rd);a.splice(1,0,a.pop())}return out}
/* Conference rounds (at most nine), with every in-conference rivalry in the last one. */
function confRounds(ids){if(ids.length<2)return[];const F=[],B=[],M=[],seen={};
  for(const x of shuf(ids)){const y=T(x).riv;if(!seen[x]&&y!=null&&y!==x&&!seen[y]&&ids.includes(y)&&T(y).riv===x){seen[x]=seen[y]=1;F.push(x);B.unshift(y)}}
  for(const x of shuf(ids))if(!seen[x])M.push(x);if(ids.length%2)M.push(null);
  const rs=rr([...F,...M,...B]);return [...shuf(rs.slice(1)).slice(0,8),rs[0]]}
function matchUp(free,met,key){let best=[];for(let t=0;t<40;t++){const pool=shuf(free),out=[];while(pool.length>1){const x=pool.pop(),j=pool.findIndex(y=>T(y).cf!==T(x).cf&&!met.has(key(x,y)));if(j>=0)out.push([x,pool.splice(j,1)[0]])}if(out.length>best.length)best=out;if(best.length>=free.length>>1)break}return best}
/* Twelve games each for any league shape: conference rounds at the end of the year, rivalries in the final week,
   non-conference games in the open weeks. Leagues with odd-sized conferences get a 13th week, so every team has one bye. */
function genSched(){
  const ids=S.T.map(t=>t.id),cr=S.cfn.map((_,c)=>confRounds(cfIds(c))),NW=12+(S.cfn.some((_,c)=>cfIds(c).length%2)?1:0);
  const W=Array.from({length:NW},()=>[]),busy=W.map(()=>new Set()),need={},hc={},met=new Set(),key=(x,y)=>x<y?x+'-'+y:y+'-'+x,wks=[...Array(NW).keys()];
  for(const id of ids){need[id]=12;hc[id]=0}
  const add=(w,x,y,c)=>{const rv=T(x).riv===y&&T(y).riv===x;let h=x,a=y;if(rv?(S.yr%2?x<y:x>y):(hc[x]>hc[y]||(hc[x]===hc[y]&&R()<.5)))[h,a]=[y,x];
    const g={h,a,hs:null,as:null,c};if(rv)g.rv=1;W[w].push(g);busy[w].add(x);busy[w].add(y);need[x]--;need[y]--;hc[h]++;met.add(key(x,y))};
  cr.forEach(rs=>rs.forEach((rd,i)=>{for(const [x,y] of rd)add(NW-rs.length+i,x,y,true)}));
  for(const x of ids){const y=T(x).riv;if(y==null||y<=x||!T(y)||T(y).riv!==x||met.has(key(x,y)))continue;const ok=w=>!busy[w].has(x)&&!busy[w].has(y),w=ok(NW-1)?NW-1:wks.find(ok);if(w!=null)add(w,x,y,false)}
  for(const w of [...shuf(wks),...wks,...wks]){const free=ids.filter(id=>need[id]>0&&!busy[w].has(id));if(free.length>1)for(const [x,y] of matchUp(free,met,key))add(w,x,y,false)}
  return W;
}
function newSeason(){
  for(const p of S.ros){for(const k in p.s)p.c[k]=(p.c[k]||0)+p.s[k];p.s={};p.c.gp=(p.c.gp||0)+(p.gp||0);p.gp=0}
  S.sch=genSched();S.ccg=[];S.fr=[];S.po=[[],[],[]];S.bowl=null;S.bowls=[];S.seed=null;S.ph='reg';S.wk=0;S.hrs=hrsWk();S.live=null;S.off=null;S.rk={};S.ck={};S.cfp=null;S.pcf=null;S.idn=null;S.mod={off:0,def:0};
  genPool();rankAll();S.prk={...S.rk};S.pck={...S.ck};
  newEvent();emit('newSeason');
  news(`${S.yr} season kicks off. ${tn(S.u)} open the year ranked ${S.rk[S.u]<=25?'#'+S.rk[S.u]:'outside the top 25'}.`);
}
function news(s){S.news.unshift(s);S.news=S.news.slice(0,30)}
function allGames(){return [...S.sch.flat(),...S.ccg,...(S.fr||[]),...S.po.flat(),...(S.bowl?[S.bowl]:[]),...(S.bowls||[])]}
function recs(){const m={};for(const t of S.T)m[t.id]={w:0,l:0,cw:0,cl:0,pf:0,pa:0,op:[]};for(const g of allGames()){if(g.hs==null)continue;const h=m[g.h],a=m[g.a],hw=g.hs>g.as;h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;h.op.push(g.a);a.op.push(g.h);if(hw){h.w++;a.l++;if(g.c){h.cw++;a.cl++}}else{a.w++;h.l++;if(g.c){a.cw++;h.cl++}}}return m}
function standings(c){const rc=recs();return cfIds(c).sort((a,b)=>rc[b].cw-rc[a].cw||rc[a].cl-rc[b].cl||rc[b].w-rc[a].w||S.rk[a]-S.rk[b])}
const recStr=(id,rc)=>{rc=rc||recs();return rc[id].w+'-'+rc[id].l};
const rkTag=id=>S.rk[id]<=25?'#'+S.rk[id]+' ':'';
const winner=g=>g.hs>g.as?g.h:g.a, loser=g=>g.hs>g.as?g.a:g.h;
/* Phases: reg, ccg, po0 (12-team first round + bowls), po1 (quarterfinals), po2 (semifinals), po3 (title game), off.
   Seasons that began under the old 8-team format have no S.fr games and play their bowl during po1. */
function roundGames(){switch(S.ph){case'reg':return S.sch[S.wk]||[];case'ccg':return S.ccg;case'po0':return [...(S.fr||[]),...(S.bowl?[S.bowl]:[]),...(S.bowls||[])];case'po1':return S.po[0].concat(S.bowl&&!(S.fr||[]).length?[S.bowl]:[]);case'po2':return S.po[1];case'po3':return S.po[2]}return[]}
/* Bowls, title games and the later playoff rounds are at neutral sites. */
const neutral=g=>!!(g.n||g.bn||g.cf!=null||S.po[2].includes(g));
const hasU=g=>g.h===S.u||g.a===S.u;
function uGame(){return roundGames().find(g=>hasU(g)&&g.hs==null)}
const PO_N=['Playoff first round','Playoff quarterfinal','Playoff semifinal','National championship'];
function gLabel(g){if(S.ph==='reg')return `Week ${S.wk+1} · ${g.rv?'Rivalry game for the '+T(g.h).tr:g.c?'Conference game':'Non-conference'}`;if(S.ph==='ccg')return cfN(g.cf)+' championship';if(g.n)return g.n;return PO_N[+S.ph[2]]+(g.bn?' · '+g.bn:'')}
const roundName=()=>S.ph==='reg'?'Week '+(S.wk+1):S.ph==='ccg'?'Conference championships':['Playoff first round','Playoff quarterfinals','Playoff semifinals','National championship'][+S.ph[2]];
