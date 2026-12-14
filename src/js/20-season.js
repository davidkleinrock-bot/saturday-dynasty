/* ---------- dynasty setup & schedule ---------- */
function newDynasty(coach,uid,cust){
  S={v:1,at:0,yr:2027,pid:0,u:uid,T:TD0.map((d,i)=>schoolTeam(i,i)),
    coach:{n:coach||'Coach',rep:35,w:0,l:0,nt:0,cc:0,bw:0,po:0,yrs:0,sec:60,ten:0,rw:0,rl:0,jobs:[uid]},pts:20,up:{str:0,rec:0},idn:null,ev:null,mod:{off:0,def:0},wkey:0,hist:[],champs:[],rec:{},news:[],ph:'reg',wk:0,hrs:50,pool:[],ros:[],sch:[],ccg:[],po:[[],[],[],[]],bowls:[],bowl:null,live:null,rk:{},prk:{}};
  setRivals();
  if(cust){const t=T(uid);if(cust.n)t.n=cust.n;if(cust.ab)t.ab=cust.ab.toUpperCase().slice(0,4);if(cust.c1)t.c1=cust.c1;if(cust.c2)t.c2=cust.c2}
  S.ros=genRoster(T(uid));calcUR();upgradeSave(S);newSeason();
}
function rr(ids){const n=ids.length,a=ids.slice(),out=[];for(let r=0;r<n-1;r++){const rd=[];for(let i=0;i<n/2;i++)rd.push([a[i],a[n-1-i]]);out.push(rd);a.splice(1,0,a.pop())}return out}
const mk=(x,y,c)=>R()<.5?{h:x,a:y,hs:null,as:null,c}:{h:y,a:x,hs:null,as:null,c};
/* Calendar (v2): S.sch[0..13] = Week 0 .. Week 13.
   Weeks 1-4 non-conference (each conference meets a different conference each week, so no repeats),
   weeks 5-12 seven conference games plus one bye per conference, week 13 rivalry week (every school plays its rival).
   Week 0 borrows a few week-1 games. 12 games per team: 8 conference (rival included) + 4 non-conference. */
