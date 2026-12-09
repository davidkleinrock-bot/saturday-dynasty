/* ---------- players: development traits, depth chart, wear, injuries, redshirts, composure ----------
   Extra player fields (all optional, numbers only): dt 0-3 development trait (Normal/Impact/Star/Elite), wr wear 0-100,
   inj games he will miss (30 = season), wo 1 = week off, rs 1 = redshirt planned, rd 1 = redshirt year used (RS- class label),
   xp 0-99 progress to the next in-season point, ug points gained in season.
   S.pl: {pr:[plan per practice group: 0 Full, 1 Limited, 2 None], dc:{POS:[player ids in depth order]}}.
   Live game: g.cp {playerId|'D': composure -50..50}, g.av 1 when the CPU opponent is missing a starter. */
const PL_MAX=64;
const PL_DT=['Normal','Impact','Star','Elite'],PL_DTM=[.85,1,1.25,1.5],PL_DTC=['','g','y','el'];
const PL_BK={QB:0,RB:1,WR:1,TE:1,OL:1,DL:2,LB:1,CB:1,S:1,K:0,P:0};
const PL_BASE={QB:4,RB:3,WR:4,TE:5,OL:9,DL:10,LB:9,CB:8,S:8,K:0,P:0};
const PL_GRP=[['QB',['QB']],['RB',['RB']],['WR/TE',['WR','TE']],['OL',['OL']],['DL',['DL']],['LB',['LB']],['DB',['CB','S']]];
const PL_PLAN=['Full','Limited','No practice'],PL_PM=[1.4,1,.8],PL_REC=[0,6,14],PL_PXP=[10,6,0];
const PL_HOT=25;
const plSt=()=>S.pl||(S.pl={pr:[1,1,1,1,1,1,1],dc:{}});
const plGrp=p=>PL_GRP.findIndex(g=>g[1].includes(p));
const plPlan=p=>{const g=plGrp(p);return g<0?1:(plSt().pr[g]??1)};
/* Old saves and generated rosters only have dv (0 Bust, 1 Solid, 2 Gem): map it once. Recruits get dt=dtOf(prospect) when they sign. */
const plDtMap=x=>{const dv=x.dv??1,g=(x.pt||x.o)-x.o;return dv===2?(x.pt>=92||g>=16?3:2):dv===1?(g>=14||x.i%7===0?1:0):0};
const plDt=x=>x.dt??(x.dt=plDtMap(x));
const plYr=x=>(x.rd?'RS-':'')+YR[cl(x.y||1,1,4)];
const plNm=x=>x.f+' '+x.l;
const plWear=x=>cl(x.wr|0,0,100);
const plOut=x=>(x.inj|0)>0||!!x.wo;
const plInjTxt=x=>x.inj>=20?'Season':x.inj+(x.inj>1?' wks':' wk');
/* Depth order at a position: the user's order first, everyone else by overall. */
function plOrder(p){const d=plSt().dc[p],a=S.ros.filter(x=>x.p===p).sort((x,y)=>y.o-x.o||x.i-y.i);if(!d||!d.length)return a;const ix=x=>{const k=d.indexOf(x.i);return k<0?999:k};return a.sort((x,y)=>ix(x)-ix(y))}
/* Who can play this week, in order: injured and week-off players are out, planned redshirts only fill in when needed. */
function plActive(p){const a=plOrder(p).filter(x=>!plOut(x));return a.some(x=>x.rs)?[...a.filter(x=>!x.rs),...a.filter(x=>x.rs)]:a}
const plIsSt=x=>plActive(x.p).slice(0,START[x.p]).includes(x);
/* Chance of an injury in one game. */
const plRisk=(x,plan)=>x.p==='K'||x.p==='P'?0:.008*(1+plWear(x)/50)*PL_PM[plan??plPlan(x.p)];
const plImp=s=>(s.py||0)/22+(s.pt||0)*5-(s.pi||0)*4+(s.ry||0)/9+(s.rt||0)*6+(s.cy||0)/9+(s.ct||0)*6+(s.sk||0)*5+(s.di||0)*7+(s.ff||0)*5;
/* In-season growth: XP fills a 100-point bar, each fill is +1 overall up to the ceiling. */
function plXp(x,v){if(x.o>=x.pt||!(v>0))return;let n=(x.xp|0)+v*PL_DTM[plDt(x)]*cl((x.pt-x.o)/8,.3,1);while(n>=100&&x.o<x.pt){n-=100;x.o++;x.ug=(x.ug|0)+1}x.xp=Math.round(Math.min(n,99))}
const PL_INJ=['ankle sprain','hamstring strain','shoulder sprain','knee sprain','concussion','wrist injury','back spasms','broken hand','high ankle sprain','torn knee ligament'];
function plInjure(x,game){const r=R(),wk=r<.5?ri(1,2):r<.82?ri(3,5):r<.96?ri(6,9):30,ty=wk>=30?9:wk>=6?ri(7,8):ri(0,6),st=plIsSt(x);
  x.inj=wk+(game&&wk<30?1:0);x.wo=0;
  news(`Injury: ${st?'starting ':''}${x.p} ${esc(plNm(x))} (${PL_INJ[ty]}) is out ${wk>=30?'for the season':wk+' week'+(wk>1?'s':'')}.`);return wk}
