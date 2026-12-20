/* ---------- dynasty setup & schedule ---------- */
function newDynasty(coach,uid,cust){
  S={v:1,at:0,yr:2027,pid:0,u:uid,lgv:2,T:newLeagueRows().map((sk,i)=>schoolTeam(sk,i)),
    coach:{n:coach||'Coach',rep:35,w:0,l:0,nt:0,cc:0,bw:0,po:0,yrs:0,sec:60,ten:0,rw:0,rl:0,jobs:[uid]},pts:20,up:{str:0,rec:0},idn:null,ev:null,mod:{off:0,def:0},wkey:0,hist:[],champs:[],rec:{},news:[],ph:'reg',wk:0,hrs:50,pool:[],ros:[],sch:[],ccg:[],po:[[],[],[],[]],bowls:[],bowl:null,live:null,rk:{},prk:{}};
  setRivals();
  if(cust){const t=T(uid);if(cust.n)t.n=cust.n;if(cust.ab)t.ab=cust.ab.toUpperCase().slice(0,4);if(cust.c1)t.c1=cust.c1;if(cust.c2)t.c2=cust.c2}
  S.ros=genRoster(T(uid));calcUR();upgradeSave(S);newSeason();
}
function rr(ids){const n=ids.length,a=ids.slice(),out=[];for(let r=0;r<n-1;r++){const rd=[];for(let i=0;i<n/2;i++)rd.push([a[i],a[n-1-i]]);out.push(rd);a.splice(1,0,a.pop())}return out}
const mk=(x,y,c)=>R()<.5?{h:x,a:y,hs:null,as:null,c}:{h:y,a:x,hs:null,as:null,c};
/* Calendar: S.sch[0..13] = Week 0 .. Week 13, 12 games per school.
   Conference games: each conference plays CFG[c] games a school (capped at size-1), no divisions; the schedule inside a
   conference is a circulant graph on a shuffled ring (rival pairs sit side by side, so they always meet).
   Rivalry week (13): every rival pair meets, in or out of conference. Non-conference games fill each school up to 12
   (independents play all 12 that way). Games are then placed into weeks: conference games prefer weeks 5-12, the
   others weeks 1-4; any clash is repaired by swapping an alternating chain of two weeks (Kempe chain). 12 games in
   weeks 1-13 fits about three times in four; a miss is simply drawn again. Week 0 borrows a few week-1 showcase games. */
const cfGames=(c,n)=>{let k=Math.min(CFG[c]??8,n-1);if(k<0)k=0;if((n*k)%2)k--;return k};
let GS_TRIES=0;
function genSched(){for(let i=0;i<200;i++){GS_TRIES++;const W=genSchedTry();if(W)return W}
  throw new Error('schedule generation failed')}
