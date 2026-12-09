/* ---------- players in the offseason: redshirts, players leaving, training results, position changes, cuts ----------
   endSeason calls plDepart() then plProgress(). S.off gets: lv [{i,k,r,c,s}] players deciding (k 0 pro / 1 playing time / 2 wants to win,
   r projected round, c persuade chance %, s 0 undecided / 1 staying / 2 gone), pa persuasion attempts left, lvd 1 once they are final,
   tr [[id,before,after,flags]] training results (flag 1 trait upgrade, 2 redshirted), pm position moves made, sq 1 = new step sequence. */
let plTmp=null;
const plRound=o=>o>=91?1:o>=88?2:o>=85?3:o>=82?4:o>=80?5:o>=78?6:o>=76?7:0;
function plDepart(rec){const deps=[],lv=[],rs={},rep=S.coach.rep||0;plTmp={lv,tr:[],rs};
  for(const p of S.ros)if(!p.rd&&(p.gp||0)<=4&&(p.y===1||p.rs)){p.rd=1;rs[p.i]=1}
  S.ros=S.ros.filter(p=>{if(p.y>=4&&!rs[p.i]){const r=plRound(p.o);deps.push({n:plNm(p),p:p.p,o:p.o,why:r?'Graduated · round '+r+' draft grade':'Graduated'});return false}return true});
  const inPortal=p=>(S.pool||[]).some(q=>q.tr&&q.rid===p.i);
  for(const p of S.ros){if(rs[p.i]||inPortal(p)||!(p.y===3||(p.y===2&&p.rd)))continue;const r=plRound(p.o);
    if(r&&R()<[0,.85,.7,.5,.32,.22,.12,.06][r])lv.push({i:p.i,k:0,r,c:Math.round(cl([0,.12,.25,.4,.55,.62,.7,.75][r]+rep/500,.05,.9)*100),s:0})}
  const has=p=>lv.some(e=>e.i===p.i),pc=p=>Math.round(cl(.6-(p.o-65)/80+rep/400,.1,.85)*100),stp=p=>plOrder(p.p).slice(0,START[p.p]).includes(p);
  const bench=S.ros.filter(p=>p.y>=2&&p.y<=3&&!rs[p.i]&&!has(p)&&!inPortal(p)&&p.o>=62&&(p.gp||0)<=5&&!stp(p)&&R()<.14).sort((a,b)=>b.o-a.o).slice(0,3);
  for(const p of bench)lv.push({i:p.i,k:1,r:0,c:pc(p),s:0});
  if(rec&&rec.w<=4)for(const p of S.ros.filter(p=>p.y<=3&&!has(p)&&!inPortal(p)&&p.o>=76&&stp(p)&&R()<.1).slice(0,2))lv.push({i:p.i,k:2,r:0,c:pc(p),s:0});
  return deps}
/* A strong season can raise a development trait. */
function plStrong(p){const gp=p.gp||0,s=p.s||{};if(gp<8)return false;if(['OL','K','P'].includes(p.p))return gp>=10&&p.o>=78&&R()<.25;
  const v=plImp(s)/gp;return v>=(p.p==='QB'?15:OW[p.p]?7:1.6)}
function plProgress(){const prog=[],tm=plTmp||(plTmp={lv:[],tr:[],rs:{}});
  for(const p of S.ros){const b=p.o;let fl=0;if(plDt(p)<3&&plStrong(p)&&R()<.3){p.dt++;p.pt=cl(p.pt+ri(1,3),p.o,99);fl|=1}
    const gain=Math.round((Math.max(0,p.pt-p.o)*.27*rf(.4,1.3)+rf(-1,2.5))*[.7,1,1.35,1.7][p.dt]*(1+.1*S.up.str));
    p.o=cl(p.o+gain,38,p.pt);if(tm.rs[p.i])fl|=2;else p.y++;p.rs=0;p.inj=0;p.wo=0;p.wr=0;
    tm.tr.push([p.i,b,p.o,fl]);if(p.o-b>0)prog.push({n:plNm(p),p:p.p,b,a:p.o})}
  return prog.sort((a,b)=>(b.a-b.b)-(a.a-a.b))}
