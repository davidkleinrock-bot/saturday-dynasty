/* ---------- recruiting (v2) ----------
   Prospect shape (S.pool[]). v1 fields are kept; everything else is added by the upgrade below.
     i,f,l,p,st      id, names, position, stars
     o,est,pt        true rating (hidden until scouted), public estimate, potential
     gb              -1 bust / 0 / 1 gem: true rating against his stars (shown when fully scouted)
     dt,dv           development trait 0-3 Normal/Impact/Star/Elite (hidden until he signs); dv is the v1 0/1/2 twin
     mo[3],db{k,m}   three motivations (grade keys from 12-grades.js) and a dealbreaker grade he needs
     rg,fit,pc       home region, personal fit with your staff, how fast his recruitment moves
     ui,ci{id:pts}   your interest points and each CPU school still on his list; th(p) points earns a commitment
     sg              stage 0 Open, 1 Top 5, 2 Top 3, 3 Verbal, 4 Hard commit; cm = school he is committed to
     sn,sd,en        hard commit (locked), signed (1 early day, 2 national day), already added to S.ros
     lo              you are locked out (missed a cut)
     b,fav,of,sc     on your board, favourite, offered, scouting level 0-3
     ac,sl,sw        weekly plan that persists: contact tier, sell {t,k}, sway {k}
     hw,vw,v         one-off hours spent this week, visit booked for recruiting week vw, visit used
     tp,y            transfer portal player and his class year
   S.rw holds recruiting state: w (week counter), sum (last week's movement), esd, os (offseason), rv (reveals). */
const RSTG=['Open','Top 5','Top 3','Verbal','Hard commit'],DTN=['Normal','Impact','Star','Elite'];
const RCAP=12,BOARD_MAX=35,OFFWKS=4,VISMAX=4,ROSTER_MAX=64;
const RACT={sm:{n:'Social media',s:'Social',h:1,g:2},dm:{n:'Direct message',s:'DM',h:2,g:3.8},fam:{n:'Contact family',s:'Family',h:4,g:7},house:{n:'Send the house',s:'House',h:8,g:11.5}};
const RSELL={soft:{n:'Soft sell',h:3},hard:{n:'Hard sell',h:6}};
const RCOST={scout:2,offer:1,visit:6,sway:5};
const NILX=[0,2,4,6,10,16];
const portalCap=()=>{const v=typeof setting==='function'?setting('portal'):null;return v==null?99:+v+(v>0&&v<99&&typeof polPortal==='function'?polPortal():0)}; // + portal room won by a request (75-power.js)
const portalIn=()=>S.pool.filter(p=>p.tp&&p.cm===S.u).length;
const PARCH={QB:['Pocket passer','Dual threat','Field general'],RB:['Power back','Speed back','Receiving back'],WR:['Deep threat','Route runner','Possession'],TE:['Blocker','Vertical threat','Possession'],OL:['Pass protector','Road grader','Agile'],DL:['Speed rusher','Power rusher','Run stopper'],LB:['Field general','Coverage','Run stopper'],CB:['Man to man','Zone','Slot'],S:['Center field','Run support','Hybrid'],K:['Power leg','Accurate'],P:['Power leg','Accurate']};
const HTWT={QB:[75,215],RB:[70,205],WR:[73,190],TE:[77,240],OL:[77,300],DL:[76,275],LB:[74,230],CB:[71,185],S:[72,200],K:[71,185],P:[73,195]};
const TOWNS='Cedar Falls,Riverside,Oak Grove,Fairview,Pine Hill,Lakewood,Mill Creek,Spring Valley,Clayton,Brookfield,Ashland,Greenville,Marion,Franklin,Salem,Clinton,Madison,Georgetown,Arlington,Bristol,Dover,Hudson,Kingston,Milton,Newport,Oxford,Auburn,Dayton,Lexington,Milford,Winchester,Burlington,Manchester,Centerville,Jackson,Troy,Florence,Canton,Monroe,Shelby'.split(',');
const VSYN=[['QB','WR'],['QB','OL'],['QB','TE'],['RB','OL'],['WR','TE'],['DL','LB'],['LB','S'],['CB','S']];
const MOTW={hi:{win:5,brand:5,pro:5,trad:3,conf:3,fac:3,atm:2,cpres:2,pt:1,aca:1,stab:1,home:1,camp:1},lo:{aca:5,stab:5,home:5,pt:4,camp:3,atm:2,fac:2,cpres:2,trad:1,conf:1,win:1,brand:1,pro:1}};
const GN={};for(const g of GRADES)GN[g.k]=g.n;
const cbon=k=>typeof coachBonus==='function'?(+coachBonus(k)||0):0;
const treg=t=>t.rg??t.cf;
const th=p=>Math.round((50+p.st*22)*(p.tp?.55:1)*(spec(p)?SPEC_TH:1)); // kickers and punters need less (52-recruit-ease.js)
const isOffRec=()=>S.ph==='off'&&!!(S.rw&&S.rw.os&&!S.rw.os.done);
const recOpen=()=>S.ph!=='off'||isOffRec();
const hrsBase=()=>35+Math.round(T(S.u).pr*.5)+6*((S.up||{}).rec||0)+Math.round(cbon('recruitHours'));
// Hours for the current week: more before the opener and in the offseason, fewer in season.
function hrsWk(off){return Math.round(hrsBase()*((off||S.ph==='off'||(S.ph==='reg'&&S.wk===0))?1.35:1))}
const gN=(id,k,p)=>gradeNum(id,k,p);
const motOK=(k,p)=>gN(S.u,k,p)>=74;
function fitOf(id,p){let a=0;for(const k of p.mo)a+=gN(id,k,p);return a/p.mo.length}
const dbOK=p=>dbGap(p)===0; // dealbreaker met, counting promises, a visit and coach ties (52-recruit-ease.js)
// How hard a school's pitch lands: its grades on the three things he cares about (70 is par).
const fitMul=g=>cl((g-40)/30,.35,2);
// Blue-chips are slow to warm to a program well below their level.
const starGap=p=>cl(1-.35*Math.max(0,p.st-teamPrestige(S.u)-.5),.3,1);
// Difficulty: your pull per hour shrinks and rival schools push harder as the setting rises.
const RDIFF=[{u:1.1,c:.92},{u:1,c:1},{u:.94,c:1.05},{u:.88,c:1.1}];const rdiff=()=>RDIFF[typeof setting==='function'?setting('diff'):1]||RDIFF[1];
function rMult(p){return rdiff().u*(.85+S.coach.rep/200)*p.fit*starGap(p)*fitMul(fitOf(S.u,p))*dbMul(p)*(1+(p.nil||0)*.08)*(1+cbon('recruitPitch'))}
// A recruit sees less playing time when you already hold commits at his position.
(gradeMods.pt||(gradeMods.pt=[])).push((id,c)=>{if(id!==S.u||!c||!c.ci||!S.pool)return 0;let n=0;for(const q of S.pool)if(q.cm===S.u&&!q.en&&q.p===c.p&&q.i!==c.i&&q.o>=c.o-3)n++;return -10*n});
// v1 helpers kept for other files: 1-5 school grade for a topic, and its letter.
function sg(k,p){return cl(Math.round((gN(S.u,k,p)-40)/12),1,5)}
const LG=v=>'FDCBA'[cl(v,1,5)-1];
const knownMo=p=>p.cm===S.u||p.sc>=2?3:p.sc>=1?1:0;
// Topics you can sell him on: what you know he wants, then your strongest grades.
function pitches(p){const out=p.mo.slice(0,knownMo(p));const best=GRADES.map(g=>g.k).sort((a,b)=>gN(S.u,b,p)-gN(S.u,a,p));for(const k of best){if(out.length>=6)break;if(!out.includes(k))out.push(k)}return out}

