/* ---------- roster, practice & development (Workstream D) ----------
   Player fields (filled by ensureP through onUpgrade and the season hooks; never assume them elsewhere):
     dt   development trait 0 Normal, 1 Impact, 2 Star, 3 Elite (v1 dv 0 Bust/1 Solid/2 Gem is kept readable)
     wr   wear 0-100; wf season floor wear cannot recover below; inj weeks out; ijn injury name; injk round it happened
     hc   form this week (-1 cold, 0, 1 hot); xp in-season XP bank; sxp season XP; sg OVR grown in season; ga round of last gain
     gp   games actually played this season (mergeStats); gs games started
     pp   practice override ('full'|'lim'|'none'|'off'); rsx protect redshirt; rsd redshirt used; rsy year redshirted
     db   dealbreaker grade key (12-grades.js); nil NIL deal year; promN promised starter for that season; brk broken promise
     hist [{yr,y,o,a,gp,gs,ln}] season history; pmv year of last position change
   Program state: S.prac {g:{group:plan},done:round key,rep:last practice report}, S.dc {pos:[ids]} manual depth,
   S.sub 0 Keep fresh / 1 Normal / 2 Grind it out.
   Public API: effOvr(p), depth(pos), starters(pos) (10-teams), posVal(pos), playedIds(g), riskOf(p), prepWeek(),
   planOf(p), TRAITS, PLAN, SUBS, PGRP. Events used: userGameDone, roundDone, newSeason, preEndSeason, endSeason. */
const TRAITS=['Normal','Impact','Star','Elite'];
const PGRP={QB:['QB'],RB:['RB'],REC:['WR','TE'],OL:['OL'],DL:['DL'],LB:['LB'],DB:['CB','S'],SP:['K','P']};
const PGN={QB:'Quarterbacks',RB:'Running backs',REC:'Receivers',OL:'Offensive line',DL:'Defensive line',LB:'Linebackers',DB:'Secondary',SP:'Specialists'};
const grpOf=p=>{for(const g in PGRP)if(PGRP[g].includes(p))return g;return 'SP'};
const PLAN={full:{n:'Full',sn:'Full',rec:.45,xp:2.2,inj:.004,hot:.25,cold:.03},lim:{n:'Limited',sn:'Ltd',rec:.6,xp:1.2,inj:.0015,hot:.1,cold:.06},none:{n:'No practice',sn:'Rest',rec:.75,xp:.3,inj:0,hot:0,cold:.22},off:{n:'Week off',sn:'Off',rec:.95,xp:0,inj:0,hot:0,cold:0}};
const PLANK=['full','lim','none','off'];
const SUBS=[{n:'Keep fresh',h:'Backups rotate in early. Less wear and fewer injuries, a little less on the field.',sw:.8,ij:.85,out:40,bk:.12,rot:1},
  {n:'Normal',h:'Starters play most snaps. Badly worn starters sit.',sw:1,ij:1,out:60,bk:.05,rot:0},
  {n:'Grind it out',h:'Starters play every snap. Best lineup today, more wear and injuries.',sw:1.2,ij:1.25,out:101,bk:0,rot:-1}];
