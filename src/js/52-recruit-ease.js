/* ---------- recruiting made easier: specialists, softer dealbreakers, late pushes, the assistants' planner ----------
   Specialists (K, P): every class carries enough of them (specFill tops each up to ~1 per 5 schools, mostly 1-3 stars),
     they need 60% of the usual interest (th, SPEC_TH) while CPU schools chase them at half their usual push (SPEC_CPU) and
     only three schools start on each, your pitch lands 50% harder (more with a good special teams coach), the offer does not use
     up the offer count, you may hold two at a position (posCap) and up to two over the class size (classRoom), and a
     never-worked specialist does not lock you out at a list cut. A specialist camp (CAMP_H hours, once) is a big cheap
     boost and a full look at him.
   Dealbreakers (p.db {k,m}): the gap is m minus your grade minus offsets: a promise on that topic (p.dbo, DB_PROM, costs
     hours and fund money), his official visit (DB_VIS) and a coach from his region or a family tie (DB_TIE). Any gap slows
     your pitch (dbMul, 5% a point, floor 35%: the old flat penalty); within DB_TOL he can still commit; further out he
     will not until you close it. A verbal decommits only past DB_TOL+3 (the old rule was 3 past a zero tolerance).
   Late push (p.lp = the stage the push was used at, -1 none): a prospect who cut you is not gone for good. Once per
     stage you can spend PUSH_H hours (and fund money for an all-in push) on shown odds that shrink with the stage and
     the gap to the leader. A push that lands puts you back on his list at the bottom, bumping the last school (never the
     one holding his verbal). Hard commits and signees stay closed. CPU schools never push.
   Assistants: asAlloc plans the weekly hours across the board by interest gained per hour where it still matters
     (a battle already won or out of reach gets little), asRead lets a strong recruiting coordinator read what a
     prospect wants before he is scouted.
   New prospect fields (onUpgrade below and mkProspect): dbo promise credit, lp late-push stage, cp camp done. */
const SPEC_TH=.6,SPEC_CPU=.5,SPEC_M=1.5,DB_TOL=5,DB_PROM=5,DB_VIS=3,DB_TIE=2,PUSH_H=6,PROM_H=3,CAMP_H=2,SPEC_OVER=2;
const spec=p=>!!p&&(p.p==='K'||p.p==='P');
// class room: a specialist may come in up to two over the class size
const classRoom=p=>spotsLeft()>(spec(p)?-SPEC_OVER:0);
function specFill(){const want=Math.round(S.T.length*.2);
  for(const pos of ['K','P']){let n=S.pool.filter(p=>p.p===pos&&!p.tp).length;for(;n<want;n++){const x=R(),st=x<.03?4:x<.25?3:x<.7?2:1;S.pool.push(mkProspect(st,pos,ri(0,REG.length-1)))}}}
// Your position coach sells his room: a strong one lands every pitch at his positions harder (a 70 changes nothing).
// Specialists also take a pitch 50% better, and the special teams coach counts more with them.
const rMultE=rMult;
rMult=function(p){const m=rMultE(p);if(!p)return m;const c=typeof tbGrp==='function'&&typeof tbOn==='function'&&tbOn()?tbGrp(p.p):null,q=c?tbP(c.k):null,k=q?1+(spec(p)?.15:.06)*tbUof(q):1;return m*k*(spec(p)?SPEC_M:1)};