on('endSeason',off=>{const tm=plTmp||{lv:[],tr:[]};plTmp=null;for(const p of S.ros)plDt(p);off.sq=1;off.lv=tm.lv.filter(e=>S.ros.some(p=>p.i===e.i));off.pa=2+Math.floor((S.coach.rep||0)/34);off.tr=tm.tr;off.pm=0;off.lvd=0});
const plP=i=>S.ros.find(p=>p.i===+i);
function plFill(){let n=0;for(const p of POS){let c=S.ros.filter(x=>x.p===p).length;while(c<NEED[p]){const w=newPlayer(p,ri(44,50)+T(S.u).pr*.12,1);w.st=1;w.dt=0;S.ros.push(w);c++;n++}}return n}
/* One persuasion attempt: he stays or his mind is made up. Returns 1 stayed, 0 failed, -1 not possible. */
function plPersuade(i){const o=S.off,e=o&&!o.lvd&&(o.lv||[]).find(x=>x.i===+i);if(!e||e.s||!(o.pa>0)||!plP(i))return -1;o.pa--;e.s=R()*100<e.c?1:2;return e.s===1?1:0}
/* Everyone who was not talked into staying leaves. Idempotent. */
function plOffLeave(){const o=S.off;if(!o||o.lvd)return;o.lvd=1;let n=0;
  for(const e of o.lv||[]){if(e.s===1)continue;const ix=S.ros.findIndex(p=>p.i===e.i);e.s=2;if(ix<0)continue;const p=S.ros.splice(ix,1)[0];n++;
    (o.deps||(o.deps=[])).push({n:plNm(p),p:p.p,o:p.o,why:e.k?'Transferred':'Turned pro · round '+e.r+' projection'})}
  if(n){o.walk=(o.walk||0)+plFill();calcUR();o.ovrA=ovr(S.u)}}
/* Position changes: backups who could help somewhere thinner. A move costs a few points now and can raise or lower the ceiling. */
const PL_MV={QB:['WR'],RB:['WR','LB'],WR:['CB','TE','RB'],TE:['OL','WR'],OL:['DL','TE'],DL:['OL','LB'],LB:['S','DL'],CB:['S','WR'],S:['CB','LB']};
const plHash=(a,b)=>{let h=(Math.imul(a|0,2654435761)^Math.imul(b|0,40503))>>>0;h^=h>>>13;h=Math.imul(h,1274126177)>>>0;return((h^(h>>>16))>>>0)/4294967296};
function plMoves(){const out=[],cnt={};for(const p of S.ros)cnt[p.p]=(cnt[p.p]||0)+1;
  for(const p of S.ros){if(!PL_MV[p.p]||p.y>3||plOrder(p.p).slice(0,START[p.p]).includes(p))continue;
    const to=PL_MV[p.p].slice().sort((a,b)=>(cnt[a]||0)/NEED[a]-(cnt[b]||0)/NEED[b])[0],o=cl(p.o-1-Math.floor(plHash(p.i,S.yr)*5),38,99),ord=plOrder(to),rk=ord.filter(x=>x.o>o).length+1;
    if(rk>START[to]+PL_BK[to]+1&&(cnt[to]||0)>=NEED[to])continue;if((cnt[p.p]||0)<=NEED[p.p]&&rk>START[to])continue;
    out.push({p,to,o,rk,d:Math.round((plHash(p.i,S.yr+7)-.45)*8)})}
  return out.sort((a,b)=>a.rk-b.rk||b.o-a.o).slice(0,6)}
const PL_MVMAX=3;
function plMove(i){const o=S.off,m=plMoves().find(x=>x.p.i===+i);if(!m||!o||(o.pm|0)>=PL_MVMAX)return null;const p=m.p,fr=p.p,st=plSt();
  if(st.dc[fr])st.dc[fr]=st.dc[fr].filter(x=>x!==p.i);p.p=m.to;p.o=m.o;p.pt=cl(p.pt+m.d,p.o,99);o.pm=(o.pm|0)+1;(o.mv||(o.mv=[])).push([p.i,POS.indexOf(fr),m.d>0?1:m.d<0?2:0]);
  o.walk=(o.walk||0)+plFill();calcUR();o.ovrA=ovr(S.u);return m}
/* Roster limit. A player can be cut when his position keeps enough bodies. */
const plOver=()=>Math.max(0,S.ros.length-PL_MAX);
function plCuttable(){const cnt={};for(const p of S.ros)cnt[p.p]=(cnt[p.p]||0)+1;return S.ros.filter(p=>cnt[p.p]>NEED[p.p]).sort((a,b)=>a.o-b.o||b.y-a.y)}
function plCut(i){const p=plP(i);if(!p||!plCuttable().includes(p))return false;S.ros.splice(S.ros.indexOf(p),1);const o=S.off;if(o)(o.deps||(o.deps=[])).push({n:plNm(p),p:p.p,o:p.o,why:'Cut'});return true}
function plTrim(){let n=0;while(plOver()>0){const c=plCuttable()[0];if(!c||!plCut(c.i))break;n++}if(n){calcUR();if(S.off)S.off.ovrA=ovr(S.u)}return n}
on('beforeNewYear',()=>{plOffLeave();plTrim();plFill();calcUR()});
Object.assign(TEST,{plDepart,plProgress,plPersuade,plOffLeave,plMoves,plMove,plOver,plCuttable,plCut,plTrim,plFill,plRound});