function genSched(){
  const cs=confs(),W=Array.from({length:14},()=>[]),ids=c=>S.T.filter(t=>t.cf===c).map(t=>t.id);
  shuf(rr(shuf(cs))).slice(0,4).forEach((rd,r)=>{for(const [x,y] of rd){const B=shuf(ids(y));shuf(ids(x)).forEach((id,i)=>W[r+1].push(mk(id,B[i],false)))}});
  const byes=shuf([5,6,7,8,9,10,11,12]);
  cs.forEach((c,ci)=>{const L=ids(c),seen=new Set(),a=new Array(L.length);let k=0;
    for(const id of L){if(seen.has(id))continue;const rv=T(id).riv;seen.add(id);const i=k++;a[i]=id;if(rv!=null&&L.includes(rv)&&!seen.has(rv)){seen.add(rv);a[L.length-1-i]=rv}}
    const rest=L.filter(id=>!a.includes(id));for(let i=0;i<a.length;i++)if(a[i]==null)a[i]=rest.shift();   // schools without an in-conference rival
    const rds=rr(a),last=rds[0],mid=shuf(rds.slice(1)).slice(0,7),bw=byes[ci%byes.length];let r=0;
    for(let w=5;w<=12;w++){if(w===bw)continue;const rd=mid[r++];if(rd)for(const [x,y] of rd)W[w].push(mk(x,y,true))}
    for(const [x,y] of last){const g=mk(x,y,true);if(T(x).riv===y)g.rv=1;W[13].push(g)}});
  W[13].sort((a,b)=>(b.rv||0)-(a.rv||0));
  // Week 0: a few early kickoffs pulled forward from week 1 (those schools get week 1 off)
  const w1=shuf(W[1]).sort((a,b)=>(T(b.h).pr+T(b.a).pr)-(T(a.h).pr+T(a.a).pr)),w0=new Set([w1[0],w1[3],w1[7],w1[12]].filter(Boolean));
  W[0]=[...w0];W[1]=W[1].filter(g=>!w0.has(g));
  return W;
}
const isPost=()=>!!S&&typeof S.ph==='string'&&S.ph[0]==='p';   // any postseason round (v2 p1-p4, or a v1 save's po1-po3)
const wkNo=i=>S.sch.length>12?i:i+1;                          // v2 calendars start at Week 0; v1 ones at Week 1
const wkLab=i=>'Week '+wkNo(i);
function newSeason(){
  if(S.T.length<TD0.length)expandLeague();
  for(const p of S.ros){for(const k in p.s)p.c[k]=(p.c[k]||0)+p.s[k];p.s={};p.c.gp=(p.c.gp||0)+(p.gp||0);p.gp=0}
  S.sch=(typeof sbTakeNext==="function"&&sbTakeNext())||genSched();S.ccg=[];S.po=[[],[],[],[]];S.bowls=[];S.bowl=null;S.seed=null;S.cch=[];S.ph='reg';S.wk=0;S.hrs=hrsWk();S.live=null;S.off=null;S.rk={};S.cp={};S.cr={};S.pcr={};S.idn=null;S.mod={off:0,def:0};
  genPool();rankAll();S.prk={...S.rk};S.pcp={...S.cp};
  newEvent();
  emit('newSeason');
  news(`${S.yr} season kicks off. ${tm(S.u)} open the year ranked ${S.rk[S.u]<=25?'#'+S.rk[S.u]:'outside the top 25'}.`);
}
function news(s){S.news.unshift(s);S.news=S.news.slice(0,30)}
function allGames(){return [...S.sch.flat(),...S.ccg,...S.po.flat(),...(S.bowls||[]),...(S.bowl?[S.bowl]:[])]}
function recs(){const m={};for(const t of S.T)m[t.id]={w:0,l:0,cw:0,cl:0,pf:0,pa:0,op:[]};for(const g of allGames()){if(g.hs==null)continue;const h=m[g.h],a=m[g.a],hw=g.hs>g.as;h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;h.op.push(g.a);a.op.push(g.h);if(hw){h.w++;a.l++;if(g.c){h.cw++;a.cl++}}else{a.w++;h.l++;if(g.c){a.cw++;h.cl++}}}return m}
/* Polls: S.rk = Media poll (the ranking the rest of the game uses), S.cp = Coaches poll,
   S.cr = Playoff Committee ranking (published after week 9, frozen once the postseason starts).
   S.prk / S.pcp / S.pcr hold the previous order for movement arrows. */
const pnz=(id,k)=>((id*2654435761+k*40503+S.yr*97)%1000)/1000-.5;
/* Media/Coaches model: rating + a prestige prior that fades over the first eight weeks + a per-game résumé average.
   Each result is worth more against a better opponent (q = rating and record), plus a little for margin.
   The average is regressed toward what the school was expected to do (v0) over three phantom games, so an idle
   team holds its spot, a routine win barely moves you, a big win lifts you and a loss drops you. */