/* ----- pool ----- */
function pickMo(st){const t=(st-1)/4,w={};for(const k in MOTW.hi)w[k]=MOTW.lo[k]*(1-t)+MOTW.hi[k]*t;const out=[];while(out.length<3){let tot=0;for(const k in w)tot+=w[k];let x=R()*tot;for(const k in w){x-=w[k];if(x<=0){out.push(k);delete w[k];break}}}return out}
function pickDb(p){const k=R()<.6?p.mo[0]:pick(['pt','home','win','aca','pro','brand','stab','fac']);return{k,m:cl(50+p.st*5+ri(-4,4)-(p.p==='K'||p.p==='P'?8:0),45,88)}} // specialists ask less
function pickCands(st,rg,n,skip){const want=30+st*13;return S.T.filter(t=>t.id!==S.u&&!(skip&&skip[t.id]!=null)).map(t=>({id:t.id,w:Math.exp(-Math.abs(t.pr-want)/11)*(treg(t)===rg?1.8:1)*R()})).sort((a,b)=>b.w-a.w).slice(0,n)}
const dvOf=dt=>dt>=2?2:dt===1?1:R()<.2?0:1;
function mkProspect(st,pos,rg,tp){const base=tp?[0,58,63,68,74,80][st]:[0,46,53,59,66,73][st],x=R(),gb=tp?0:x<.12?-1:x<.84?0:1,o=Math.round(base+rf(0,7)+gb*rf(4,7));
  const dx=R()-(st>=4?.08:0),dt=dx<.5?0:dx<.81?1:dx<.95?2:3,ci={};for(const c of pickCands(st,rg,pos==='K'||pos==='P'?3:6))ci[c.id]=rf(0,tp?10:18);
  const hw=HTWT[pos],p={i:++S.pid,f:pick(FN),l:pick(LN),p:pos,st,o,est:tp?o:base+3+ri(-2,2),pt:cl(o+(tp?ri(1,8):ri(8,24)),o,99),gb,dt,dv:dvOf(dt),mo:pickMo(st),rg,fit:+rf(.8,1.25).toFixed(2),pc:+(tp?rf(1.5,2.4):rf(.7,1.6)*(st<3?.8:1)).toFixed(2),
    ar:ri(0,PARCH[pos].length-1),ht:hw[0]+ri(-2,2),wt:hw[1]+ri(-12,14),hn:ri(0,TOWNS.length-1),ui:0,ci,b:0,fav:0,of:0,v:0,vs:0,vw:0,sc:tp?2:0,pw:-1,cm:null,sg:0,sn:0,sd:0,en:0,lo:0,ac:0,sl:0,sw:0,hw:0,cw:0,mv:0,lg:0,nil:0,dbo:0,lp:-1,cp:0};
  p.db=pickDb(p);if(tp){p.tp=1;p.y=ri(2,4)}return p}
function genPool(){const W=S.rw;if(W&&W.os&&!W.os.done)nationalSigningDay();
  S.pool=[];const ps=[];for(const p of POS)for(let i=0;i<PW[p];i++)ps.push(p);const n=Math.round(S.T.length*4.2);
  for(let i=0;i<n;i++){const x=R(),st=x<.04?5:x<.17?4:x<.52?3:x<.85?2:1,pos=pick(ps);S.pool.push(mkProspect(pos==='K'||pos==='P'?Math.min(st,3):st,pos,ri(0,REG.length-1)))}
  specFill(); // kickers and punters top out at 3 stars, a few 4s from specFill
  S.pool.sort((a,b)=>b.st-a.st||b.est-a.est);
  if(W){W.w=(W.w||1)+1;W.sum=[];W.pend=[];W.esd=0;W.os=null;W.rv={};W.pid0=S.pid}}
function genPortal(){const ps=[];for(const p of POS)for(let i=0;i<PW[p];i++)ps.push(p);const n=Math.round(S.T.length*.6);
  for(let i=0;i<n;i++){const x=R(),st=x<.05?5:x<.2?4:x<.58?3:2;S.pool.push(mkProspect(st,pick(ps),ri(0,REG.length-1),1))}}