const WG={QB:13,RB:24,WR:16,TE:16,OL:14,DL:18,LB:17,CB:16,S:14,K:3,P:3};
const ROT={QB:0,RB:1,WR:2,TE:1,OL:1,DL:2,LB:1,CB:1,S:1,K:0,P:0};
const INJN=['Ankle sprain','Hamstring','Knee sprain','Shoulder','Concussion','Broken hand','Groin','Foot','High ankle sprain','Ribs'];
const DBK=['pt','win','pro','brand','fac','atm','cpres','stab','trad','aca'];
const TRM=[1,1.2,1.4,1.65],OFFM=[.75,1,1.25,1.55];
const hsh=n=>{n=(n*2654435761)>>>0;n=(n^(n>>>15))>>>0;return (n%10000)/10000};
const subS=()=>SUBS[S&&S.sub!=null?S.sub:1]||SUBS[1];
function dvToDt(p){const d=p.dv??1,h=hsh(p.i||1);if(d===0)return 0;if(d===2)return (p.pt||0)>=92||h<.25?3:2;return h<((p.pt||70)>=86?.55:.32)?1:0}
function ensureP(p){p.dt??=dvToDt(p);p.dv??=p.dt>=2?2:1;p.wr??=0;p.wf??=0;p.inj??=0;p.hc??=0;p.xp??=0;p.sxp??=0;p.sg??=0;p.gs??=0;p.rsd??=0;p.hist??=[];p.db??=DBK[Math.floor(hsh((p.i||1)*7+3)*DBK.length)];return p}
function ensureAll(){if(!S)return;S.prac??={g:{},done:-1,rep:null};S.prac.g??={};S.dc??={};S.sub??=1;for(const p of S.ros||[])ensureP(p)}
onUpgrade(ensureAll);
function growthMult(){let m=1;if(typeof coachBonus==='function'){try{const b=+coachBonus('growth')||0;m*=1+(b>1?b/100:b)}catch(e){}}return m*slMul('grow')}

/* ----- effective rating & depth ----- */
const planOf=p=>p.inj>0||(p.sus!=null&&p.sus===S.wkey&&S.ph!=='off')?'off':(p.pp&&PLAN[p.pp]?p.pp:(S.prac&&S.prac.g&&S.prac.g[grpOf(p.p)])||'lim');
const wearPen=p=>Math.max(0,((p.wr||0)-25)*.11);
function effOvr(p){return Math.round(cl(p.o+(p.hc||0)*3-wearPen(p),30,99))}
const rsProt=p=>p.rsx&&!p.rsd&&(p.gp||0)<4;
// 0 ready, 1 worn (auto-sub style), 2 protected redshirt, 3 week off (last resort), 9 injured
function dTier(p,sb){if(p.inj>0)return 9;if(planOf(p)==='off')return 3;if(rsProt(p))return 2;return (p.wr||0)>=sb.out?1:0}
function depth(pos,withOut){const sb=subS(),man=(S.dc||{})[pos]||[],rk=new Map();man.forEach((id,i)=>rk.set(id,i));
  const L=S.ros.filter(x=>x.p===pos).map(x=>({x,t:dTier(x,sb),k:rk.has(x.i)?-1000+rk.get(x.i):-effOvr(x)}));
  L.sort((a,b)=>a.t-b.t||a.k-b.k||b.x.o-a.x.o);return L.filter(e=>withOut||e.t<9).map(e=>e.x)}
const avgE=a=>a.length?a.reduce((s,x)=>s+effOvr(x),0)/a.length:40;
function posVal(pos){const d=depth(pos),n=START[pos],a=avgE(d.slice(0,n)),bk=d.slice(n,n+(ROT[pos]||0)),w=subS().bk;return bk.length&&w?a*(1-w)+avgE(bk)*w:a}
function rotN(pos){return ROT[pos]?Math.max(0,ROT[pos]+subS().rot):0}
// everyone who saw the field: anyone with a stat, the starters, and the rotation backups
function playedIds(g){const s=new Set();for(const id in (g&&g.ps)||{})s.add(+id);for(const p of POS){const d=depth(p);for(const x of d.slice(0,START[p]+rotN(p)))if(!x.inj)s.add(x.i)}return s}