/* ----- dealbreakers ----- */
const DB_PROMN={pt:'Promise him snaps early',home:'Promise family days and trips home',win:'Sell him the plan to win now',aca:'Set up his academic plan',pro:'Promise a pro-style role',brand:'Promise a featured role in the spotlight',stab:'Promise you are staying',fac:'Show him the facility plans',trad:'Bring in the program legends',conf:'Sell him the conference schedule',atm:'Promise the big-game atmosphere',cpres:'A sit-down with the head coach',camp:'Set him up with campus life'};
const dbTie=p=>((typeof tbTie==='function'&&tbTie(p.rg)>0)||(p.lgc&&p.lgc.t===S.u))?DB_TIE:0;
const dbOff=p=>(p.dbo||0)+(p.v?DB_VIS:0)+dbTie(p);
function dbGap(p){if(!p||!p.db)return 0;return Math.max(0,p.db.m-gN(S.u,p.db.k,p)-dbOff(p))}
const dbPass=p=>dbGap(p)<=DB_TOL;
const dbMul=p=>{const g=dbGap(p);return g?cl(1-.05*g,.35,1):1};
const promCash=p=>2+p.st;
function promWhy(p){if(!p.db)return 'He has no dealbreaker.';if(!canWork(p))return 'Add him to your board first.';if(p.sc<1&&p.cm!==S.u)return 'Scout him first to learn his dealbreaker.';
  if(p.dbo)return 'You already made him that promise.';if(gN(S.u,p.db.k,p)+dbOff(p)>=p.db.m)return 'You already clear his dealbreaker.';
  if(S.hrs<PROM_H)return 'Not enough hours left this week.';if(typeof budget!=='function'||budget().left<promCash(p))return 'Not enough in the program fund.';return ''}
function doPromise(p){const e=promWhy(p);if(e)return e;if(!spendBudget('recruitNil',promCash(p)))return 'Not enough in the program fund.';S.hrs-=PROM_H;p.hw=(p.hw||0)+PROM_H;p.dbo=DB_PROM;return ''}

/* ----- late push ----- */
const pushCash=p=>3+p.st*2;
function pushWhy(p){if(!recOpen())return 'Recruiting is closed.';if(p.sn)return 'He is locked in.';if(!p.lo)return 'You are on his list. Work him from his page.';
  if(p.lp===p.sg)return `You made your late push at his ${RSTG[cl(p.sg,0,4)].toLowerCase()} stage. Another opens if his list moves on.`;return ''}
function pushOdds(p,all){const t=th(p),a=ranks(p),lead=a.length?a[0].v/t:0,me=p.ui/t;
  let o=([0,34,22,12][cl(p.sg,0,3)]||12)*cl(1-(lead-me)*.5,.35,1.1)*cl(fitMul(fitOf(S.u,p)),.6,1.3)*starGap(p)*dbMul(p)*(1+((S.coach&&S.coach.rep)||0)/400)*(1+cbon('recruitPitch'));
  if(all)o*=1.6;return Math.round(cl(o,3,all?55:40))}
let pushLast=null;
function latePush(p,all){const e=pushWhy(p);if(e)return e;if(!p.b){const e2=boardAdd(p);if(e2)return e2}
  if(S.hrs<PUSH_H)return 'Not enough hours left this week.';const c=pushCash(p);if(all&&(typeof budget!=='function'||budget().left<c))return 'Not enough in the program fund.';
  const odds=pushOdds(p,all);if(all&&!spendBudget('recruitNil',c))return 'Not enough in the program fund.';S.hrs-=PUSH_H;p.hw=(p.hw||0)+PUSH_H;p.lp=p.sg;
  const won=R()*100<odds,t=th(p);pushLast={i:p.i,won,odds};
  if(won){const n=p.sg>=2?3:5,cpu=Object.keys(p.ci).map(id=>({id:+id,v:p.ci[id]})).sort((x,y)=>y.v-x.v);let floor=cpu.length?cpu[cpu.length-1].v:.2*t;
    if(cpu.length>=n){const bump=cpu.slice().reverse().find(x=>x.id!==p.cm);if(bump){floor=bump.v;delete p.ci[bump.id]}}
    p.lo=0;p.ui=Math.max(p.ui,floor,.25*t);p.mv=1;rsum('t',p,`${pnm(p)}: your late push worked. You are back on his list${p.cm!=null?` and can try to flip him from ${tn(p.cm)}`:''}.`)}
  else rsum('l',p,`${pnm(p)} did not budge on your late push (${odds}% chance).`);
  return ''}

/* ----- specialist camp ----- */
function campWhy(p){if(!spec(p))return 'Camps are for kickers and punters.';if(!canWork(p))return 'Add him to your board first.';if(p.cp)return 'He already came to your camp.';if(p.cm===S.u)return 'He is already yours.';
  if(S.hrs<CAMP_H)return 'Not enough hours left this week.';return ''}