/* ----- counts ----- */
const leaving=()=>S.ros.filter(p=>p.y>=4).length;
// Juniors likely to leave early for the pros (the earlyGo odds in 17-parity.js), so their spots can be recruited in season.
const expEarly=()=>{let e=0;for(const p of S.ros)if(p.y===3&&p.o>=86)e+=cl(.12+(p.o-86)*.06,0,.55);return Math.floor(e+.25)};
const commits=()=>S.pool.filter(p=>p.cm===S.u);
const walkOns=()=>S.ros.filter(x=>x.wo).length;
// Size of the class you can sign. In the offseason the seniors are gone, so it is what the roster can still hold.
const offMode=()=>S.ph==='off'||!!(S.rw&&S.rw.os&&!S.rw.os.done);
function openSpots(){if(offMode())return S.pool.filter(p=>p.cm===S.u&&p.en).length+Math.max(0,ROSTER_MAX-(S.ros.length-walkOns()));return cl(60-(S.ros.length-leaving()-expEarly()),6,25)}
const spotsLeft=()=>openSpots()-commits().length;
const offersOut=()=>S.pool.filter(p=>p.of&&p.cm==null&&!spec(p)).length; // specialist offers do not use up the offer count
const maxOffers=()=>Math.max(6,spotsLeft()+10);
const boardN=()=>S.pool.filter(p=>p.b).length;
function rival(p){let best=null,v=-1;for(const id in p.ci)if(p.ci[id]>v){v=p.ci[id];best=+id}return{id:best,v}}
function ranks(p){const a=[];if(p.ui>0&&!p.lo)a.push({id:S.u,v:p.ui});for(const id in p.ci)a.push({id:+id,v:p.ci[id]});return a.sort((x,y)=>y.v-x.v)}
function topRival(p){if(p.cm!=null&&p.cm!==S.u)return{id:p.cm,v:p.ci[p.cm]||0};return rival(p)}
const myRank=p=>ranks(p).findIndex(x=>x.id===S.u)+1;
const pct=(v,p)=>Math.round(cl(v/th(p)*100,0,100));
function needMap(){const m={},off=offMode();for(const p of POS)m[p]=NEED[p]-S.ros.filter(x=>x.p===p&&(off?!x.wo:x.y<4)).length;for(const q of S.pool)if(q.cm===S.u&&!q.en)m[q.p]--;return m}
// Scholarship sense: no more than two over the target count at a position (one over at K/P: a starter and his successor).
const posHave=pos=>{const off=offMode();return S.ros.filter(x=>x.p===pos&&(off?!x.wo:x.y<4)).length+S.pool.filter(q=>q.cm===S.u&&!q.en&&q.p===pos).length};
const posCap=pos=>NEED[pos]+(pos==='K'||pos==='P'?1:2);
const posFull=p=>p.cm!==S.u&&posHave(p.p)>=posCap(p.p);
const planCost=p=>(p.ac?RACT[p.ac].h:0)+(p.sl?RSELL[p.sl.t].h:0)+(p.sw?RCOST.sway:0);
const hrsOn=p=>planCost(p)+(p.hw||0);
function dropPlan(p){p.ac=0;p.sl=0;p.sw=0}
function rRange(p){if(p.sc>=3||p.en)return[p.o,p.o];const j=(p.i*7)%3-1;if(p.sc===2)return[p.o+j-1,p.o+j+1];if(p.sc===1){const c=Math.round((p.est+p.o)/2)+j;return[c-4,c+4]}return[p.est-6,p.est+6]}
// Class rankings. The pool only holds the prospects worth a recruiting battle; CPU schools round out an 18-man
// class with depth signings at their usual level, so a full class is compared with a full class.
function classRanks(){const cs={},n={};for(const p of S.pool)if(p.cm!=null){cs[p.cm]=(cs[p.cm]||0)+p.st**1.4*(p.tp?.6:1);n[p.cm]=(n[p.cm]||0)+1}
  // Your class is rounded out the same way (depth signings and walk-ons at your level), so a half-built class in October is not ranked below a CPU school with no commits.
  return S.T.map(t=>{const k=n[t.id]||0,fill=Math.max(0,18-k);return{id:t.id,s:(cs[t.id]||0)+fill*cl(1.2+(t.pr-35)/62*1.9,1,3.2)**1.4,n:k,k}}).sort((a,b)=>b.s-a.s||T(b.id).pr-T(a.id).pr)}
const classRank=()=>classRanks().findIndex(x=>x.id===S.u)+1;
const pnm=p=>`${p.st}★ ${p.p} ${esc(p.f+' '+p.l)}`;
function rsum(k,p,tx){S.rw.pend.push({k,i:p?p.i:0,tx})}