/* After a user game (played or simmed): games played, wear from snaps and touches, game XP, injuries. Called by mergeStats. */
function plAfterGame(g){const blow=Math.abs(g.s[g.h]-g.s[g.a])>=24,hurt=[];
  for(const pos of POS){const a=plActive(pos),ns=START[pos],nb=PL_BK[pos]+(blow?1:0);
    a.forEach((x,k)=>{const ps=g.ps[x.i];if((k>=ns+nb||(k>=ns&&x.rs))&&!ps)return;const st=k<ns,s=ps||{};
      x.gp=(x.gp||0)+1;
      const use=(s.pa||0)*.15+(s.ra||0)*.6+(s.rc||0)+((s.sk||0)+(s.di||0)+(s.ff||0))*1.5,base=PL_BASE[pos];
      if(base)x.wr=cl(Math.round(plWear(x)+(st?base:base*.45)+use+rf(-1,2)),0,100);
      plXp(x,(st?6:3)+cl(plImp(s)/3,0,8));
      if(R()<plRisk(x)*(st?1:.5))hurt.push(x)})}
  for(const x of hurt)plInjure(x,1)}
/* ---------- composure (user games) ---------- */
function plCp(g){if(g.cp)return g.cp;const c=g.cp={D:0},r=roster(g,S.u);
  for(const x of [r.QB,...r.RB,...r.WR,r.TE]){if(!x.id||c[x.id]!=null)continue;const p=S.ros.find(q=>q.i===x.id),pl=p?plPlan(p.p):1,z=R();c[x.id]=pl===0?(z<.3?32:0):pl===2?(z<.3?-32:0):z<.08?32:z<.16?-32:0}
  return c}
/* Small edge for the offense on this snap: composure of the man with the ball, his wear, and a short-handed CPU opponent. */
function plEdge(g,oc,ro){if(!hasU(g)||!PL[oc])return 0;const c=plCp(g),u=S.u;
  if(g.av==null){g.av=R()<.18?1:0;if(g.av)lg(g,`${T(oth(g,u)).ab} are missing a key starter today.`)}
  if(g.pos!==u)return -(c.D||0)/120-(g.av?.2:0);
  const pass=PL[oc].t==='p',k=pass?ro.QB:ro.RB[0],p=k.id&&S.ros.find(x=>x.i===k.id);let e=(c[k.id]||0)/100*(pass?1:.7)+(g.av?.2:0);
  if(p&&plWear(p)>55)e-=(plWear(p)-55)/150;return e}
function plAfterPlay(g,o,oc,y,tx,ro){if(!hasU(g)||!PL[oc])return;const c=plCp(g),u=S.u,int=/INTERCEPTED|picked off/.test(tx),td=!int&&/TOUCHDOWN/.test(tx),fum=/fumbles/.test(tx),sack=/sacked/.test(tx),inc=/incomplete/.test(tx);
  if(o!==u){c.D=cl((c.D||0)+(int||fum?14:sack?8:td?-12:y>=20?-8:y!=null&&y<=0&&!inc?3:inc?2:y>=10?-3:0),-50,50);return}
  const pass=PL[oc].t==='p',seen={};
  for(const x of [ro.QB,...ro.RB,...ro.WR,ro.TE]){if(!x.id||seen[x.id]||!tx.includes(x.n))continue;seen[x.id]=1;const qb=x===ro.QB&&pass;
    const v=int?(qb?-18:0):fum?-16:sack?(qb?-7:0):td?10:inc?(qb?-3:-1):y==null?0:pass?(y>=20?8:2):(y>=15?8:y>=5?3:y<=0?-3:1);if(!v)continue;
    const p=S.ros.find(q=>q.i===x.id),m=p?[1.5,1.15,.95,.8][cl(p.y||1,1,4)-1]:1;c[x.id]=cl(Math.round((c[x.id]||0)+v*m),-50,50)}}
const plHeat=v=>v>=PL_HOT?1:v<=-PL_HOT?-1:0;
/* ---------- save migration: v1 players {i,f,l,p,y,o,pt,st,dv,s,c,gp} mid-season, mid-game or in the offseason ---------- */
MIG.push(s=>{if(!s||!Array.isArray(s.ros))return;
  if(!s.pl||typeof s.pl!=='object')s.pl={pr:[1,1,1,1,1,1,1],dc:{}};if(!Array.isArray(s.pl.pr)||s.pl.pr.length!==PL_GRP.length)s.pl.pr=PL_GRP.map(()=>1);if(!s.pl.dc||typeof s.pl.dc!=='object')s.pl.dc={};
  for(const p of s.ros){if(p.dt==null||!(p.dt>=0&&p.dt<=3))p.dt=plDtMap(p);if(!p.s)p.s={};if(!p.c)p.c={}}
  /* a save sitting in the old five-step offseason: keep its place in the longer sequence, nothing left to decide */
  if(s.ph==='off'&&s.off&&!s.off.sq){const ix=OFFSEQ.findIndex(x=>x.k===s.off.step);s.off.step=ix<0?OFFSEQ.length-1:ix;s.off.sq=1;if(!s.off.lv)s.off.lv=[];s.off.lvd=1}});
on('newSeason',()=>{const st=plSt();for(const p of S.ros){plDt(p);p.wr=0;p.inj=0;p.wo=0;p.rs=0;p.ug=0}
  for(const k in st.dc){st.dc[k]=(st.dc[k]||[]).filter(i=>S.ros.some(x=>x.i===i&&x.p===k));if(!st.dc[k].length)delete st.dc[k]}calcUR()});
Object.assign(TEST,{PL_MAX,PL_DT,plSt,plDt,plYr,plOrder,plActive,plIsSt,plRisk,plWear,plAfterGame,plInjure,plCp,plXp,plHeat,starters:p=>starters(p)});
