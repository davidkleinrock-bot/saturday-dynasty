/* ---------- dynasty setup & schedule ---------- */
function newDynasty(coach,uid,cust){
  S={v:SAVE_V,at:0,yr:2027,pid:0,u:uid,T:TD0.map((d,i)=>({id:i,n:d[0],m:d[1],ab:d[2],c1:d[3],c2:d[4],cf:Math.floor(i/10),pr:d[5],fac:cl(Math.round((d[5]-50)/9)+ri(-1,1),1,5),aca:ri(1,5),riv:null,tr:null,off:cl(d[5]+ri(-3,3),50,95),def:cl(d[5]+ri(-3,3),50,95)})),
    coach:{n:coach||'Coach',rep:35,w:0,l:0,nt:0,cc:0,bw:0,po:0,yrs:0,sec:60,ten:0,rw:0,rl:0,jobs:[uid]},pts:20,up:{str:0,rec:0},idn:null,ev:null,mod:{off:0,def:0},wkey:0,hist:[],champs:[],rec:{},news:[],ph:'reg',wk:0,hrs:50,pool:[],ros:[],sch:[],ccg:[],po:[[],[],[]],bowl:null,live:null,rk:{},prk:{}};
  for(let c=0;c<4;c++)RPAIR.forEach(([x,y],k)=>{const A=S.T[c*10+x],B=S.T[c*10+y];A.riv=B.id;B.riv=A.id;A.tr=B.tr=TROPHY[c*5+k]});
  if(cust){const t=T(uid);if(cust.n)t.n=cust.n;if(cust.m)t.m=cust.m;if(cust.ab)t.ab=cust.ab.toUpperCase().slice(0,4);if(cust.c1)t.c1=cust.c1;if(cust.c2)t.c2=cust.c2}
  S.ros=genRoster(T(uid));for(const f of MIG)f(S);calcUR();newSeason();
}
function rr(ids){const n=ids.length,a=ids.slice(),out=[];for(let r=0;r<n-1;r++){const rd=[];for(let i=0;i<n/2;i++)rd.push([a[i],a[n-1-i]]);out.push(rd);a.splice(1,0,a.pop())}return out}
const mk=(x,y,c)=>R()<.5?{h:x,a:y,hs:null,as:null,c}:{h:y,a:x,hs:null,as:null,c};
function genSched(){
  const W=[];const cf=[0,1,2,3].map(c=>shuf(S.T.filter(t=>t.cf===c).map(t=>t.id)));
  for(const pr of [[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]]){const wk=[];for(const [x,y] of pr){const B=shuf(cf[y]);cf[x].forEach((id,i)=>wk.push(mk(id,B[i],false)))}W.push(wk)}
  const rounds=cf.map((ids,c)=>{const rs=shuf(rr(ids));const key=T(S.u).cf===c?S.u:c*10;const ix=rs.findIndex(rd=>rd.some(([x,y])=>(x===key&&y===T(key).riv)||(y===key&&x===T(key).riv)));if(ix>=0)rs.push(rs.splice(ix,1)[0]);return rs});
  for(let r=0;r<9;r++){const wk=[];for(let c=0;c<4;c++)for(const [x,y] of rounds[c][r]){const g=mk(x,y,true);if(T(x).riv===y)g.rv=1;wk.push(g)}W.push(wk)}
  return W;
}
function newSeason(){
  for(const p of S.ros){for(const k in p.s)p.c[k]=(p.c[k]||0)+p.s[k];p.s={};p.c.gp=(p.c.gp||0)+(p.gp||0);p.gp=0}
  S.sch=genSched();S.ccg=[];S.po=[[],[],[]];S.bowl=null;S.ph='reg';S.wk=0;S.hrs=hrsWk();S.live=null;S.off=null;S.rk={};S.idn=null;S.mod={off:0,def:0};
  genPool();rankAll();S.prk={...S.rk};
  newEvent();emit('newSeason');
  news(`${S.yr} season kicks off. ${tm(S.u)} open the year ranked ${S.rk[S.u]<=25?'#'+S.rk[S.u]:'outside the top 25'}.`);
}
function news(s){S.news.unshift(s);S.news=S.news.slice(0,30)}
function allGames(){return [...S.sch.flat(),...S.ccg,...S.po.flat(),...(S.bowl?[S.bowl]:[])]}
function recs(){const m={};for(const t of S.T)m[t.id]={w:0,l:0,cw:0,cl:0,pf:0,pa:0,op:[]};for(const g of allGames()){if(g.hs==null)continue;const h=m[g.h],a=m[g.a],hw=g.hs>g.as;h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;h.op.push(g.a);a.op.push(g.h);if(hw){h.w++;a.l++;if(g.c){h.cw++;a.cl++}}else{a.w++;h.l++;if(g.c){a.cw++;h.cl++}}}return m}
function rankAll(){const rc=recs(),sc={};for(const t of S.T){const r=rc[t.id],gp=r.w+r.l;let sos=.5;if(gp){sos=0;for(const o of r.op){const q=rc[o];sos+=(q.w+q.l)?q.w/(q.w+q.l):.5}sos/=r.op.length}sc[t.id]=gp?r.w*9-r.l*11+(r.pf-r.pa)/gp*.3+(t.off+t.def)/2*.55+sos*14:(t.off+t.def)/2*.6+t.pr*.25}
  S.prk={...S.rk};const ord=S.T.map(t=>t.id).sort((a,b)=>sc[b]-sc[a]);S.rk={};ord.forEach((id,i)=>S.rk[id]=i+1)}
function standings(c){const rc=recs();return S.T.filter(t=>t.cf===c).map(t=>t.id).sort((a,b)=>rc[b].cw-rc[a].cw||rc[a].cl-rc[b].cl||rc[b].w-rc[a].w||S.rk[a]-S.rk[b])}
const recStr=(id,rc)=>{rc=rc||recs();return rc[id].w+'-'+rc[id].l};
const rkTag=id=>S.rk[id]<=25?'#'+S.rk[id]+' ':'';
const winner=g=>g.hs>g.as?g.h:g.a, loser=g=>g.hs>g.as?g.a:g.h;
function roundGames(){switch(S.ph){case'reg':return S.sch[S.wk]||[];case'ccg':return S.ccg;case'po1':return S.po[0].concat(S.bowl?[S.bowl]:[]);case'po2':return S.po[1];case'po3':return S.po[2]}return[]}
const hasU=g=>g.h===S.u||g.a===S.u;
function uGame(){return roundGames().find(g=>hasU(g)&&g.hs==null)}
function gLabel(g){if(S.ph==='reg')return `Week ${S.wk+1} · ${g.rv?'Rivalry game for the '+T(g.h).tr:g.c?'Conference game':'Non-conference'}`;if(S.ph==='ccg')return CONF[g.cf]+' championship';if(g.n)return g.n;return ['Playoff quarterfinal','Playoff semifinal','National championship'][+S.ph[2]-1]}
const roundName=()=>S.ph==='reg'?'Week '+(S.wk+1):S.ph==='ccg'?'Conference championships':['Playoff quarterfinals','Playoff semifinals','National championship'][+S.ph[2]-1];