/* ----- actions (each returns '' on success or the reason it cannot be done) ----- */
const canWork=p=>!!p.b&&!p.lo&&!p.sn&&recOpen();
// One-off actions (scout, offer, visit) only need free hours; the per-prospect cap is on his weekly plan.
function spendErr(p,h){return S.hrs<h?'Not enough hours left this week.':''}
function boardAdd(p){if(p.b)return '';if(p.lo&&pushWhy(p))return 'He has cut his list without you.';if(p.sn)return 'He is locked in.';if(p.tp&&portalIn()>=portalCap())return portalCap()?'You have reached the transfer portal cap.':'The transfer portal is off in this league.';if(boardN()>=BOARD_MAX)return `Your board is full (${BOARD_MAX}). Remove someone first.`;p.b=1;p.mv=0;return ''}
function boardDrop(p){cancelVisit(p);S.hrs+=planCost(p);dropPlan(p);p.b=0;p.fav=0}
function doScout(p){if(!canWork(p))return 'Add him to your board first.';if(p.sc>=3)return 'Already fully scouted.';const e=spendErr(p,RCOST.scout);if(e)return e;S.hrs-=RCOST.scout;p.hw=(p.hw||0)+RCOST.scout;p.sc++;return ''}
// Pull a scholarship offer. Before a hard commit you can take it back: an uncommitted prospect cools on you, a verbal
// to you reopens his recruitment and will not come back, and word gets around your board a little. Signed or hard
// committed players are locked in.
function pullOffer(p){if(!p||!p.of)return 'No offer to pull.';if(p.sn||p.sd)return 'He is locked in. That offer cannot be pulled now.';
  const u=S.u;if(p.cm===u){p.cm=null;p.cw=null;p.sg=Math.min(p.sg,2);p.ui*=.25;p.lo=1;p.b=0;p.fav=0;dropPlan(p);
    for(const q of S.pool)if(q.b&&q!==p&&q.cm!==u)q.ui*=.97;
    rsum('x',p,`You pulled ${pnm(p)}'s offer. His recruitment is open again; recruits on your board noticed.`);news(`${p.p} ${esc(p.f+' '+p.l)} is back on the market after ${tn(u)} pulled his offer.`)}
  else p.ui*=.6;
  p.of=0;return ''}
function doOffer(p){if(!canWork(p))return 'Add him to your board first.';if(p.of)return 'Already offered.';if(offersOut()>=maxOffers())return 'No scholarship offers left to hand out.';const e=spendErr(p,RCOST.offer);if(e)return e;S.hrs-=RCOST.offer;p.hw=(p.hw||0)+RCOST.offer;p.of=1;p.ui+=6*rMult(p);return ''}
function setPlan(p,next){if(!canWork(p))return 'He is not on your board.';const was={ac:p.ac,sl:p.sl,sw:p.sw},old=planCost(p);Object.assign(p,next);const d=planCost(p)-old;
  if(d>0&&(S.hrs<d||planCost(p)>RCAP)){Object.assign(p,was);return S.hrs<d?'Not enough hours left this week.':`His weekly plan is capped at ${RCAP}h.`}S.hrs-=d;return ''}
const setContact=(p,k)=>setPlan(p,{ac:p.ac===k?0:k});
function setSell(p,t,k){if(p.sl&&p.sl.t===t&&p.sl.k===k)return setPlan(p,{sl:0});if(t==='hard'&&p.sg<1)return 'Hard sell opens up once he names a top 5.';return setPlan(p,{sl:{t,k}})}
function setSway(p,k){if(p.sw&&p.sw.k===k)return setPlan(p,{sw:0});if(p.sg<1)return 'Sway opens up once he names a top 5.';if(p.mo.includes(k))return 'He already cares about that.';return setPlan(p,{sw:{k}})}
const swayOdds=p=>cl(Math.round(12+45*Math.min(1,p.ui/th(p))+S.coach.rep*.15+cbon('recruitSway')),10,75);
function weakMo(p){let ix=0,lo=999;p.mo.forEach((k,i)=>{const v=gN(S.u,k,p);if(v<lo){lo=v;ix=i}});return ix}
const visitors=()=>S.pool.filter(p=>p.vw===S.rw.w);
// Visits happen at regular-season home games, or as a quiet campus visit when you have no game that week.
function visitCtx(){if(!recOpen())return{ok:0,why:'Recruiting is closed.'};const gm=uGame();if(S.ph==='off')return{ok:1,bye:1,lab:'Offseason campus visit'};if(!gm)return{ok:1,bye:1,lab:S.ph==='reg'?'Bye week campus visit':'Campus visit'};
  if(S.ph!=='reg')return{ok:0,why:'No visits around postseason games.'};if(gm.h!==S.u)return{ok:0,why:'Road game this week. Visits need a home game or a bye.'};return{ok:1,gm,m:stakeMult(gm),lab:'Home game vs '+T(oth(gm,S.u)).n}}
const stakeMult=gm=>(gm.rv?1.25:1)*(S.rk[oth(gm,S.u)]<=25?1.2:1)*(S.rk[S.u]<=25&&S.rk[oth(gm,S.u)]<=25?1.1:1);
function visitSyn(p,vs){let s=0;for(const q of vs){if(q===p)continue;if(q.p===p.p)s-=.2;else if(VSYN.some(([a,b])=>(a===p.p&&b===q.p)||(b===p.p&&a===q.p)))s+=.15}return cl(s,-.4,.3)}
function visitErr(p){if(!canWork(p))return 'He is not on your board.';if(p.vw===S.rw.w)return '';if(p.v)return 'He already took his official visit.';if(!p.of)return 'Offer him a scholarship first.';const r=myRank(p);if(!r||r>5)return 'You need to be in his top 5.';
  const c=visitCtx();if(!c.ok)return c.why;if(visitors().length>=VISMAX)return `Only ${VISMAX} official visits a week.`;return spendErr(p,RCOST.visit)}
function doVisit(p){const e=visitErr(p);if(e)return e;if(p.vw===S.rw.w)return '';S.hrs-=RCOST.visit;p.hw=(p.hw||0)+RCOST.visit;p.vw=S.rw.w;return ''}
function cancelVisit(p){if(p.vw!==S.rw.w||p.vw===0)return;p.vw=0;S.hrs+=RCOST.visit;p.hw=Math.max(0,(p.hw||0)-RCOST.visit)}
function resolveVisits(res){const W=S.rw,vs=visitors();if(!vs.length)return;const bon=1+cbon('visit');let up=0;
  for(const p of vs){const sy=visitSyn(p,vs),m=res?stakeMult(res.gm):1,g=(res?(res.won?rf(17,25)*m:m>1?-rf(4,9)*m:rf(2,7)):rf(10,15))*rMult(p)*(1+sy)*bon;
    p.ui=Math.max(0,p.ui+g);p.vw=0;p.v=1;if(g>0)up++;const d=Math.round(g/th(p)*100);
    rsum('v',p,`${pnm(p)} visited${res?res.won?' and saw a win':' and saw a loss':''}: interest ${d>=0?'+':''}${d}%${sy>0?' (clicked with other visitors)':sy<0?' (crowded at his position)':''}.`)}
  news(`${vs.length} recruit${vs.length>1?'s':''} on campus ${res?res.won?'saw a win. Big boost to interest':'saw a loss. '+(up?'Interest barely moved':'It hurt'):'toured the facilities'}.`)}