/* ----- weekly practice, wear, injuries, growth ----- */
function pxp(p,x,rep){p.xp=(p.xp||0)+x;p.sxp=(p.sxp||0)+x;const need=18+Math.max(0,p.o-60)*.6;if(p.xp>=need){p.xp-=need;if(p.o<p.pt){p.o++;p.sg=(p.sg||0)+1;p.ga=S.wkey;if(rep)rep.up.push(p.i)}}}
function injure(p,src,rep){if(p.inj>0||p.p==='K'||p.p==='P')return;const wasSt=starters(p.p).includes(p),x=R(),w=x<.5?1:x<.8?ri(2,3):x<.95?ri(4,6):ri(7,10);p.inj=w;p.ijn=pick(INJN);p.injk=src==='game'?S.wkey:-1;p.hc=0;
  if(rep)rep.inj.push(p.i);if(wasSt||p.o>=72)news(`${p.p} ${esc(p.f+' '+p.l)} is out ${w} week${w>1?'s':''} (${p.ijn.toLowerCase()}) after ${src==='game'?'the game':'practice'}.`)}
function newRep(){return {wk:S.wkey,lab:typeof roundName==='function'?roundName():'',hot:[],cold:[],inj:[],up:[]}}
// Resolves this round's practice once (at kickoff, or at round end on a bye): recovery, form, XP, practice injuries.
function prepWeek(){ensureAll();if(S.prac.done===S.wkey||S.ph==='off')return false;S.prac.done=S.wkey;const rep=S.prac.rep=newRep(),gm=growthMult();
  for(const p of S.ros){ensureP(p);const P=PLAN[planOf(p)];p.wr=Math.round(p.wf+Math.max(0,p.wr-p.wf)*(1-Math.min(.97,P.rec+facRec())));p.hc=0;if(p.inj>0)continue;
    if(P.inj&&R()<P.inj*(1+p.wr/60)*slMul('inj')*facInj()){injure(p,'prac',rep);continue}
    const x=R();if(x<P.hot){p.hc=1;rep.hot.push(p.i)}else if(x>1-P.cold){p.hc=-1;rep.cold.push(p.i)}
    if(P.xp)pxp(p,P.xp*gm*TRM[p.dt]*facPx()*dvM(p,'pr'),rep)}
  calcUR();return true}
function gameWear(g){const pl=playedIds(g),sb=subS(),st=new Set(POS.flatMap(p=>starters(p).map(x=>x.i))),rep=S.prac.rep||(S.prac.rep=newRep()),gm=growthMult();
  for(const p of S.ros){ensureP(p);if(!pl.has(p.i))continue;const s=st.has(p.i),ps=(g&&g.ps&&g.ps[p.i])||{},w0=p.wr;if(s)p.gs++;
    const add=(WG[p.p]||12)*(s?sb.sw:.45)+(ps.ra||0)*.3+(ps.rc||0)*.25;p.wr=Math.round(cl(p.wr+add,0,100));p.wf=Math.min(30,p.wf+add*.1);
    const big=(ps.py||0)>=250||(ps.ry||0)>=100||(ps.cy||0)>=90||(ps.sk||0)>=1||(ps.di||0)>=1||(ps.pt||0)+(ps.rt||0)+(ps.ct||0)>=2;
    pxp(p,(1+(s?.5:0)+(big?1:0))*gm*TRM[p.dt]*dvM(p,s?'gm':'gb'),rep);
    const base=p.p==='RB'?.02:p.p==='QB'?.009:.012;if(R()<base*(1+w0/45)*sb.ij*(s?1:.4)*slMul('inj')*facInj())injure(p,'game',rep)}}
on('userGameDone',(gm,g)=>{prepWeek();gameWear(g);calcUR()});
on('roundDone',()=>{prepWeek();for(const p of S.ros){if(p.inj>0&&p.injk!==S.wkey){p.inj--;if(!p.inj)p.ijn=null}}calcUR()});
on('newSeason',()=>{ensureAll();for(const p of S.ros){p.wr=0;p.wf=0;p.inj=0;p.ijn=null;p.hc=0;p.xp=0;p.sxp=0;p.sg=0;p.gs=0;p.ga=null;p.rsx=0}S.prac.done=-1;S.prac.rep=null;calcUR()});