function doCamp(p){const e=campWhy(p);if(e)return e;S.hrs-=CAMP_H;p.hw=(p.hw||0)+CAMP_H;p.cp=1;p.sc=Math.max(p.sc,2);p.ui+=th(p)*.3*cl(rMult(p),.5,1.6);return ''}

/* ----- assistants ----- */
// What the staff can read about a prospect before he is scouted: a strong recruiting coordinator knows more.
function asSkill(){let g=ST_G0;if(typeof tbOn==='function'&&tbOn()){const q=tbP('rc');g=q?q.g:ST_EMPTY}
  const st=S.staff||{};for(const sd of ['oc','dc'])if(st[sd]&&st[sd].ar==='rec')g+=3;return g}
const asRead=()=>{const g=asSkill();return g>=85?2:g>=75?1:0};
// Weekly plan options for one prospect (contact tier + sell), the efficient ones only, cheapest first.
function asOpts(p,rd){const u=S.u,m=rMult(p),cap=RCAP-(p.sw?RCOST.sway:0),kn=p.mo.slice(0,Math.min(3,knownMo(p)+rd)),gf=k=>.4+(gN(u,k,p)-40)/50;
  let hk=null;for(const k of kn)if(hk==null||gN(u,k,p)>gN(u,hk,p))hk=k;
  const sells=[[0,0,0]];if(hk!=null){sells.push([RSELL.soft.h,7*gf(hk),{t:'soft',k:hk}]);if(p.sg>=1)sells.push([RSELL.hard.h,14*gf(hk),{t:'hard',k:hk}])}
  else{const bk=pitches(p)[0];if(bk)sells.push([RSELL.soft.h,2*gf(bk),{t:'soft',k:bk}])}
  const o=[];for(const ac of [0,'sm','dm','fam','house'])for(const [sh,sg,sl] of sells){const c=(ac?RACT[ac].h:0)+sh;if(c<=cap)o.push({c,g:Math.max(0,((ac?RACT[ac].g:0)+sg)*m),ac,sl})}
  o.sort((a,b)=>a.c-b.c||b.g-a.g);const P=[];for(const x of o)if(!P.length||x.g>P[P.length-1].g+1e-9)P.push(x);return P}
// Interest he still needs from you: to commit (and clear the leader), to flip him, or to keep a verbal safe.
function asNeedPts(p){const t=th(p),rv=topRival(p).v||0;if(p.cm===S.u)return Math.max(0,rv+.15*t-p.ui);if(p.cm!=null)return Math.max(0,rv+.1*t-p.ui);return Math.max(0,Math.max(t,rv+.05*t)*1.05-p.ui)}
// Spend the free hours over these prospects, best interest-per-hour first. fill: ignore whether the points still matter.
function asAlloc(list,pri,rd,fill){const off=offMode(),u=S.u;let pool=S.hrs;
  for(const p of list){pool+=planCost(p)-(p.sw?RCOST.sway:0);p.ac=0;p.sl=0}S.hrs=pool;
  const st=list.map(p=>{const can=p.cm===u||(dbPass(p)&&classRoom(p)&&!posFull(p));
    const w=Math.max(4,pri(p))*(p.of||p.cm===u?1:.5)*(p.cm!==u&&asLong(p)?.25:1)*(can?1:off?0:.35);return{p,P:asOpts(p,rd),i:0,w,need:fill?1e9:asNeedPts(p)}}).filter(s=>s.w>0&&s.P.length>1);
  const eff=(s,j)=>Math.min(s.P[j].g,s.need);
  for(let guard=0;guard<400;guard++){let best=null,br=0,bj=0;
    for(const s of st){const cur=s.P[s.i];for(let j=s.i+1;j<s.P.length;j++){const dc=s.P[j].c-cur.c;if(dc>pool)break;const r=(eff(s,j)-eff(s,s.i))*s.w/dc;if(r>br+1e-9){br=r;best=s;bj=j}}}
    if(!best)break;pool-=best.P[bj].c-best.P[best.i].c;best.i=bj}
  for(const s of st){const o=s.P[s.i];if(o.c)setPlan(s.p,{ac:o.ac||0,sl:o.sl||0})}}