function visitStakes(){const vs=visitors();if(!vs.length)return null;const gm=uGame(),m=gm?stakeMult(gm):1;return{vs,gm,m,tx:gm?(m>1?`High stakes: a win counts ${m.toFixed(2).replace(/0$/,'')}x, a loss will cost you.`:'A win wows them. A loss barely moves the needle.'):'Quiet campus visit: a steady boost.'}}
function doNil(p,x){if(typeof budget!=='function'||typeof spendBudget!=='function')return 'No budget.';if(!canWork(p)||!p.of)return 'Offer him first.';if(p.nil>=x)return 'Already promised.';const amt=Math.round(NILX[p.st]*(x-(p.nil||0)));
  if(budget().left<amt||!spendBudget('recruitNil',amt))return 'Not enough budget left.';p.ui+=th(p)*.07*(x-(p.nil||0));p.nil=x;return ''}

/* ----- the weekly step ----- */
function stageStep(p,cnt){const u=S.u,W=S.rw,t=th(p);let a=ranks(p);if(!a.length)return;
  const inU=()=>a.some(x=>x.id===u),room=()=>p.of&&dbPass(p)&&classRoom(p)&&!posFull(p)&&(!p.tp||portalIn()<portalCap());
  // A cut keeps the top n schools. You squeeze in if you are close to the line; at the top 5 a school that has not
  // started on him yet is not shut out, at the top 3 everyone outside is.
  const cut=n=>{const ix=a.findIndex(x=>x.id===u);if(ix>=n&&a[ix].v>=.6*a[n-1].v){const me=a.splice(ix,1)[0];a.splice(n-1,0,me)}
    for(const x of a.slice(n))if(x.id!==u)delete p.ci[x.id];a=a.slice(0,n);if(!inU()&&!p.lo&&(spec(p)?p.ui>0:(n<=3||p.ui>0))){p.lo=1;if(p.b){dropPlan(p);rsum('l',p,`${pnm(p)} cut his list to a top ${n} without you. A late push from his page can still get you back in.`)}}};
  if(p.cm==null){
    if(p.sg<1&&a[0].v>=.4*t){p.sg=1;cut(5);if(p.b&&inU())rsum('t',p,`${pnm(p)} named his top 5 and you made the cut.`)}
    if(p.sg<2&&a[0].v>=.7*t){p.sg=2;cut(3);if(p.b&&inU())rsum('t',p,`${pnm(p)} is down to a top 3 and you are in it.`)}
    if(a[0].v>=t){let w=a[0];
      if(w.id===u&&!room())w=a[1]&&a[1].v>=t*1.05?a[1]:null;else if(a[1]&&w.v-a[1].v<.03*t&&w.v<1.2*t)w=null;
      if(w){if(p.sg<2){p.sg=2;cut(3)}p.cm=w.id;p.sg=3;p.cw=W.w;cnt[w.id]=(cnt[w.id]||0)+1;
        if(w.id===u){rsum('c',p,`${pnm(p)} gave you his verbal commitment.`);news(`${'★'.repeat(p.st)} ${p.p} ${esc(p.f+' '+p.l)} commits to ${tn(u)}!`)}
        else if(p.b)rsum('x',p,`${pnm(p)} committed to ${tn(w.id)}.${inU()?' You can still flip him.':''}`)}}
  }else{const hv=p.cm===u?p.ui:(p.ci[p.cm]||0),ch=a.find(x=>x.id!==p.cm);
    if(ch&&ch.v>hv+.07*t&&(ch.id!==u||room())){const from=p.cm;p.cm=ch.id;p.cw=W.w;cnt[from]--;cnt[ch.id]=(cnt[ch.id]||0)+1;
      if(ch.id===u){rsum('c',p,`Flipped! ${pnm(p)} left ${tn(from)} for you.`);news(`${p.p} ${esc(p.f+' '+p.l)} flips from ${tn(from)} to ${tn(u)}!`)}
      else if(from===u){rsum('x',p,`${pnm(p)} flipped to ${tn(ch.id)}. Win him back before he signs.`);news(`${p.p} ${esc(p.f+' '+p.l)} flips from ${tn(u)} to ${tn(ch.id)}.`)}
      else if(p.b)rsum('x',p,`${pnm(p)} flipped from ${tn(from)} to ${tn(ch.id)}.`)}
    else if(p.cm===u&&p.db&&dbGap(p)>DB_TOL+3){p.cm=null;p.sg=2;p.ui*=.7;cnt[u]--;rsum('x',p,`${pnm(p)} decommitted: your ${GN[p.db.k].toLowerCase()} grade fell too far below his dealbreaker.`);news(`${p.p} ${esc(p.f+' '+p.l)} reopens his recruitment.`)}
    else if(W.w-p.cw>=3){p.sn=1;p.sg=4;const pc0=planCost(p);dropPlan(p);if(p.cm===u)rsum('h',p,`${pnm(p)} is a hard commit. He is locked in${pc0?' and his hours are freed up':''}.`);else if(p.b){rsum('x',p,`${pnm(p)} is locked in with ${tn(p.cm)}.`);p.b=0;p.fav=0}}}
}
function recruitWeek(){const W=S.rw,u=S.u,off=S.ph==='off';if(off&&!isOffRec())return;
  if(W.auto)autoRecruit();
  resolveVisits(null);
  const pm=off?1.7:1,cnt={};for(const p of S.pool)if(p.cm!=null)cnt[p.cm]=(cnt[p.cm]||0)+1;
  for(const p of S.pool){if(p.sn)continue;const t=th(p),r0=p.b?myRank(p):0,g0=p.ui-rival(p).v;
    if(p.b&&!p.lo&&planCost(p)){const m=rMult(p);let g=0;
      if(p.ac)g+=RACT[p.ac].g*m*rf(.9,1.1);
      if(p.sl){const hit=p.mo.includes(p.sl.k),gf=.4+(gN(u,p.sl.k,p)-40)/50;g+=(p.sl.t==='hard'?(hit?14:-4):(hit?7:2))*gf*m}
      if(p.sw&&R()*100<swayOdds(p)){const ix=weakMo(p),old=p.mo[ix];p.mo[ix]=p.sw.k;p.sw=0;rsum('s',p,`Sway worked: ${pnm(p)} now cares about ${GN[p.mo[ix]].toLowerCase()} instead of ${GN[old].toLowerCase()}.`)}
      p.ui=Math.max(0,p.ui+g);p.lg=Math.round(g/t*100)}else p.lg=0;
    for(const id in p.ci){const tt=S.T[+id];if(!tt||+id===u){delete p.ci[id];continue}p.ci[id]+=rf(4,10.5)*rdiff().c*slMul('riv')*(1+.22*Math.max(0,p.st-3))*p.pc*pm*fitMul(fitOf(+id,p))*(p.cm!=null&&p.cm!==+id?.5:1)*((cnt[id]||0)>=24?.4:1)*(spec(p)?SPEC_CPU:1)}
    stageStep(p,cnt);
    if(p.b){const r1=myRank(p),d=p.ui-rival(p).v-g0;p.mv=r0&&r1&&r1!==r0?(r1<r0?1:-1):d>.03*t?1:d<-.03*t?-1:0}
    p.hw=0}
  W.w++;if(off)W.os.wk++;
  if(!W.esd&&!off&&S.ph!=='reg')earlySigning();
  W.sum=W.pend;W.pend=[];startWeek(off)}