/* ----- happiness & transfer risk ----- */
function teamGP(){const r=recs()[S.u];return r?r.w+r.l:0}
function expRole(p){const L=S.ros.filter(x=>x.p===p.p).sort((a,b)=>b.o-a.o),r=L.indexOf(p),n=START[p.p]||1;let e=r<n?2:r<n+Math.max(1,ROT[p.p]||0)?1:0;
  if((p.st||1)>=4)e=Math.max(e,1);if(p.y===1&&(p.st||1)<4)e=Math.max(0,e-1);return e}
function actRole(p,tg){if(tg<2){const d=depth(p.p);const i=d.indexOf(p);return i<0?0:i<START[p.p]?2:i<START[p.p]+rotN(p.p)?1:0}const s=(p.gs||0)/tg,g=(p.gp||0)/tg;return s>=.5?2:g>=.5||s>=.25?1:0}
const dbNeed=p=>Math.round(cl(48+(p.o-60)*.9+((p.st||2)-3)*4,40,92));
// risk of leaving, 0-80 (percent-ish) with plain-language reasons
function riskOf(p,tg){if(p.y>=4)return {v:0,why:['Senior. Playing out his final year.']};tg??=teamGP();const e=expRole(p),a=actRole(p,tg),why=[];let v=3;
  if(e>a){v+=(e-a)*16;why.push(`Expects ${['a depth role','rotation snaps','to start'][e]}, ${['barely playing','in the rotation','starting'][a]}`)}else why.push(a===2?'Happy with his playing time':'Fine with his role');
  if(a===0&&p.y>=2&&tg>=2){v+=6;why.push('An upperclassman who wants snaps before his time runs out')}
  if(p.db){const g=GRADES.find(x=>x.k===p.db),have=gradeNum(S.u,p.db,p),need=dbNeed(p);if(have<need){v+=Math.min(16,5+(need-have)*.35);why.push(`Dealbreaker: ${g?g.n:p.db} is ${gradeLetter(have)}, he wants ${gradeLetter(need)}`)}else why.push(`${g?g.n:p.db} (${gradeLetter(have)}) meets his bar`)}
  if(p.cb===S.yr&&S.ph!=='off'){v+=10;why.push('Lost the fall camp battle at '+p.p)}
  if(p.brk){v+=25;why.push('You broke a promise to him')}
  if(p.nil===S.yr){v-=18;why.push('Signed an NIL deal')}
  if(p.promN===S.yr+1){v-=14;why.push('Promised a starting job next year')}
  if(p.y===1)v*=.6;if(a===2)v*=.7;return {v:Math.round(cl(v,1,80)),why}}
const riskLab=v=>v>=25?['High','L']:v>=12?['Med','Gd']:['Low','W'];
const retainOpen=()=>S.ph!=='off'&&(S.ph!=='reg'||S.wk>=((S.sch||[]).length||12)-3);
const nilCost=p=>cl(Math.round((p.o-50)/6),1,8);
const promLeft=()=>3-S.ros.filter(p=>p.promN===S.yr+1).length;

/* ----- season end: redshirts, outgoing portal, progression ----- */
on('preEndSeason',()=>{ensureAll();const tg=teamGP();S._rs=0;S._tro=[];
  for(const p of S.ros){if(p.promN===S.yr&&(p.gs||0)<tg*.5)p.brk=1}
  for(const p of S.ros){if(p.y>=4||p.y<1)continue;const rk=riskOf(p,tg);if(R()*100<rk.v*.7){p.tro=1;p.trv=rk.v;p.trw=rk.why.find(w=>/^(Expects|An upper|Dealbreaker|You broke|Lost the)/.test(w))||'Wants a fresh start';S._tro.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:'Entered the transfer portal'})}}
  S._trp=S.ros.filter(p=>p.tro);S.ros=S.ros.filter(p=>!p.tro);
  for(const p of S.ros){if(!p.rsd&&(p.gp||0)<=4){p.rsd=1;p.rsy=S.yr;p.y--;S._rs++}}
  if(S._tro.length)news(`${S._tro.length} ${tn(S.u)} player${S._tro.length>1?'s':''} entered the transfer portal.`)});
