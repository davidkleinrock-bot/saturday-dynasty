/* ---------- the full staff tree: position coaches and front office (Part B) ----------
   The head coach is you; the two coordinators stay in 16-staff.js (S.staff.oc/dc). Below them, eleven chairs:
     position coaches  qb, sk (RB/WR/TE), ol, dl, lb, db, st (special teams): each lifts development for his group
                       (dvM) and his group's game-day rating a little (a gameEdge GLE line), and has a recruiting tie
     front office      rc recruiting coordinator (hours, pitch, a region), sc strength & conditioning (growth,
                       injuries), gm player personnel (portal pitches, keeping players), nil NIL & collective director
                       (booster gifts, NIL savings)
   Every effect is measured from a 70 grade: u = (g-70)/25, so a 70 coach changes nothing, a 95 adds one unit and a
   45 takes one away. Old saves get a deterministic tree that averages exactly 70 with salary 4 each, and the school adds
   a Staff allowance of 4 a chair, so a hands-off player sees no swing. The two old program upgrades stay with the
   school: Recruiting staff (S.up.rec) is the recruiting coordinator's department and Strength & equipment (S.up.str)
   the strength coach's; their levels and effects are untouched, and you buy more on those cards.
   State: S.staff.tr {chairKey: person|null}, S.staff.pool {y,L:[person+{ch}]}, S.staff.tpaid (season paid),
          S.staff.tl [{y,tx}] staff moves, newest first (20 kept).
   person {n,g 40-99,sp specialty,sal,yrs contract seasons left,loy 0-100,amb 0-100,age,y0,rg region,src,fr school id,
           bk booster name,h 1 = hired by you}. Coordinators also get age, yrs, loy, amb (neutral defaults).
   Public API: STC, stc(k), tbU(k), tbPay(), tbCap(), payAll(), tbHire(i), tbFire(k), tbExt(k), tbProm(k,sd),
               tbCoFire(sd), tbCoExt(sd), tbPool(), tbFx() (measured effect lines), tbDef(u,k). */
const STC=[
  {k:'qb',n:'Quarterbacks coach',sh:'QB',grp:['QB'],sd:'o',gm:{pass:.25},h:'Quarterback growth and passing plays'},
  {k:'sk',n:'Skill positions coach',sh:'RB/WR/TE',grp:['RB','WR','TE'],sd:'o',gm:{run:.15,pass:.1},h:'Backs, receivers and tight ends'},
  {k:'ol',n:'Offensive line coach',sh:'OL',grp:['OL'],sd:'o',gm:{off:.2},h:'Line growth and every offensive snap'},
  {k:'dl',n:'Defensive line coach',sh:'DL',grp:['DL'],sd:'d',gm:{drun:.2,dpass:.05},h:'Line growth, stopping the run'},
  {k:'lb',n:'Linebackers coach',sh:'LB',grp:['LB'],sd:'d',gm:{drun:.12,dpass:.1},h:'Linebacker growth, run and pass defense'},
  {k:'db',n:'Defensive backs coach',sh:'DB',grp:['CB','S'],sd:'d',gm:{dpass:.25},h:'Corners and safeties, pass defense'},
  {k:'st',n:'Special teams coach',sh:'ST',grp:['K','P'],sd:'s',gm:{all:.1},h:'Kickers, punters and hidden yards'},
  {k:'rc',n:'Recruiting coordinator',sh:'RC',fo:1,h:'Recruiting hours, pitches and a region'},
  {k:'sc',n:'Strength & conditioning',sh:'S&C',fo:1,h:'Player growth and fewer injuries'},
  {k:'gm',n:'Player personnel director',sh:'GM',fo:1,h:'Transfer portal pitches and keeping players'},
  {k:'nil',n:'NIL & collective director',sh:'NIL',fo:1,h:'Booster gifts and NIL savings'}];