// Next week's hours: the standing plan is paid first; if the budget shrank, the weakest battles lose their plan.
function startWeek(off){let h=off?hrsWk(true):hrsBase();const act=S.pool.filter(p=>planCost(p)>0);for(const p of act)if(!p.b||p.lo||p.sn)dropPlan(p);
  let need=0;for(const p of act)need+=planCost(p);if(need>h){act.sort((a,b)=>a.ui/th(a)-b.ui/th(b));for(const p of act){if(need<=h)break;need-=planCost(p);dropPlan(p)}}S.hrs=Math.max(0,h-need)}
function earlySigning(){const W=S.rw,u=S.u;let n=0,all=0;for(const p of S.pool)if(p.sn&&!p.sd&&p.cm!=null){p.sd=1;all++;if(p.cm===u)n++}W.esd=1;W.esdN=n;
  rsum('e',null,`Early signing day: ${n} of your commits signed. ${all} signed across the country.`);news(`Early signing day: ${n?n+' recruit'+(n>1?'s':'')+' signed with '+tn(u):tn(u)+' signed nobody early'}.`)}
function addSignee(p){const np=newPlayer(p.p,p.o,p.tp?p.y:1);np.f=p.f;np.l=p.l;np.pt=p.pt;np.st=p.st;np.dv=p.dv;np.dt=p.dt;np.rid=p.i;if(p.tp)np.tr=1;if(typeof ensureP==='function')ensureP(np);
  let ix=S.ros.findIndex(x=>x.wo&&x.p===p.p);if(ix<0&&S.ros.length>=ROSTER_MAX)ix=S.ros.findIndex(x=>x.wo&&S.ros.filter(y=>y.p===x.p).length>NEED[x.p]);if(ix>=0)S.ros.splice(ix,1);S.ros.push(np);p.en=1}
// National signing day: everyone left makes his choice, your late signees and transfers join the roster,
// and prospects nobody signed walk on.
function nationalSigningDay(){const W=S.rw,os=W.os,u=S.u;if(!os||os.done)return;resolveVisits(null);const here=os.u0===u;
  for(const p of S.pool){if(p.cm==null){const t=th(p),w=ranks(p).find(x=>x.id===u?(here&&p.of&&dbPass(p)&&x.v>=.6*t&&classRoom(p)&&!posFull(p)&&(!p.tp||portalIn()<portalCap())):x.v>=.45*t&&(p.st>2||p.tp||(p.i%3)>0));if(w)p.cm=w.id}
    if(p.cm!=null){p.sn=1;p.sg=4;if(!p.sd)p.sd=2}dropPlan(p);p.vw=0}
  let late=0,walk=0;
  if(here){for(const p of S.pool)if(p.cm===u&&!p.en){addSignee(p);late++}
    const un=S.pool.filter(p=>p.cm==null&&!p.tp&&p.st<=3).sort((a,b)=>b.ui-a.ui||b.b-a.b||a.st-b.st);
    for(const x of S.ros)if(x.wo){walk++;const ix=un.findIndex(p=>p.p===x.p);if(ix>=0){const p=un.splice(ix,1)[0];x.f=p.f;x.l=p.l;x.o=Math.min(p.o,62);x.pt=Math.max(x.o,Math.min(p.pt,84));x.st=Math.min(p.st,2);x.dt=p.dt;x.dv=p.dv;p.wk=1}}
    calcUR()}
  const cr=classRanks();W.cr=cr.slice(0,10);os.rank=cr.findIndex(x=>x.id===u)+1;os.late=late;os.walk=walk;os.done=1;W.sum=W.pend;W.pend=[];
  if(S.off&&here)emit('classFinal',os.rank,S.off.clsRank);
  if(S.off&&here){S.off.cls=commits().map(p=>({n:p.f+' '+p.l,p:p.p,st:p.st,o:p.o,dt:p.dt,tp:p.tp?1:0}));S.off.clsRank=os.rank;S.off.walk=walk;S.off.nsd=1}
  emit('signingDone');
  news(`National signing day: ${tn(u)} sign the #${os.rank} class.`);}