function progressRoster(){const prog=[],tr={ups:[],gains:[],rs:S._rs||0},gm=growthMult()*(typeof coachBonus==='function'?1:1+.1*((S.up||{}).str||0));// coachBonus('growth') already counts strength staff/equipment

  for(const p of S.ros){ensureP(p);const b=p.o,d0=p.dt,s0=b-(p.sg||0);const gain=Math.round((Math.max(0,p.pt-p.o)*.27*rf(.4,1.3)+rf(-1,2.5))*OFFM[p.dt]*gm*(p.y<=2&&typeof coachBonus==='function'?1+(+coachBonus('growthYoung')||0):1)*dvM(p,'off'));p.o=cl(p.o+gain,38,p.pt);
    const strong=((p.gs||0)>=6&&((p.sxp||0)>=40||(p.sg||0)>=2))||(p.sg||0)>=3;
    if(p.dt<3&&strong&&R()<[.3,.2,.12][p.dt]*dvM(p,'tr')){p.dt++;if(p.dt>=2)p.dv=2;else if(p.dv===0)p.dv=1}
    p.hist.push({yr:S.yr,y:Math.max(1,p.y),o:s0,a:p.o,gp:p.gp||0,gs:p.gs||0,ln:typeof sline==='function'?sline(p):''});if(p.hist.length>6)p.hist.shift();
    p.y++;const n=p.f+' '+p.l;if(p.o-b>0)prog.push({n,p:p.p,b,a:p.o});
    if(p.o>s0||p.dt>d0)tr.gains.push({i:p.i,n,p:p.p,b:s0,a:p.o,sg:p.sg||0,og:p.o-b,dt:p.dt,up:p.dt>d0?1:0});if(p.dt>d0)tr.ups.push({n,p:p.p,f:d0,t:p.dt,o:p.o})}
  tr.avg=S.ros.length?+(S.ros.reduce((s,p)=>s+(p.hist.length&&p.hist[p.hist.length-1].yr===S.yr?p.o-p.hist[p.hist.length-1].o:0),0)/S.ros.length).toFixed(1):0;
  tr.gains.sort((a,b)=>b.up-a.up||(b.a-b.b)-(a.a-a.b));tr.gains=tr.gains.slice(0,30);S._tr=tr;return prog}
on('endSeason',o=>{ensureAll();if(S._tro){o.deps.push(...S._tro);o.tro=S._tro.length}if(S._tr)o.tr={...S._tr,ovrB:o.ovrB};delete S._tro;delete S._tr;delete S._rs;
  for(const p of S.ros){p.tro=0;p.brk=0;p.nil=null;p.wr=0;p.wf=0;p.inj=0;p.ijn=null;p.hc=0;p.pp=null;p.rsx=0}S.dc={};calcUR();o.ovrA=ovr(S.u);if(o.tr)o.tr.ovrA=o.ovrA});

/* ----- position changes (offseason, after signing day) ----- */
const PMV={QB:['WR','RB'],RB:['WR','LB'],WR:['CB','RB','TE'],TE:['OL','WR','DL'],OL:['DL','TE'],DL:['OL','LB'],LB:['DL','S','TE'],CB:['WR','S'],S:['CB','LB'],K:['P'],P:['K']};
function posMoves(){const out=[];for(const p of S.ros){if(p.pmv===S.yr)continue;const mine=S.ros.filter(x=>x.p===p.p);if(mine.length<=NEED[p.p]&&S.ros.length>=64)continue;if(mine.filter(x=>x.o>p.o).length<START[p.p])continue;
    let best=null;for(const to of PMV[p.p]||[]){const no=Math.max(38,p.o-3),rk=S.ros.filter(x=>x.p===to&&x.o>no).length;if(rk<START[to]&&(!best||rk<best.rk))best={i:p.i,to,no,rk}}if(best)out.push(best)}
  return out.sort((a,b)=>a.rk-b.rk||b.no-a.no).slice(0,8)}