const stc=k=>STC.find(c=>c.k===k);
const ST_SP={ // specialties: m multiplies parts of the chair's effect
  dev:{n:'Developer',m:{dev:1.5,game:.6,tie:1}},call:{n:'Game-day',m:{dev:.6,game:1.5,tie:1}},rec:{n:'Recruiter',m:{dev:.8,game:.8,tie:2}},
  road:{n:'Road warrior',m:{hrs:1.5,pitch:.7,tie:1}},closer:{n:'Closer',m:{hrs:.7,pitch:1.5,tie:1}},
  grow:{n:'Builder',m:{grow:1.5,inj:.6}},care:{n:'Sports science',m:{grow:.6,inj:1.5}},
  portal:{n:'Portal scout',m:{ptl:1.5,keep:.6}},keep:{n:'Retention',m:{ptl:.6,keep:1.5}},
  donor:{n:'Donor whisperer',m:{don:1.5,deal:.6}},deal:{n:'Deal maker',m:{don:.6,deal:1.5}}};
const ST_SPS={pos:['dev','call','rec'],rc:['road','closer'],sc:['grow','care'],gm:['portal','keep'],nil:['donor','deal']};
const spsFor=k=>ST_SPS[k]||ST_SPS.pos;
const ST_SRC={def:'Holdover',asst:'Assistant elsewhere',up:'Up-and-comer',alum:'Former player',boost:'Booster pick',prom:'Promoted from within',int:'Interim'};
const ST_ALLOW=4,ST_G0=70,ST_EMPTY=55; // allowance per chair, the neutral grade, what an empty chair counts as
const tbSal=g=>Math.max(1,Math.round(4+(g-70)*.2+Math.max(0,g-80)*.15));
const tbUof=p=>cl(((p?p.g:ST_EMPTY)-ST_G0)/25,-1.2,1.2);
const tbM=(p,x)=>{const s=p&&ST_SP[p.sp];return (s&&s.m[x])||1};
const tbP=k=>(S&&S.staff&&S.staff.tr&&S.staff.tr[k])||null;
const tbU=k=>tbUof(tbP(k));
const tbOn=()=>!!(S&&S.staff&&S.staff.tr&&S.coach);
/* ----- a private random stream, so staff and politics never shift the game's own random sequence ----- */
let tbRs=1;
const tbSeed=salt=>{tbRs=(Math.imul((S.yr|0)*977+(S.u|0)*131+((S.wkey|0)&0xffff)*7+(salt|0),2654435761)^0x5bd1e995)>>>0||1};
const tR=()=>{tbRs=(tbRs+0x6D2B79F5)>>>0;let t=tbRs;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
const tRi=(a,b)=>Math.floor(a+tR()*(b-a+1)),tRf=(a,b)=>a+tR()*(b-a),tPick=a=>a[Math.floor(tR()*a.length)],
  tShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(tR()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* ----- people ----- */
function tbUsed(){const st=S.staff||{},u=new Set([S.coach&&S.coach.n]);for(const sd of['oc','dc'])if(st[sd])u.add(st[sd].n);
  for(const k in st.tr||{})if(st.tr[k])u.add(st.tr[k].n);for(const c of (st.pool&&st.pool.L)||[])u.add(c.n);return u}
function tbName(){const u=tbUsed(),C=S.cc2||{};for(const h of Object.values(C.hc||{}))u.add(h.n);for(let i=0;i<40;i++){const n=tPick(FN)+' '+tPick(LN);if(!u.has(n))return n}return tPick(FN)+' '+tPick(LN)}
const tbReg=()=>{const t=T(S.u);return ((t.rg??t.cf??0)%REG.length+REG.length)%REG.length};
// The tree an old save (or a new dynasty) starts with: no random numbers, grades centred exactly on 70.
function tbDef(u,k){const i=STC.findIndex(c=>c.k===k),h=x=>rtH(u*131+i*17+7,x),pos=!stc(k).fo,D=pos?[-3,-2,-1,0,1,2,3]:[-1,0,1,0];
  const j=pos?i:i-7,rot=Math.floor(rtH(u,99)*D.length),sps=spsFor(k),t=T(u);
  return{n:FN[(u*7+i*13+3)%FN.length]+' '+LN[(u*11+i*29+5)%LN.length],g:ST_G0,sp:sps[Math.floor(h(2)*sps.length)],sal:ST_ALLOW,
    yrs:1+Math.floor(h(3)*4),loy:45+Math.floor(h(4)*30),amb:25+Math.floor(h(5)*45),age:30+Math.floor(h(6)*28),y0:S.yr,rg:null,src:'def'}} // exactly average and no recruiting tie: a default staff changes nothing
// A candidate for chair k from one of the sources.
function tbMake(k,src){const sps=spsFor(k),me=T(S.u),p={n:tbName(),sp:tPick(sps),src,y0:S.yr+(S.ph==='off'?1:0),rg:tRi(0,REG.length-1),ch:k};
  if(src==='asst'){const L=S.T.filter(t=>t.id!==S.u&&Math.abs(t.pr-me.pr)<=14);const t=tPick(L.length?L:S.T.filter(t=>t.id!==S.u));p.fr=t.id;p.rg=((t.rg??t.cf??0)%REG.length+REG.length)%REG.length;
    p.g=cl(Math.round(62+tRf(0,1)*(t.pr-40)*.4+tRi(0,8)),58,92);p.age=tRi(32,56);p.loy=tRi(35,65);p.amb=tRi(40,80)}
  else if(src==='up'){p.g=tRi(55,67);p.age=tRi(25,31);p.loy=tRi(40,70);p.amb=tRi(70,95)}
  else if(src==='alum'){const A=((S.lgc&&S.lgc.al)||[]).filter(a=>a.t===S.u&&a.n&&!tbUsed().has(a.n)&&(S.yr-(a.y||S.yr))>=4);const a=A.length?tPick(A):null;if(a){p.n=a.n;p.al=a.p||''}
    p.g=tRi(58,76);p.age=a?cl(22+(S.yr-(a.y||S.yr)),26,60):tRi(28,45);p.loy=tRi(85,99);p.amb=tRi(20,55);p.rg=tbReg()}
  else{p.g=tRi(55,72);p.age=tRi(35,60);p.loy=tRi(55,80);p.amb=tRi(20,50);p.bk=typeof polBig==='function'?polBig().n:'a booster'}
  p.sal=tbSal(p.g)+(src==='up'?-1:src==='asst'?1:0);p.sal=Math.max(1,p.sal);p.yrs=src==='up'?2:3;return p}
function tbPool(){const st=S.staff,L=[];tbSeed(41);
  for(const c of STC){const n=c.fo?2:2;const srcs=tShuf(['asst','asst','up',c.fo?'asst':'alum']).slice(0,n);for(const s of srcs)L.push(tbMake(c.k,s))}
  for(const c of tShuf(STC.filter(c=>!c.fo)).slice(0,2))L.push(tbMake(c.k,'boost'));
  st.pool={y:S.yr,ph:S.ph==='off'?'off':'in',L};return st.pool}
/* ----- payroll and the one cap ----- */
const tbPay=()=>{const tr=(S.staff&&S.staff.tr)||{};let n=0;for(const k in tr)if(tr[k])n+=tr[k].sal||0;return n};
const tbAllow=()=>STC.length*ST_ALLOW;
const tbCapX=()=>(S.pol&&S.pol.capX)||0;
// The school's payroll cap for the whole staff: the coordinator cap from 16-staff, plus the staff allowance, plus raises won.
const tbCap=()=>Math.max(20,Math.round(schoolBudget(S.u)*.3))+tbAllow()+tbCapX();
const payAll=()=>stfPayroll()+tbPay();
// 16-staff's stfCap() asks this: what is left of the one cap for the two coordinators.
function stCapAdj(){return tbOn()?tbAllow()+tbCapX()-tbPay():0}
const tbLog=tx=>{const st=S.staff;(st.tl||(st.tl=[])).unshift({y:S.yr,tx});if(st.tl.length>20)st.tl.length=20};
const tbBuy=p=>Math.round((p.sal||0)*Math.max(0,(p.yrs||1)-1)*.5); // buyout: half his pay for the seasons after this one
const tbLive=()=>!!S.live;
/* ----- effects ----- */
// recruiting hours move with the staff, like abilities and coordinators
function tbHrs(fn){const h0=tbBonus('recruitHours'),r=fn(),d=Math.round(tbBonus('recruitHours')-h0);if(d&&S.hrs!=null)S.hrs=Math.max(0,S.hrs+d);return r}
function tbBonus(k){if(!tbOn())return 0;
  if(k==='recruitHours'){const p=tbP('rc');return Math.round(4*tbUof(p)*tbM(p,'hrs'))}
  if(k==='recruitPitch'){const p=tbP('rc');return .03*tbUof(p)*tbM(p,'pitch')}
  if(k==='growth'){const p=tbP('sc');return .04*tbUof(p)*tbM(p,'grow')}
  return 0}
const coachBonusT=coachBonus;
coachBonus=function(k){return coachBonusT(k)+tbBonus(k)};
const tbGrp=pos=>STC.find(c=>c.grp&&c.grp.includes(pos));
// development for a position group: practice, game and offseason XP (not trait odds)
function tbDev(pos){const c=tbGrp(pos);if(!c||!tbOn())return 1;const p=tbP(c.k);return 1+.06*tbUof(p)*tbM(p,'dev')}
const dvMT=dvM;
dvM=function(p,k){let m=dvMT(p,k);if(k!=='tr'&&p&&p.p&&tbOn())m*=tbDev(p.p);if(k==='pr'&&typeof polStudy==='function')m*=polStudy();return m};
// game day: the position groups' line, user's games only (GLE from 37-facilities.js)
function tbEdge(g,o,d,oc){if(!tbOn())return 0;const us=o===S.u,run=oc==='ri'||oc==='ro',pass=oc==='ps'||oc==='pd'||oc==='pa';let x=0;
  for(const c of STC){if(!c.gm)continue;const p=tbP(c.k),u=tbUof(p)*tbM(p,'game');if(!u)continue;const G=c.gm;
    if(G.all)x+=G.all*u*(us?1:-1);
    else if(us&&c.sd==='o')x+=u*((G.off||0)+(run?G.run||0:0)+(pass?G.pass||0:0));
    else if(!us&&c.sd==='d')x-=u*((run?G.drun||0:0)+(pass?G.dpass||0:0))}
  return x}
GLE.push((g,o,d,oc)=>tbEdge(g,o,d,oc));
// injuries: the strength coach on top of the training line
const facInjT=facInj;
facInj=function(){const p=tbOn()?tbP('sc'):null;return facInjT()*(p?1-.06*tbUof(p)*tbM(p,'inj'):1)};
// recruiting ties: a coach from a prospect's region makes your school feel closer to home
function tbTie(rg){if(!tbOn()||rg==null)return 0;let v=0;for(const c of STC){const p=tbP(c.k);if(!p||p.rg!==rg)continue;if(c.fo&&c.k!=='rc')continue;
    v+=(c.k==='rc'?5:3)*cl(p.g/ST_G0,.6,1.35)*tbM(p,'tie')}return Math.min(8,Math.round(v))}
(gradeMods.home||(gradeMods.home=[])).push((id,ctx)=>S&&id===S.u&&ctx&&ctx.rg!=null?tbTie(ctx.rg):0);
// player personnel: transfer pitches and keeping players
const rMultT=rMult;
rMult=function(p){const m=rMultT(p);if(!p||!p.tp||!tbOn())return m;const q=tbP('gm');return m*(1+.08*tbUof(q)*tbM(q,'ptl'))};
const ptlGainT=ptlGain;
ptlGain=function(p,k){const q=tbOn()?tbP('gm'):null;return ptlGainT(p,k)*(q?1+.08*tbUof(q)*tbM(q,'ptl'):1)};
const riskOfT=riskOf;
riskOf=function(p,tg){const r=riskOfT(p,tg);if(!tbOn()||!r||!r.v)return r;const q=tbP('gm'),u=tbUof(q)*tbM(q,'keep');if(Math.abs(u)<.05)return r;
  const v=Math.round(cl(r.v*(1-.12*u),1,80));if(v!==r.v)r.why.push(u>0?'Your personnel director keeps him in the loop':'Nobody in the front office checks on him');r.v=v;return r};
// NIL director: booster gifts (37b-fund's bstMul hook), and savings on every NIL deal
bstMul=()=>{let m=1;if(tbOn()){const q=tbP('nil');m*=1+.1*tbUof(q)*tbM(q,'don')}if(typeof polBstMul==='function')m*=polBstMul();return m};
const spendBudgetT=spendBudget;
spendBudget=function(kind,amt){const ok=spendBudgetT(kind,amt);if(ok&&(kind==='nil'||kind==='recruitNil')&&tbOn()){const q=tbP('nil'),u=tbUof(q)*tbM(q,'deal');
    const back=u>0?Math.round(amt*.1*u):0;if(back>0)fundAdd(back,FUND_IN.nilr,'nilr')}return ok};
// What the whole tree adds right now, as plain lines (also what the tests measure).
function tbFx(){const L=[],pc=v=>(v>=0?'+':'')+Math.round(v*1000)/10+'%',pt=v=>(v>=0?'+':'')+Math.round(v*100)/100;
  for(const c of STC){const p=tbP(c.k),u=tbUof(p);
    if(!c.fo){const dv=.06*u*tbM(p,'dev'),gm=c.gm,gu=u*tbM(p,'game'),gv=gm.all||gm.pass||gm.drun||gm.dpass||gm.off||gm.run||0;
      L.push({k:c.k,dev:dv,game:gu*gv,tx:`${c.sh}: ${pc(dv)} growth, ${pt(gu*gv)} game rating${gm.all?' on every snap':''}`})}
    else if(c.k==='rc')L.push({k:'rc',tx:`Recruiting: ${pt(tbBonus('recruitHours'))} hours a week, ${pc(tbBonus('recruitPitch'))} pitches`});
    else if(c.k==='sc')L.push({k:'sc',tx:`Strength: ${pc(tbBonus('growth'))} growth, ${pc(-.06*u*tbM(p,'inj'))} injuries`});
    else if(c.k==='gm')L.push({k:'gm',tx:`Personnel: ${pc(.08*u*tbM(p,'ptl'))} portal pitches, ${pc(-.12*u*tbM(p,'keep'))} transfer risk`});
    else L.push({k:'nil',tx:`NIL: ${pc(.1*u*tbM(p,'don'))} booster gifts, ${pc(Math.max(0,.1*u*tbM(p,'deal')))} back on NIL deals`})}
  return L}
/* ----- moves ----- */
const tbOpen=()=>!!S&&!S.live;
function tbHire(i){const st=S.staff,P=st.pool,c=P&&P.L[i];if(!c||!tbOpen())return 'Not now.';const cur=st.tr[c.ch],bo=cur?tbBuy(cur):0;
  if(payAll()-((cur||{}).sal||0)+c.sal>tbCap())return 'That hire does not fit under the payroll cap.';
  if(bo&&!spendBudget('buy',bo))return `Not enough in the fund for ${esc(cur.n)}'s buyout (${bo}).`;
  tbHrs(()=>{P.L.splice(i,1);const p={...c,h:1,y0:S.yr};delete p.ch;st.tr[c.ch]=p});
  const ch=stc(c.ch);tbLog(`Hired ${c.n} as ${ch.n.toLowerCase()}${cur?', replacing '+cur.n:''}`);news(`${tn(S.u)} hire ${esc(c.n)} as ${ch.n.toLowerCase()}.`);
  if(c.src==='boost'&&typeof polFavor==='function')polFavor('bst',8,`You hired ${c.n}, a booster's pick`);
  if(cur&&cur.src==='boost'&&typeof polFavor==='function')polFavor('bst',-6,`You let go of ${cur.n}, a booster's pick`);
  emit('staffMove','hire',c.ch);return ''}
function tbFire(k){const st=S.staff,p=st.tr[k];if(!p||!tbOpen())return 'Not now.';const bo=tbBuy(p);if(bo&&!spendBudget('buy',bo))return `Not enough in the fund for the buyout (${bo}).`;
  tbHrs(()=>{st.tr[k]=null});tbLog(`Let go of ${p.n} (${stc(k).n.toLowerCase()})${bo?', buyout '+bo:''}`);news(`${tn(S.u)} part ways with ${esc(p.n)}, ${stc(k).n.toLowerCase()}.`);
  if(p.src==='boost'&&typeof polFavor==='function')polFavor('bst',-8,`You fired ${p.n}, a booster's pick`);emit('staffMove','fire',k);return ''}
const tbExtCost=p=>Math.max(1,Math.round((p.sal||1)*.15));
function tbExt(k){const p=tbP(k);if(!p||!tbOpen())return 'Not now.';if((p.yrs||0)>2)return 'His deal still has years on it.';const r=tbExtCost(p);
  if(payAll()+r>tbCap())return 'A raise for him does not fit under the payroll cap.';p.sal+=r;p.yrs=(p.yrs||0)+3;p.loy=cl((p.loy||50)+12,0,100);
  tbLog(`Extended ${p.n} three seasons (+${r} a year)`);return ''}
// Promote a position coach into an open coordinator chair (same side; special teams can go either way).
const tbCoLvl=g=>cl(Math.round((g-52)/9),1,5);
function tbProm(k,sd){const st=S.staff,p=tbP(k),c=stc(k);if(!p||!tbOpen()||!c||c.fo)return 'Not now.';if(st[sd])return 'That chair is not open.';
  if(c.sd!=='s'&&c.sd!==sd[0])return 'He coaches the other side of the ball.';
  tbSeed(53);const lvl=tbCoLvl(p.g),sal=Math.max(p.sal+3,3+4*lvl);if(payAll()-p.sal+sal>tbCap())return 'His raise does not fit under the payroll cap.';
  const ar=p.sp==='dev'?'dev':p.sp==='rec'?'rec':'call';
  tbHrs(()=>stfHrs(()=>{st[sd]={n:p.n,ar,pk:tShuf(stfPerks(sd)).slice(0,2),lvl,xp:0,sal,y0:S.yr,age:p.age,yrs:3,loy:cl((p.loy||50)+10,0,100),amb:p.amb,h:1};st.tr[k]=null}));
  tbLog(`Promoted ${p.n} to ${STF_SD[sd].toLowerCase()}`);news(`${tn(S.u)} promote ${esc(p.n)} to ${STF_SD[sd].toLowerCase()}.`);emit('staffMove','prom',sd);return ''}
function tbCoFire(sd){const st=S.staff,c=st[sd];if(!c||!tbOpen())return 'Not now.';const bo=tbBuy({sal:c.sal,yrs:c.yrs??2});if(bo&&!spendBudget('buy',bo))return `Not enough in the fund for the buyout (${bo}).`;
  stfHrs(()=>{st[sd]=null});tbLog(`Let go of ${c.n} (${STF_SD[sd].toLowerCase()})${bo?', buyout '+bo:''}`);news(`${tn(S.u)} part ways with ${STF_SD[sd].toLowerCase()} ${esc(c.n)}.`);emit('staffMove','cofire',sd);return ''}
function tbCoExt(sd){tbCoFix();const c=S.staff[sd];if(!c||!tbOpen())return 'Not now.';if((c.yrs??2)>2)return 'His deal still has years on it.';const r=Math.max(1,Math.round(c.sal*.12));
  if(payAll()+r>tbCap())return 'A raise for him does not fit under the payroll cap.';c.sal+=r;c.yrs=(c.yrs??0)+3;c.loy=cl((c.loy??55)+12,0,100);tbLog(`Extended ${c.n} three seasons (+${r} a year)`);return ''}
/* ----- seasons: pay, careers, contracts, poaching, retirements ----- */
function tbIntern(k){const sps=spsFor(k),t=T(S.u);return{n:tbName(),g:tRi(66,72),sp:tPick(sps),sal:2,yrs:2,loy:tRi(55,75),amb:tRi(30,60),age:tRi(28,40),y0:S.yr,rg:null,src:'prom'}}
// Coordinators hired by 16-staff.js have no age, contract or loyalty yet: filled here, by game hooks only (never in the
// save upgrade, which must stay idempotent while a fresh hire waits for its first hook).
function tbCoFix(){const st=S&&S.staff;if(!st||!S.coach)return;for(const sd of['oc','dc']){const c=st[sd];if(!c)continue;
  let x=0;for(const ch of String(c.n||''))x=(x*31+ch.charCodeAt(0))|0;const h=i=>rtH(Math.abs(x)+(sd==='oc'?1:2),i);
  c.age??=36+Math.floor(h(1)*20);c.yrs??=1+Math.floor(h(2)*3);c.loy??=50+Math.floor(h(3)*25);c.amb??=40+Math.floor(h(4)*40)}}
for(const ev of['roundDone','newSeason','staffMove'])on(ev,()=>tbCoFix());
function tbCareer(o){tbCoFix();const st=S.staff;if(!tbOn())return;tbSeed(43);const won=o?o.w:0,gone=[];
  for(const c of STC){const p=st.tr[c.k];if(!p)continue;p.age=(p.age||40)+1;
    const dg=p.age<=31?tRi(1,3):p.age<=40?tRi(0,2):p.age<=52?tRi(-1,1):p.age<=60?tRi(-2,0):tRi(-3,0);p.g=cl(p.g+dg,40,99);p.yrs=(p.yrs||1)-1;
    // retirement
    if(p.age>=70||(p.age>=65&&tR()<.35)){gone.push([c.k,p,'retires']);continue}
    // a promotion elsewhere: ambitious, good, after a winning year; loyalty holds him
    const pp=cl(.03+(p.amb/100)*.18*cl((p.g-60)/20,0,1.5)+(won>=9?.04:0)-(p.loy/100)*.06,0,.35);
    if(p.g>=70&&tR()<pp){gone.push([c.k,p,'promo']);continue}}
  for(const [k,p,why] of gone){st.tr[k]=null;const c=stc(k);
    if(why==='retires'){tbLog(`${p.n} retired (${c.n.toLowerCase()})`);news(`${esc(p.n)}, ${tn(S.u)}'s ${c.n.toLowerCase()}, retires after a long career.`)}
    else{const L=S.T.filter(t=>t.id!==S.u&&t.pr>=T(S.u).pr-25);const t=tPick(L.length?L:S.T.filter(t=>t.id!==S.u));
      tbLog(`${p.n} left to be a coordinator at ${T(t.id).n}`);news(`${tn(t.id)} hire ${esc(p.n)}, ${tn(S.u)}'s ${c.n.toLowerCase()}, as a coordinator.`)}
    (st.gone2||(st.gone2=[])).push({k,n:p.n,why,y:S.yr})}
  for(const sd of['oc','dc']){const c=st[sd];if(c){c.age=(c.age||44)+1;if(c.yrs!=null)c.yrs=Math.max(0,c.yrs-1)}}}
// Contracts that ran out: a hands-off staff re-signs at the same pay. Empty chairs are filled from within.
function tbFill(){const st=S.staff;if(!tbOn())return;tbSeed(47);
  for(const c of STC){const p=st.tr[c.k];if(p&&(p.yrs||0)<=0){p.yrs=2;tbLog(`${p.n} re-signed for two seasons`)}
    if(!p)tbHrs(()=>{const q=tbIntern(c.k);st.tr[c.k]=q;tbLog(`${q.n} promoted from within (${c.n.toLowerCase()})`)})}
  for(const sd of['oc','dc']){const c=st[sd];if(c&&c.yrs!=null&&c.yrs<=0)c.yrs=2}}
on('fundYear',()=>{if(tbOn())fundAdd(tbAllow(),FUND_IN.staff,'staff')}); // the school funds a neutral staff
on('newSeason',()=>{const st=S.staff;if(!tbOn())return;tbFill();st.gone2=[];
  if(st.tpaid!==S.yr){st.tpaid=S.yr;const n=Math.min(tbPay(),Math.max(0,Math.round(S.pts||0)));if(n>0)spendBudget('pay',n)}
  if(!st.pool||st.pool.y!==S.yr)tbPool()});
let tbHooked=0;
function tbEnd(o){if(!tbOn())return;tbCareer(o);tbPool()}
onUpgrade(s=>{const st=s.staff;if(!st||!s.coach)return;const fresh=!s.sch||!s.sch.length;
  if(!st.tr){st.tr={};for(const c of STC)st.tr[c.k]=tbDef(s.u,c.k)}else for(const c of STC)if(st.tr[c.k]===undefined)st.tr[c.k]=tbDef(s.u,c.k);
  st.tl??=[];st.gone2??=[];st.tpaid??=s.yr; // an old save already paid this season's staff in its old budget: start paying next season
  if(!fresh&&!st.pool)tbPool();
  if(!tbHooked){tbHooked=1;on('endSeason',tbEnd)}});
on('jobChange',(old,id)=>{const st=S.staff;if(!st||!st.tr)return;for(const c of STC){const p=st.tr[c.k];if(!p||!p.h)st.tr[c.k]=tbDef(id,c.k)}tbPool()}); // your own hires follow you; holdovers stay