// endSeason calls this. Committed recruits are locked in and enroll; the rest are decided in the offseason weeks.
function signingDay(){for(const p of S.pool)if(p.cm===S.u){p.sn=1;p.sg=4;dropPlan(p)}}
on('endSeason',o=>{const W=S.rw,u=S.u;
  for(const p of S.pool){p.vw=0;p.hw=0;if(p.cm!==u)continue;p.en=1;p.sn=1;p.sg=4;dropPlan(p);const np=S.ros.find(x=>x.rid===p.i)||S.ros.find(x=>x.i>W.pid0&&x.rid==null&&x.y===1&&x.f===p.f&&x.l===p.l&&x.p===p.p);if(np){np.dt=p.dt;np.rid=p.i}}
  // walk-ons are flagged where endSeason creates them (x.wo); never guess from ids, a regenerated roster has new ids too
  genPortal();W.os={wk:0,done:0,u0:u};if(o)o.nsd=0;if(!W.esd){for(const p of S.pool)if(p.sn&&!p.sd&&p.cm!=null)p.sd=1;W.esd=1}
  W.sum=[];W.pend=[];startWeek(true)});
on('userGameDone',(gm,g,won)=>resolveVisits({gm,won}));
on('newSeason',()=>{for(const x of S.ros)if(x.wo)delete x.wo});

/* ----- assistants: a sensible plan for whatever hours are left (also the Auto-assign button) -----
   The strategy (51-assist.js) adds to the value read and can narrow the board; plain Balanced is the original plan.
   Pinned prospects (p.fav) are never dropped or re-planned. Returns the summary line. */
function autoRecruit(){const u=S.u,W=S.rw;if(!recOpen())return '';const ps=teamPrestige(u),need=needMap(),hr=treg(T(u)),A=asCfg(),L=asNewLog(A),nd=A.plain?null:asNeeds(need),rd=asRead();
  const val=p=>p.st*10*starGap(p)+(need[p.p]>0?(spec(p)?30:12):0)+(fitOf(u,p)-60)*.3-(dbPass(p)?dbGap(p)*2:25)+(p.rg===hr?5:0)+(typeof tbTie==='function'?tbTie(p.rg)*1.5:0)-Math.max(0,p.st-ps-1)*14+(p.tp?6:0)+(p.fav?30:0)-(posFull(p)?60:0)+asAdj(p,A,nd,hr);
  const pri=p=>{const t=th(p),me=p.ui/t,rv=topRival(p).v/t;return val(p)+45*Math.min(1,me)-(p.cm!=null&&p.cm!==u?18:0)-(rv>.8&&me<rv-.3?40:0)};
  for(const p of S.pool)if(p.b&&!p.fav&&(p.lo||(p.sn&&p.cm!==u))){boardDrop(p);L.gone++}
  // A strategy reshapes the board: prospects it would never chase and long shots make room (never pins or your commits);
  // their scholarship offer is withdrawn so it can go to someone the staff is really chasing.
  if(!A.plain){const keep=p=>p.fav||p.cm===u;for(const p of S.pool)if(p.b&&!keep(p)&&(!asOk(p,A)||asLong(p))){boardDrop(p);p.of=0;L.long++}
    if(boardN()>A.bm){const xs=S.pool.filter(p=>p.b&&!keep(p)).map(p=>[pri(p),p]).sort((a,b)=>a[0]-b[0]);for(const [,p] of xs){if(boardN()<=A.bm)break;boardDrop(p);p.of=0;L.long++}}}
  const pok=portalIn()<portalCap(),avail=()=>S.pool.filter(p=>!p.b&&!p.lo&&p.cm==null&&!p.sn&&(!p.tp||pok)&&(!spec(p)||need[p.p]>0)&&(A.plain||(asOk(p,A)&&!asLong(p)))).map(p=>[val(p),p]).sort((a,b)=>b[0]-a[0]);
  {const av=avail();let i=0;
    for(;i<av.length&&boardN()<A.bm;i++){av[i][1].b=1;L.add++}
    // a full board still turns over under a strategy: up to six names nobody has offered give way to clearly better fits (new portal entries, say)
    if(!A.plain){const wk=S.pool.filter(p=>p.b&&!p.fav&&p.cm!==u&&!p.of).map(p=>[val(p),p]).sort((a,b)=>a[0]-b[0]);for(let j=0;j<wk.length&&i<av.length&&L.swap<6;j++,i++){if(av[i][0]<wk[j][0]+15)break;boardDrop(wk[j][1]);av[i][1].b=1;L.swap++}}}
  L.pin=S.pool.filter(p=>p.b&&p.fav&&!p.sn).length;
  const tgs=()=>S.pool.filter(p=>canWork(p)&&!p.fav).map(p=>[pri(p),p]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);let tg=tgs();
  for(const p of tg){S.hrs+=planCost(p);const sw=p.sw;dropPlan(p);if(sw&&S.hrs>=RCOST.sway){p.sw=sw;S.hrs-=RCOST.sway}}
  const offerAll=L0=>{let no=0;for(const p of L0)if(!p.of&&p.cm==null&&classRoom(p)&&!posFull(p)&&(spec(p)||no<12)&&S.hrs>hrsBase()*.3&&!doOffer(p)){if(!spec(p))no++;L.off++}};
  offerAll(tg);
  // specialists: a camp day is the cheap way to land a kicker or punter
  for(const p of tg)if(spec(p)&&need[p.p]>0&&!campWhy(p)&&!doCamp(p))L.camp++;
  // a promise for a good target his dealbreaker is holding back
  {let n=0;for(const p of tg){if(n>=2)break;if(p.cm!==u&&p.of&&dbGap(p)>0&&dbGap(p)<=DB_TOL+DB_PROM&&(p.st>=3||need[p.p]>0)&&!promWhy(p)&&budget().left>=promCash(p)*4&&!doPromise(p)){n++;L.prom++}}}
  const mine=()=>tg.filter(p=>p.cm===u&&!p.sn),hunt=()=>tg.filter(p=>p.cm!==u&&p.of);let H=hunt();if(A.k==='win')H.sort((a,b)=>(b.tp|0)-(a.tp|0)); // portal battles are over in two weeks: work them first
  // visits for prospects still in play, best first
  if(visitCtx().ok)for(const p of H)if(!p.v&&visitors().length<VISMAX&&p.vw!==W.w&&asNeedPts(p)>0&&!doVisit(p))L.vis++;
  // Upside scouts first: two trips show his real potential and whether he is a gem.
  if(A.k==='up'){let n=0;for(const p of H){if(n>=4||S.hrs<RACT.fam.h+RCOST.scout*2)break;if(p.sc<3)n++;while(p.sc<3&&!doScout(p))L.sc++}}
  // scout the battles: his dealbreaker and what he wants (a strong recruiting coordinator already reads some of it)
  for(const p of H){if(S.hrs<hrsBase()*.3)break;if((p.sc<1||(p.sc<2&&knownMo(p)+rd<3))&&!doScout(p))L.sc++}
  L.sw+=asSway(H,rd);
  // the weekly hours: where interest still matters, best gain per hour first
  asAlloc(mine().concat(H),pri,rd,false);
  // hours left: a late push on the best locked-out prospects worth the swing (up to three a week)
  {const lo=S.pool.filter(p=>p.lo&&!p.fav&&!pushWhy(p)&&!posFull(p)&&classRoom(p)&&dbPass(p)&&(!p.tp||pok)&&(A.plain||asOk(p,A))).map(p=>[val(p)*pushOdds(p,0)/100,p]).sort((a,b)=>b[0]-a[0]);let n=0;
    for(const [v,p] of lo){if(n>=3||S.hrs<PUSH_H+RACT.dm.h||(boardN()>=A.bm&&!p.b))break;if(pushOdds(p,0)<15||v<4)continue;if(!latePush(p,0)){n++;L.push++;if(!p.lo){L.pushW++;if(!p.of&&!p.tp)doOffer(p)}else boardDrop(p)}}
    if(L.pushW){tg=tgs();H=hunt()}}
  // hours left: more names, offers, and a second plan over the bigger board
  for(let k=0;k<2&&S.hrs>=RACT.dm.h&&boardN()<A.bm;k++){const av=avail();let n=0;for(const [,p] of av){if(boardN()>=A.bm||n>=8)break;if(posFull(p)||!classRoom(p))continue;p.b=1;L.add++;n++}
    if(!n)break;tg=tgs();offerAll(tg.filter(p=>!p.of));H=hunt();asAlloc(mine().concat(H),pri,rd,false)}
  // still hours left: the staff keep working the best battles (interest carries into the offseason)
  if(S.hrs>0)asAlloc(mine().concat(H),pri,rd,true);
  for(const p of H)if(p.ac){L.calls++;if(p.st>=4)L.hi++}
  return asFinish(L,A)}