function movePos(id,to){const p=S.ros.find(x=>x.i===id);if(!p||!PMV[p.p]||!PMV[p.p].includes(to)||p.pmv===S.yr)return false;const short=S.ros.filter(x=>x.p===p.p).length<=NEED[p.p];if(short&&S.ros.length>=64)return false;
  const fr=p.p;p.p=to;p.o=Math.max(38,p.o-3);p.pt=Math.max(p.o,p.pt-2);p.pmv=S.yr;p.pfr=fr;p.pp=null;for(const k in S.dc)S.dc[k]=S.dc[k].filter(i=>i!==id);if(short){const w=ensureP(newPlayer(fr,ri(44,50)+T(S.u).pr*.12,1));w.st=1;S.ros.push(w);news(`A walk-on ${fr} joins ${tn(S.u)} after ${esc(p.f+" "+p.l)} moves to ${to}.`)}calcUR();return true}

/* ----- actions (called first from act()) ----- */
function rosterAct(a,v){ensureAll();const P=()=>S.ros.find(x=>x.i===+v);const done=m=>{calcUR();save();render();if(m)toast(m);return true};
  if((a==='play'||a==='sim')&&!S.live&&uGame()){prepWeek();return false}
  if(a==='trall'){UI.trAll=1;render();return true}
  if(a==='rseg'){UI.rseg=v;UI.open=null;UI.anim=1;render();return true}
  if(a==='rgrp'){UI.rgrp=v;UI.rseg='ros';render();return true}
  if(a==='dpos'){UI.dpos=v;render();return true}
  if(a==='dup'){const p=P();if(!p)return true;const L=depth(p.p).map(x=>x.i),i=L.indexOf(p.i);if(i>0){[L[i-1],L[i]]=[L[i],L[i-1]]}S.dc[p.p]=L;return done()}
  if(a==='dauto'){delete S.dc[v];return done('Depth chart set to auto')}
  if(a==='pgp'){const [g,k]=v.split(':');if(PGRP[g]&&PLAN[k]){S.prac.g[g]=k;for(const p of S.ros)if(grpOf(p.p)===g&&p.pp===k)p.pp=null}return done()}
  if(a==='ppl'){const [id,k]=v.split(':'),p=S.ros.find(x=>x.i===+id);if(p&&PLAN[k]){p.pp=(S.prac.g[grpOf(p.p)]||'lim')===k?null:k}return done()}
  if(a==='sub'){S.sub=cl(+v,0,2);return done(SUBS[S.sub].n)}
  if(a==='rsx'){const p=P();if(p&&!p.rsd){p.rsx=p.rsx?0:1;return done(p.rsx?'He will only play if you run out of bodies':'Redshirt protection off')}return true}
  if(a==='nil'){const p=P();if(!p||!retainOpen()||p.nil===S.yr)return true;if(typeof spendBudget!=='function'){toast('No NIL budget available');return true}
    let ok=false;try{ok=spendBudget('nil',nilCost(p))}catch(e){}if(!ok){toast('Not enough budget for that deal');return true}p.nil=S.yr;return done(`${p.f} ${p.l} signs an NIL deal`)}
  if(a==='prom'){const p=P();if(!p||!retainOpen()||p.promN===S.yr+1)return true;if(promLeft()<=0){toast('You can only make three promises a year');return true}p.promN=S.yr+1;return done(`You promised ${p.f} ${p.l} a starting job`)}
  if(a==='pmv'){const [id,to]=v.split(':');return movePos(+id,to)?done('Position changed'):true}
  return false}