function rankAll(){const rc=recs(),sc={},cs={},cm={},pub=S.ph!=='reg'||wkNo(S.wk)>=9,ch=new Set((S.ccg||[]).filter(g=>g.hs!=null).map(winner)),rt=t=>(t.off+t.def)/2;
  let gx=0;const q={},vs={};for(const t of S.T){gx=Math.max(gx,rc[t.id].w+rc[t.id].l);const r=rc[t.id];q[t.id]=.5*cl((rt(t)-62)/28,0,1)+.5*(r.w+2)/(r.w+r.l+4);vs[t.id]=0}
  for(const g of allGames()){if(g.hs==null)continue;for(const [me,op,f,a] of [[g.h,g.a,g.hs,g.as],[g.a,g.h,g.as,g.hs]]){const qo=q[op]??.4,m=cl(f-a,-21,21)/21*.15;vs[me]+=(f>a?.45+.75*qo:-(1.25-.75*qo))+m}}
  for(const t of S.T){const r=rc[t.id],gp=r.w+r.l,R0=rt(t);let ow=0,og=0;for(const o of r.op){const x=rc[o];ow+=x.w;og+=x.w+x.l}
    const sos=(ow+3)/(og+6),v0=cl((R0-68)/30,-.3,.9),avg=(vs[t.id]+v0*3)/(gp+3);
    const base=R0*(.58-.18*Math.min(1,gx/12))+t.pr*.25*Math.max(0,1-gx/8)+avg*30;   // priors fade with the calendar, the same for every school
    // poll noise is fixed for the season with only a small weekly wobble, so idle teams do not drift
    sc[t.id]=base+pnz(t.id,0)*1.6+pnz(t.id,S.wkey)*.5;cs[t.id]=base+t.pr*.06+pnz(t.id,7)*2.4+pnz(t.id,S.wkey+7)*.6;
    cm[t.id]=gp?r.w*10-r.l*12+(sos-.5)*30+(r.pf-r.pa)/gp*.22+R0*.3+(ch.has(t.id)?5:0):0}
  const ord=m=>{const o={};S.T.map(t=>t.id).sort((a,b)=>m[b]-m[a]).forEach((id,i)=>o[id]=i+1);return o};
  S.prk={...S.rk};S.rk=ord(sc);S.pcp={...(S.cp||{})};S.cp=ord(cs);
  if(pub&&!isPost()){S.pcr={...(S.cr||{})};S.cr=ord(cm)}}
const crPub=()=>!!(S.cr&&Object.keys(S.cr).length);
const selRank=()=>crPub()?S.cr:S.rk;   // the ranking that picks the playoff field and bowls
function standings(c){const rc=recs();return S.T.filter(t=>t.cf===c).map(t=>t.id).sort((a,b)=>rc[b].cw-rc[a].cw||rc[a].cl-rc[b].cl||rc[b].w-rc[a].w||S.rk[a]-S.rk[b])}
const recStr=(id,rc)=>{rc=rc||recs();return rc[id].w+'-'+rc[id].l};
const rkTag=id=>S.rk[id]<=25?'#'+S.rk[id]+' ':'';
const winner=g=>g.hs>g.as?g.h:g.a, loser=g=>g.hs>g.as?g.a:g.h;
const PRN=['Playoff first round','Playoff quarterfinal','Playoff semifinal','National championship'];
function roundGames(){switch(S.ph){case'reg':return S.sch[S.wk]||[];case'ccg':return S.ccg;case'p1':return S.po[0].concat(S.bowls||[]);case'p2':return S.po[1];case'p3':return S.po[2];case'p4':return S.po[3];
  case'po1':return S.po[0].concat(S.bowl?[S.bowl]:[]);case'po2':return S.po[1];case'po3':return S.po[2]}return[]}
const hasU=g=>g.h===S.u||g.a===S.u;
function uGame(){return roundGames().find(g=>hasU(g)&&g.hs==null)}
const uBowl=()=>(S.bowls||[]).find(hasU)||S.bowl||null;   // the user's bowl game this season, if any
function gLabel(g){if(S.ph==='reg')return `${wkLab(S.wk)} · ${g.rv?'Rivalry game for the '+T(g.h).tr:g.c?'Conference game':'Non-conference'}`;if(S.ph==='ccg')return cfn(g.cf)+' championship';if(g.n)return g.n;
  if(S.ph[1]==='o')return ['Playoff quarterfinal','Playoff semifinal','National championship'][+S.ph[2]-1];return PRN[+S.ph[1]-1]||'Postseason'}
const roundName=()=>S.ph==='reg'?wkLab(S.wk):S.ph==='ccg'?'Conference championships':S.ph==='off'?'Offseason':S.ph[1]==='o'?['Playoff quarterfinals','Playoff semifinals','National championship'][+S.ph[2]-1]:['Playoff first round & bowls','Playoff quarterfinals','Playoff semifinals','National championship'][+S.ph[1]-1];