function genSchedTry(){
  const N=S.T.length,E=[],met=new Set(),deg=new Array(N).fill(0),key=(a,b)=>a<b?a+'_'+b:b+'_'+a;
  const add=(a,b,c,rv)=>{const k=key(a,b);if(met.has(k)){if(rv){const e=E.find(e=>key(e.a,e.b)===k);if(e)e.rv=1}return}met.add(k);E.push({a,b,c,rv:rv?1:0,w:-1});deg[a]++;deg[b]++};
  const rivOk=t=>t.riv!=null&&S.T[t.riv]&&T(t.riv).riv===t.id;
  for(const c of confs()){const L=S.T.filter(t=>t.cf===c),n=L.length,k=cfGames(c,n);if(k<1)continue;
    const units=[],done=new Set();for(const t of shuf(L)){if(done.has(t.id))continue;done.add(t.id);
      if(rivOk(t)&&T(t.riv).cf===c&&!done.has(t.riv)){done.add(t.riv);units.push([t.id,t.riv])}else units.push([t.id])}
    const ring=shuf(units).flat(),ds=[];for(let d=1;d<=Math.floor(k/2);d++)ds.push(d);if(k%2)ds.push(n/2);
    for(const d of ds)for(let i=0;i<n;i++){const j=(i+d)%n;if(d===n/2&&i>=n/2)continue;add(ring[i],ring[j],true,0)}}
  for(const t of S.T)if(rivOk(t)&&t.id<t.riv)add(t.id,t.riv,sameCf(t.id,t.riv),1);
  if(typeof rxProtect==='function')rxProtect(E,met,key,deg,add); // annual rivals beyond the primary (63-rivals.js)
  // non-conference fill: most games still needed first, partner from another conference, never a repeat
  const need=deg.map(d=>12-d);if(need.some(x=>x<0))return null;
  for(;;){let a=-1;for(let i=0;i<N;i++)if(need[i]>0&&(a<0||need[i]>need[a]||(need[i]===need[a]&&R()<.3)))a=i;if(a<0)break;
    const C=[];for(let b=0;b<N;b++)if(b!==a&&need[b]>0&&!sameCf(a,b)&&!met.has(key(a,b)))C.push(b);if(!C.length)return null;
    C.sort((x,y)=>need[y]-need[x]+(R()-.5)*1.5);const b=C[Math.floor(R()*Math.min(C.length,4))];
    add(a,b,false,0);need[a]--;need[b]--}
  // weeks
  const NW=14,at=Array.from({length:N},()=>new Array(NW).fill(null));
  const put=(e,w)=>{e.w=w;at[e.a][w]=e;at[e.b][w]=e},free=(t,w)=>!at[t][w];
  const R13=[13],C5=()=>[...shuf([5,6,7,8,9,10,11,12]),13,...shuf([1,2,3,4])],N1=()=>[...shuf([1,2,3,4]),...shuf([5,6,7,8,9,10,11,12]),13];
  const ind=e=>isInd(e.a)||isInd(e.b);
  const order=[...E.filter(e=>e.rv),...shuf(E.filter(e=>!e.rv&&ind(e))),...shuf(E.filter(e=>!e.rv&&!ind(e)&&e.c)),...shuf(E.filter(e=>!e.rv&&!ind(e)&&!e.c))];
  for(const e of order){const pref=e.rv?R13:e.c?C5():N1();let w=pref.find(w=>free(e.a,w)&&free(e.b,w));
    if(w==null&&!e.rv)w=kempe(e);if(w==null)return null;put(e,w)}
  // swap the two weeks a and b along the chain that starts at school v (a used at v, b free at v); rivalry games stay put
  function kempe(e){const u=e.a,v=e.b,Fu=[],Fv=[];for(let w=1;w<NW;w++){if(free(u,w))Fu.push(w);if(free(v,w))Fv.push(w)}
    for(const [x,y,p,q] of [[u,v,Fu,Fv],[v,u,Fv,Fu]])for(const a of shuf(p))for(const b of shuf(q)){if(free(y,a)||free(x,b))continue;
      const path=[];let s=y,c=a,ok=true;while(at[s][c]){const g=at[s][c];if(g.rv){ok=false;break}path.push(g);s=g.a===s?g.b:g.a;c=c===a?b:a;if(s===x){ok=false;break}}
      if(!ok)continue;for(const g of path){at[g.a][g.w]=null;at[g.b][g.w]=null}for(const g of path)put(g,g.w===a?b:a);
      if(free(x,a)&&free(y,a))return a}
    return null}
  const W=Array.from({length:NW},()=>[]);
  for(const e of E){const g=mk(e.a,e.b,!!e.c);if(e.rv)g.rv=1;W[e.w].push(g)}
  W[13].sort((a,b)=>(b.rv||0)-(a.rv||0));
  // Week 0: a few early kickoffs pulled forward from week 1 (those schools get week 1 off)
  const z=new Set(W[0].flatMap(g=>[g.h,g.a])),w1=W[1].filter(g=>!g.c&&!z.has(g.h)&&!z.has(g.a)).sort((a,b)=>(T(b.h).pr+T(b.a).pr)-(T(a.h).pr+T(a.a).pr)),mv=new Set([w1[0],w1[3],w1[7],w1[12]].filter(Boolean));
  W[0]=W[0].concat([...mv]);W[1]=W[1].filter(g=>!mv.has(g));
  return W;
}
const isPost=()=>!!S&&typeof S.ph==='string'&&S.ph[0]==='p';   // any postseason round (v2 p1-p4, or a v1 save's po1-po3)
const wkNo=i=>S.sch.length>12?i:i+1;                          // v2 calendars start at Week 0; v1 ones at Week 1
const wkLab=i=>'Week '+wkNo(i);
function newSeason(){
  if(!(S.lgv>=2))realignLeague();   // older saves: the real league arrives with the next season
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