// Sway the weakest motivation toward a big strength when the odds are decent (a strong staff reads it).
function asSway(hunt,rd){let n=0;for(const p of hunt){if(n>=3||p.sw||p.sg<1||knownMo(p)+rd<3||S.hrs<RCOST.sway)continue;const wk=p.mo[weakMo(p)],wg=gN(S.u,wk,p);
  const best=GRADES.map(g=>g.k).filter(k=>!p.mo.includes(k)).sort((a,b)=>gN(S.u,b,p)-gN(S.u,a,p))[0];if(!best||wg>=62||gN(S.u,best,p)<wg+18||swayOdds(p)<30)continue;
  if(!setPlan(p,{sw:{k:best}}))n++}return n}

/* ----- views ----- */
function dbRow(p){const u=S.u,k=p.db.k,g=gN(u,k,p),gap=dbGap(p),ab=esc(T(u).ab),off=dbOff(p);
  const s=gap===0?['W','✓',off&&g<p.db.m?'Cleared with your promise, visit or ties':'Cleared']:gap<=DB_TOL?['Gd','!',`${gap} short: he can still commit, your pitch lands ${Math.round((1-dbMul(p))*100)}% softer`]:['L','✕',`${gap} short: he will not commit until it is ${DB_TOL} or less`];
  return `<div class="mot db ${gap>DB_TOL?'bad':gap?'near':''}"><b class="${s[0]}">${s[1]}</b><span>Dealbreaker: ${GN[k]} ${p.db.m}+ <small class="dbs ${s[0]}">${s[2]}</small></span><em>${ab} ${gradeLetter(g)} ${g}</em></div>`}
function dbWays(p){if(!p.db||(dbGap(p)===0&&!dbOff(p)))return '';const k=p.db.k,pe=promWhy(p),c=promCash(p);
  const row=(n,v,st,on)=>`<div class="dbw ${on?'on':''}"><b>+${v}</b><span>${n}</span><em>${st}</em></div>`;
  return `<div class="dbws"><div class="lab rsec">Ways past his dealbreaker</div>${row(esc(DB_PROMN[k]||'Make him a promise'),DB_PROM,p.dbo?'Made':`${PROM_H}h + ${c} fund`,p.dbo)}${row('His official visit',DB_VIS,p.v?'Done':'When he visits',p.v)}${row('A coach from his region or a family tie',DB_TIE,dbTie(p)?'Yes':'Staff page',dbTie(p))}
  ${!p.dbo&&canWork(p)?`<button class="btn wide dbp" data-a="rprom" data-v="${p.i}" ${pe?'disabled':''}>${esc(DB_PROMN[k]||'Make him a promise')} · ${PROM_H}h + ${c}</button>${pe?`<div class="mu sm hint">${esc(pe)}</div>`:''}`:''}</div>`}
function dbHint(p){if(!p.db||(p.sc<1&&p.cm!==S.u))return '';const gap=dbGap(p);if(!gap)return '';
  return `<button class="dbh ${gap>DB_TOL?'L':'Gd'}" data-a="rpt" data-v="rep"><b>Dealbreaker ${gap} short</b><span>${GN[p.db.k]}: ${gap>DB_TOL?'he will not commit yet':'he can still commit, at a slower pace'}. See the ways past it</span></button>`}