/* ----- upgrade: brings a v1 pool (mid-season or offseason) up to the v2 shape ----- */
onUpgrade(S=>{const W=S.rw||(S.rw={});W.w??=1;W.sum??=[];W.pend??=[];W.esd??=0;W.auto??=0;W.rv??={};W.pid0??=S.pid;W.os??=null;
  if(S.ph==='off'&&S.off&&S.off.nsd==null)S.off.nsd=1;
  // repair: an older build flagged a setup-flow roster as walk-ons at season end; real players are past their first year
  if(S.ph==='off')for(const x of S.ros||[])if(x.wo&&(x.y>=2||(x.hist&&x.hist.length)||x.rid!=null))delete x.wo;
  for(const p of S.pool||[]){
    if(p.sg==null){const off=S.ph==='off';p.sc=p.sc?3:0;p.mo=(p.mo||[]).slice();for(const k of pickMo(p.st)){if(p.mo.length>=3)break;if(!p.mo.includes(k))p.mo.push(k)}
      p.gb=(p.dv??1)-1;p.dt=p.dv===2?(R()<.3?3:2):p.dv===1?(R()<.35?1:0):0;p.ci=p.ci||{};
      if(p.cm==null){for(const c of pickCands(p.st,p.rg,Math.max(0,6-Object.keys(p.ci).length),p.ci))p.ci[c.id]=rf(0,10);const t=50+p.st*22,top=Math.max(p.ui||0,...Object.values(p.ci),0);p.sg=top>=.7*t?2:top>=.4*t?1:0}
      else{p.sg=off?4:3;p.sn=off?1:0;p.sd=off?2:0;p.en=off&&p.cm===S.u?1:0}
      p.vw=p.vs?W.w:0;p.vs=0}
    p.mo??=pickMo(p.st);p.db??=pickDb(p);p.dt??=0;p.dv??=dvOf(p.dt);p.gb??=0;p.pc??=+rf(.7,1.6).toFixed(2);p.fit??=1;p.ui??=0;p.ci??={};p.est??=p.o;p.rg??=0;
    p.ar??=ri(0,PARCH[p.p].length-1);p.ht??=HTWT[p.p][0]+ri(-2,2);p.wt??=HTWT[p.p][1]+ri(-12,14);p.hn??=ri(0,TOWNS.length-1);
    p.sg??=0;p.sn??=0;p.sd??=0;p.en??=0;p.lo??=0;p.fav??=0;p.ac??=0;p.sl??=0;p.sw??=0;p.hw??=0;p.vw??=0;p.cw??=W.w;p.mv??=0;p.lg??=0;p.nil??=0;p.sc??=0;p.b??=0;p.of??=0;p.v??=0;p.dbo??=0;p.lp??=-1;p.cp??=0}
  if(!(S.hrs>=0))S.hrs=0});