function pushCard(p){const e=pushWhy(p),a=ranks(p),lead=a[0];
  if(e)return `<div class="card lpc"><div class="lab L">Locked out</div><p style="margin:6px 0 0">He trimmed his list and you did not make the cut. ${esc(e)}</p></div>`;
  const o1=pushOdds(p,0),o2=pushOdds(p,1),c=pushCash(p),fund=typeof budget==='function'?budget().left:0;
  return `<div class="card lpc"><div class="lab L">Locked out · ${RSTG[cl(p.sg,0,4)]}</div><p style="margin:6px 0 0">He cut you from his list.${lead?` ${tn(lead.id)} lead at ${pct(lead.v,p)}%, you are at ${pct(p.ui,p)}%.`:''} One late push per stage: if it lands you are back on his list${p.cm!=null?' and can try to flip him':', bumping the last school'}.</p>
  <div class="rpas c2 lpb"><button class="rpa" data-a="rpush" data-v="${p.i}:0" ${S.hrs<PUSH_H?'disabled':''} aria-label="Late push, ${o1} percent"><b>${o1}%</b><span>Late push · ${PUSH_H}h</span></button><button class="rpa" data-a="rpush" data-v="${p.i}:1" ${S.hrs<PUSH_H||fund<c?'disabled':''} aria-label="All-in push, ${o2} percent"><b>${o2}%</b><span>All-in · ${PUSH_H}h + ${c} fund</span></button></div>
  <p class="mu sm" style="margin:8px 0 0">Odds drop at each stage (top 5, top 3, a verbal elsewhere) and with the gap to the leader. Fit, prestige and his dealbreaker count too.${S.hrs<PUSH_H?' Not enough hours left this week.':''}</p></div>`}
const pushTag=p=>p.lo&&!p.sn&&!pushWhy(p)?`<i class="mk y">Push ${pushOdds(p,0)}%</i>`:'';
const RECSS=`.rpas.c4{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.rpas.c4 .rpa b{font-size:18px}.rpas.c2{grid-template-columns:repeat(2,minmax(0,1fr))}
.lpc p{line-height:1.35}.lpb .rpa b{font-size:28px;color:var(--gold)}.lpb .rpa:disabled b{color:var(--mu)}
.mot.db span{line-height:1.15}.mot.db.near{border-color:var(--gold)}.dbs{display:block;margin-top:3px;font:600 13px/1.2 var(--b,inherit);text-transform:none;letter-spacing:0}.dbs.Gd{color:var(--gold)}.dbs.L{color:var(--loss)}.dbs.W{color:var(--win)}
.mot.db{padding-top:7px;padding-bottom:7px}
.dbws{margin-top:4px}.dbw{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:44px;padding:4px 12px;margin-bottom:6px;border-radius:10px;background:var(--pn);border:1px dashed var(--ln2)}
.dbw b{font:800 18px/1 var(--d);color:var(--gold)}.dbw span{font-size:14px;line-height:1.2}.dbw em{font:800 13px/1 var(--d);font-style:normal;text-transform:uppercase;color:var(--mu)}.dbw.on{border-style:solid;border-color:var(--win)}.dbw.on em{color:var(--win)}
.dbp{margin-top:4px;min-height:48px}
.dbh{display:block;width:100%;text-align:left;margin:10px 0 0;padding:9px 12px;min-height:44px;border-radius:12px;background:var(--pn);border:1px solid var(--gold);color:var(--ink)}.dbh.L{border-color:var(--loss)}
.dbh b{display:block;font:800 15px/1 var(--d);text-transform:uppercase;letter-spacing:.03em;color:var(--gold)}.dbh.L b{color:var(--loss)}.dbh span{display:block;margin-top:3px;font-size:13px;color:var(--mu)}
.ndc.kp{border-color:var(--ln2);background:var(--pn2);color:var(--ink)}.ndc.kp.on{background:var(--tc);border-color:var(--tc2);color:var(--tct)}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=RECSS;document.head.appendChild(st)}

onUpgrade(S=>{if(!S.pool)return;for(const p of S.pool){p.dbo??=0;p.lp??=-1;p.cp??=0}
  // a class already under way gets its specialists now (once: the count is the guard)
  const W=S.rw;if(W&&S.T&&S.T.length&&S.ph!=='off'&&!(W.os&&W.os.done)&&typeof mkProspect==='function'){const want=Math.round(S.T.length*.2);
    for(const pos of ['K','P']){let n=S.pool.filter(p=>p.p===pos&&!p.tp).length;for(;n<want;n++){const x=R(),st=x<.03?4:x<.25?3:x<.7?2:1;const q=mkProspect(st,pos,ri(0,REG.length-1));q.dbo=0;q.lp=-1;q.cp=0;S.pool.push(q)}}}});
