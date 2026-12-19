/* ---------- the school economy: living ratings, the classroom, investments, revenue, campaign, endowment ----------
   Ratings. gradeNum (12-grades.js) reads t.acaN, t.camp, t.trad and t.atm before its fallback formulas. They are
   written here once (onUpgrade), seeded to exactly the value the formula gave, so nothing changes on load
   (t.atm is the base only: the stadium and rivalry gradeMods still add on top). At each rollover (endSeason, run first)
   every school drifts a little toward a target: CPU schools from prestige and conference money with a seeded wobble
   (rtH, never Math.random), the user's school from what was done (school investments, classroom score, president
   favor, a finished campaign, sellouts, winning). Moves are capped (2 a season for academics/campus, 3 for tradition
   and crowd), so teamPrestige/schoolBudget stay steady. t.sS = [academics seed, campus seed, prestige seed].
   Pro pipeline: t.proD, a decaying memory of players actually drafted (97g-draft S.dr.h) above the league average,
   added to the pro grade (gradeMods.pro).
   Classroom score (team academic progress, par 70, 4-season rolling average): players' student ratings (p.sm, lazy
   from a hash; academics-motivated recruits arrive at 4-5), academic support level, study hall, graduating seniors,
   minus transfers out and suspensions, plus faculty favor. Consequences are gentle and announced a season ahead:
   under 60 a warning; a second season favor hits and a president demand with a choice; a third costs a scholarship
   and two recruiting hours a week for a season. 80+ is the honor roll (capital, president favor, a small grant).
   The first season after a save loads gives warnings only.
   Investments: academic support, campus life, fan experience, levels 0-3 at 15/30/45 a year (spendBudget 'inv' at
   the season start). The grade eases toward the level's target, and slides back if the level is cut.
   Revenue lines (user): gate per home game (attendance), TV money (ranked, night, rivalry, postseason), the conference
   share at the season start, merchandise (brand) and alumni giving (academics + classroom score) at season end.
   The yearly allocation is trimmed (SC_TRIM) so an average school's total income stays level.
   Capital campaign (pick one in the offseason), endowment (5% a year), NIL collective split, donors with strings
   (POL_DEM.dstr through the one demand slot, default decline), auto-manage ("Let the AD handle it").
   State: S.sc {y0,cs:{h:[{y,v}],b,pen,dq,sus,lw},sh,inv,paid,cmp,cmpH,end:{bal,chair},col:{pct,bal,sp},don,dl,auto,
          snap:{y,b,a},why:{k:[{tx,d}]},rv,ry,drY,s0,sch:{schoolId:{...}},log,dw}
   Per-school money state (inv, cmp, end, col, cs, sh) moves to S.sc.sch[old] on a job change and comes back. */
const SC_TRIM=.38,SC_GATE=.045;
const SC_CF={6:18,7:18,8:12,9:12,10:8,11:6,12:6,13:5,14:5,15:5,16:10}; // conference share a season; the old invented conferences get 10
const SC_CFM={6:2,7:2,8:1,9:1,10:0,11:0,12:0,13:-1,14:-1,15:-1,16:0};  // conference money nudges CPU academic/campus targets
const SC_INV={aca:{n:'Academic support',h:'Tutors, advisers and study space',g:'aca',t:[0,3,6,10]},
  camp:{n:'Campus life',h:'Student section, housing and events',g:'camp',t:[0,3,6,10]},
  fan:{n:'Fan experience',h:'Concessions, video board and tailgate lots',g:'atm',t:[0,2,4,7]}};
const SC_COST=[0,15,30,45];
budAlloc=id=>{const f=schoolBudget(id);return S&&S.sc?f-Math.round(f*SC_TRIM):f};
const SC_CMP={aca:{n:'Academic Center',h:'+8 Academics, for good',ph:'+4 Academics'},vil:{n:'Student Village',h:'+8 Campus life, for good',ph:'+4 Campus life'},
  stad:{n:'Stadium Expansion',h:'Two stadium levels',ph:'One stadium level'},perf:{n:'Performance Center',h:'A weight room and a training level',ph:'One weight room level'}};
const SC_GOAL=240,SC_CY=3,SC_CHAIR=60;
Object.assign(FUND_IN,{gate:'Gate receipts',tv:'TV money',conf:'Conference share',merch:'Merchandise',alum:'Alumni giving',grant:'Academic grants',endi:'Endowment interest',endw:'Endowment withdrawals',don:'Donor pledges',camp:'Campaign'});
Object.assign(FUND_OUT,{inv:'School investments',camp:'Campaign gifts',endow:'Endowment deposits',chair:'Academic chair',claw:'Donor clawback'});
const scOn=()=>!!(S&&S.sc&&S.T&&S.coach);
const r1=x=>Math.round(x*10)/10;
const scMv=(v,t,cap)=>{const d=cl(t-v,-cap,cap),n=r1(v+d);return Math.abs(n-v)>cap?v+d:n};
const scH=(a,b)=>rtH(a,b);
const scLog=tx=>{const C=S.sc;C.log.unshift({y:S.yr,tx:String(tx)});if(C.log.length>24)C.log.length=24};
const scTrBase=t=>30+t.pr*.75,scAtBase=t=>34+t.pr*.62;
const scPaid=k=>{const C=S.sc;return C.paid&&C.paid.y===S.yr?Math.min(C.inv[k]|0,C.paid[k]|0):0};
const scRiv=()=>{const r=T(S.u).riv;return r!=null&&S.T[r]?r:null};
/* ----- the classroom ----- */
const scSm=p=>p.sm??(1+Math.floor(scH((p.i|0)*7+3,19)*5));
function csCalc(x){const C=S.sc,R0=S.ros||[],avg=R0.length?R0.reduce((a,p)=>a+scSm(p),0)/R0.length:3;x=x||{};
  const grads=x.grads??R0.filter(p=>p.y>=4).length,tro=x.tro??0,sus=C.cs.sus||0;
  const parts=[['Players\u2019 study habits',(avg-3)*6],['Academic support',(C.inv.aca|0)*3],['Study hall',C.sh?3:0],['Graduating seniors',cl((grads-10)*.4,-3,3)],
    ['Transfers out',-Math.min(8,Math.max(0,tro-2)*1.2)],['Suspensions',-Math.min(6,sus*2)],['Faculty favor',(polF('fac')-50)/10]].map(([n,d])=>[n,r1(d)]);
  return{v:Math.round(cl(70+parts.reduce((a,p)=>a+p[1],0),30,99)),parts,avg:r1(avg)}}
const csRoll=()=>{const h=(S.sc&&S.sc.cs.h)||[];return h.length?Math.round(h.slice(0,4).reduce((a,x)=>a+x.v,0)/Math.min(4,h.length)):csCalc().v};
const scPen=()=>{const p=S.sc&&S.sc.cs.pen;return p&&p.y===S.yr?p:null};
/* ----- the rollover: classroom, drift, consequences, revenue, donors, campaign, receipt ----- */
function scGradeV(id){const v={};for(const k of ['aca','camp','trad','atm','pro','fac','brand'])v[k]=gradeNum(id,k);return v}
function scEnd(o){if(!scOn())return;const C=S.sc;if(C.ry===S.yr)return;C.ry=S.yr;const u=S.u,me=T(u),rc=recs()[u],first=S.yr<=C.y0;
  // classroom score for the season
  for(const p of S.ros)if(p.sm==null&&p.rid!=null){const q=(S.pool||[]).find(x=>x.i===p.rid);if(q&&q.mo==='aca')p.sm=4+(scH(p.i|0,23)<.5?0:1)}
  const grads=(o.deps||[]).filter(d=>d.why==='Graduated').length,tro=(S._tro||[]).length,cs=csCalc({grads,tro});
  C.cs.h=[{y:S.yr,v:cs.v},...C.cs.h.filter(x=>x.y!==S.yr)].slice(0,4);C.cs.last=cs;const R=csRoll();
  // drift
  const b=scGradeV(u),why={},H=S.dr&&S.dr.h&&S.dr.h[0],dN=H&&H.y!==C.drY?H.c:null,avgD=DR_N*DR_RD/S.T.length;if(dN)C.drY=H.y;
  const home=S.sch.flat().filter(g=>g.h===u&&g.hs!=null&&!(typeof gdNeutral==='function'&&gdNeutral(g)));let sell=0,hw=0;for(const g of home){if(bstAttend(u,g).sell)sell++;if(winner(g)===u)hw++}
  const sellF=home.length?sell/home.length:0,wp=rc.w/Math.max(1,rc.w+rc.l),bowlW=(()=>{const ub=uBowl();return ub&&ub.hs!=null&&winner(ub)===u})();
  for(const t of S.T){const id=t.id,h=k=>scH(id*53+k,S.yr*11+7)-.5,[a0,c0,p0]=t.sS||[t.acaN,t.camp,t.pr];let aT,cT,mT=scAtBase(t);
    if(id===u){const ia=SC_INV.aca.t[scPaid('aca')],ic=SC_INV.camp.t[scPaid('camp')],if_=SC_INV.fan.t[scPaid('fan')],csd=cl((R-70)/3,-6,6),pf=cl((polF('pres')-50)/10,-3,3),wd=cl((wp-.5)*6,-3,3);
      aT=a0+ia+csd+pf+(t.acaB||0);cT=c0+ic+wd+(bowlW?1:0)+sellF*2+(t.campB||0);const hd=cl((hw-(home.length-hw))*.4,-2,2);mT+=if_+sellF*3+hd;
      why.aca=[['Academic support level '+scPaid('aca'),ia],['Classroom score '+R+' (par 70)',csd],['President favor '+Math.round(polF('pres')),pf],t.acaB?['Academic Center and chairs',t.acaB]:null];
      why.camp=[['Campus life level '+scPaid('camp'),ic],['Winning '+rc.w+'-'+rc.l,wd],bowlW?['Bowl win',1]:null,sell?[sell+' home sellout'+(sell>1?'s':''),sellF*2]:null,t.campB?['Student Village',t.campB]:null];
      why.atm=[['Prestige '+t.pr,0],['Fan experience level '+scPaid('fan'),if_],sell?[sell+' of '+home.length+' home games sold out',sellF*3]:null,['Home record '+hw+'-'+(home.length-hw),hd]];
      why.trad=[['Prestige '+t.pr+' sets where tradition heads',0]];}
    else{aT=a0+cl((t.pr-p0)*.15,-5,5)+(SC_CFM[t.cf]||0)+h(1)*2;cT=c0+cl((t.pr-p0)*.1,-4,4)+(SC_CFM[t.cf]||0)*.5+h(2)*2}
    t.acaN=cl(scMv(t.acaN,cl(aT,a0-15,a0+25),2),20,99);t.camp=cl(scMv(t.camp,cl(cT,c0-15,c0+25),2),20,99);
    t.trad=scMv(t.trad,scTrBase(t),3);t.atm=scMv(t.atm,mT,3);
    t.proD=r1((t.proD||0)*.75+(dN?cl(((dN[id]||0)-avgD)*.8,-2,5):0))}
  const a=scGradeV(u);why.pro=[[dN?'Players drafted last spring: '+(dN[u]||0)+' (league average '+avgD.toFixed(1)+')':'No new draft this year',0],['Older drafts fade a quarter a year',0]];
  C.snap={y:S.yr,b,a};C.why={};for(const k in why)C.why[k]=why[k].filter(Boolean).map(([tx,d])=>({tx,d:r1(d)}));
  // classroom consequences
  scClass(R,first);
  if(C.sh)polFavor('fac',2);if(scPaid('aca')>=2)polFavor('fac',3);
  // revenue: merchandise and alumni
  const br=gradeNum(u,'brand'),mer=Math.round((2+Math.max(0,br-50)/6)*(1+(rc.w-6)*.04));if(mer>0)fundAdd(mer,'Merchandise','merch');
  const al=Math.round(cl(2+(gradeNum(u,'aca')-60)/6+(R-70)/4+(C.end.chair?2:0),0,15));if(al>0)fundAdd(al,'Alumni giving','alum');
  scDonEnd(o);scCmpEnd(o);
  // the receipt
  const by=(S.bud&&S.bud.by)||{},s0=C.s0&&C.s0.y===S.yr?C.s0.v:((S.gh||[]).find(x=>x.y===S.yr-1&&x.sid===u)||{v:b}).v;
  const ch=['aca','camp','fac','atm','brand','trad','pro'].map(k=>({k,b:s0[k]??b[k],a:a[k]}));
  const bought=[];for(const k in SC_INV){const l=scPaid(k);if(l)bought.push(`${SC_INV[k].n} level ${l}: ${GRADES.find(g=>g.k===SC_INV[k].g).n} ${a[SC_INV[k].g]-b[SC_INV[k].g]>=0?'+':''}${a[SC_INV[k].g]-b[SC_INV[k].g]} this rollover`)}
  if(by.fac)bought.push(`Facility building: Facilities grade ${s0.fac??b.fac} \u2192 ${a.fac}`);
  if(C.cmp)bought.push(`${SC_CMP[C.cmp.k].n}: ${Math.round(C.cmp.got)} of ${C.cmp.goal} pledged`);
  if(C.end.bal)bought.push(`Endowment ${Math.round(C.end.bal)}: ${Math.round(C.end.bal*.05)} a year in interest`);
  if(C.sh)bought.push('Study hall all season: classroom score +3');
  C.rv={y:S.yr,sp:{inv:by.inv||0,fac:by.fac||0,camp:by.camp||0,endow:by.endow||0,chair:by.chair||0,staff:by.staff||0,equip:by.equip||0},ch,bought,cs:cs.v,R};
  if(C.auto)scAutoOff()}
function scClass(R,first){const C=S.sc,K=C.cs;
  if(R>=80){polFavor('pc',6);polFavor('pres',5);fundAdd(5,'Honor roll grant','grant');K.b=0;scLog(`Honor roll: classroom score ${R}. +6 capital, the president is pleased, +5 grant.`);news(`${tn(S.u)} make the academic honor roll (classroom score ${R}).`);return}
  if(R>=60){if(K.b)scLog(`Classroom score back to ${R}. The warnings are lifted.`);K.b=0;if(R<64)scLog(`Classroom score ${R}: close to the 60 line. Under 60 brings a warning.`);return}
  K.b=first?Math.min(1,K.b+1):K.b+1;
  if(K.b===1){scLog(`Warning: classroom score ${R} is under 60. If it stays there next season, the faculty and the president lose patience.`);news(`Faculty senate warns ${tn(S.u)} about grades (classroom score ${R}).`);return}
  if(K.b===2){polFavor('fac',-6);polFavor('pres',-4);K.dq=1;scLog(`Second season under 60 (${R}): faculty -6, president -4. The president wants a plan. A third season costs a scholarship and 2 recruiting hours a week.`);return}
  polFavor('fac',-3);polFavor('pres',-2);K.pen={y:S.yr+1,sch:1,hrs:2};scLog(`Third season under 60 (${R}): one fewer scholarship and 2 fewer recruiting hours a week in ${S.yr+1}.`);news(`${tn(S.u)} lose a scholarship over grades.`)}
POL_DEM.cls={w:'pres',mk:()=>({tx:`The president has seen two seasons of poor grades (classroom score ${csRoll()}). He wants a plan.`,o:['Study hall for the whole roster this season','Give up one scholarship this class'],df:0}),
  go:(d,i)=>{const C=S.sc;if(i===0){C.sh=1;C.shY=S.yr;polFavor('pres',6);polFavor('fac',6);return 'Study hall for everyone this season: practice XP -3%, classroom score +3. The president and faculty approve.'}
    C.cs.pen={y:S.yr,sch:1,hrs:0};polFavor('pres',2);return 'One fewer scholarship this class. The president accepts it.'}};
/* ----- donors with strings ----- */
function scCond(w,ease){const r=scRiv(),ex=Math.round(cl(6+(T(S.u).pr-62)/6,2.5,11.5));
  if(ease)return{k:'w',n:Math.max(5,ex-1),tx:`win ${Math.max(5,ex-1)} games`};
  if(w==='riv'&&r!=null&&!S.sch.flat().some(g=>g.rv&&hasU(g)&&g.hs!=null))return{k:'riv',tx:`beat ${T(r).n}`};if(w==='conf'&&T(S.u).cf!==CF_IND)return{k:'conf',tx:`win the ${cfn(T(S.u).cf)}`};
  if(w==='po')return{k:'po',tx:'make the playoff'};if(w==='stad'&&facLv('st')<FAC_MAX)return{k:'stad',tx:'add a stadium level',st:facLv('st')};
  return{k:'w',n:Math.min(12,ex+1),tx:`win ${Math.min(12,ex+1)} games`}}
POL_DEM.dstr={w:'bst',mk:()=>{const P=S.pol;if(!P.big||!P.big.length)return null;const i=P.big[0].f>=P.big[1]?.f?0:P.big.length>1?1:0,b=P.big[i],c=scCond(b.w),e=scCond(b.w,1),n=40+Math.floor(tR()*5)*5,m=Math.round(n*.6/5)*5;
    return{tx:`${b.n}, a big booster, pledges ${n} to the program fund now if you ${c.tx} this season. Miss it and he takes it back.`,o:[`Accept: +${n} now`,`Negotiate: +${m}, if you ${e.tx}`,'Decline politely'],df:2,bi:i,n,m,c,e}},
  go:(d,i)=>{const C=S.sc,b=S.pol.big[d.bi]||polBig();if(i===2){b.f=cl(b.f-4,0,100);return `You thank ${b.n} and decline. He is a little cool on you.`}
    const n=i===0?d.n:d.m,c=i===0?d.c:d.e;C.don={bi:d.bi,n,c,y:S.yr,nm:b.n};fundAdd(n,`Donor pledge: ${b.n}`,'don');b.f=cl(b.f+6,0,100);
    return `${b.n} gives ${n} now. You owe him: ${c.tx} this season.`}};
function scDonMet(c,o){if(!c)return false;if(c.k==='riv')return !!(S.ad&&S.ad.rv>0);if(c.k==='conf')return !!o.cc;if(c.k==='po')return (S.seed||[]).includes(S.u);
  if(c.k==='stad')return facLv('st')>(c.st|0);return (o.w|0)>=(c.n|0)}
function scDonEnd(o){const C=S.sc,d=C.don;if(!d||d.y!==S.yr)return;C.don=null;const b=S.pol.big[d.bi];
  if(scDonMet(d.c,o)){if(b)b.f=cl(b.f+8,0,100);polFavor('bst',3);scLog(`${d.nm}'s pledge is kept: you did it (${d.c.tx}).`);return}
  const take=Math.min(d.n,Math.max(0,Math.floor(S.pts||0)));if(take>0)spendBudget('claw',take);if(b)b.f=cl(b.f-(d.n>45?25:15),0,100);polFavor('bst',-6);
  scLog(`${d.nm} takes back ${take} of his ${d.n}: you did not ${d.c.tx}. His favor crashes.`);news(`Booster ${esc(d.nm)} pulls a pledge from ${tn(S.u)}.`)}
/* ----- capital campaign ----- */
const scCmpRun=()=>{const c=S.sc&&S.sc.cmp;return c&&!c.done?c:null};
function scCmpStart(k,auto){const C=S.sc;if(!SC_CMP[k])return 'No such project.';if(scCmpRun())return 'A campaign is already running.';if(!auto&&S.ph!=='off')return 'Campaigns start in the offseason.';
  const y1=S.ph==='off'?S.yr+1:S.yr;C.cmp={k,y1,end:y1+SC_CY-1,goal:SC_GOAL,got:0,log:[]};polFavor('brd',2);scLog(`${SC_CMP[k].n} campaign launched: ${SC_GOAL} to raise by the end of ${y1+SC_CY-1}.`);
  news(`${tn(S.u)} launch a capital campaign for a new ${SC_CMP[k].n.toLowerCase()}.`);return ''}
function scPledge(n,tx){const c=scCmpRun();if(!c||!(n>0))return 0;n=Math.round(n);c.got+=n;const e=c.log.find(x=>x.y===S.yr&&x.tx===tx);if(e)e.n+=n;else{c.log.unshift({y:S.yr,tx,n});if(c.log.length>12)c.log.length=12}
  if(c.got>=c.goal)scCmpDone(1);return n}
function scCmpGive(n){const c=scCmpRun();if(!c)return 'No campaign is running.';n=Math.min(Math.round(n),c.goal-Math.round(c.got));if(!(n>0))return 'Nothing to give.';if(!spendBudget('camp',n))return 'Not enough in the program fund.';scPledge(n,'From the program fund');return ''}
function scDonorWk(){const c=scCmpRun(),C=S.sc,P=S.pol;if(!c)return 'No campaign is running.';if(S.live)return 'Not during a game.';if(!C.dw||C.dw.y!==S.yr)C.dw={y:S.yr,n:0};if(C.dw.n>=2)return 'Two donor weekends a season is the limit.';
  if(P.pc<10)return 'You need 10 political capital.';P.pc-=10;C.dw.n++;const n=Math.round(14+polF('bst')/5+scH(S.yr*3+C.dw.n,S.u+5)*6);scPledge(n,'Donor weekends');polLog(`Donor weekend: ${n} pledged to the campaign.`);return ''}
function scGiveLv(k,n,why){for(let i=0;i<n;i++){if(facLv(k)<FAC_MAX){S.bst.lv[k]=facLv(k)+1;facSync()}else facGift(why)}}
function scCmpDone(ok){const C=S.sc,c=C.cmp,t=T(S.u);if(!c||c.done)return;c.done=ok?1:-1;const half=!ok&&c.got>=c.goal/2,X=SC_CMP[c.k];
  if(ok||half){const f=ok?1:.5;if(c.k==='aca'){t.acaB=(t.acaB||0)+8*f;t.acaN=Math.min(99,r1(t.acaN+3*f))}else if(c.k==='vil'){t.campB=(t.campB||0)+8*f;t.camp=Math.min(99,r1(t.camp+3*f))}
    else if(c.k==='stad')scGiveLv('st',ok?2:1,'the campaign');else{scGiveLv('wr',1,'the campaign');if(ok)scGiveLv('tr',1,'the campaign')}}
  else if(c.got>0)fundAdd(Math.round(c.got*.5),'Campaign pledges (partial)','camp');
  if(ok){polFavor('brd',8);polFavor('pc',5);scLog(`${X.n} campaign done: ${Math.round(c.got)} raised. ${X.h}. The board is delighted.`);news(`${tn(S.u)} finish the ${X.n.toLowerCase()} campaign.`)}
  else{polFavor('brd',-8);scLog(`${X.n} campaign falls short: ${Math.round(c.got)} of ${c.goal}. ${half?X.ph+' with what came in.':'Half the pledges go to the program fund.'} The board is disappointed.`)}
  C.cmpH.unshift({k:c.k,y:S.yr,got:Math.round(c.got),goal:c.goal,ok:!!ok});if(C.cmpH.length>6)C.cmpH.length=6;C.cmp=null}
function scCmpEnd(o){const c=scCmpRun();if(!c)return;let n=0;if((o.rk||99)<=25)n+=10;if(o.cc)n+=15;if((S.seed||[]).includes(S.u))n+=10;const ub=uBowl();if(ub&&ub.hs!=null&&winner(ub)===S.u)n+=8;
  if(n)scPledge(n*(.7+polF('bst')/166),'Season results');if(scCmpRun()&&S.yr>=c.end)scCmpDone(0)}
/* ----- endowment and the academic chair ----- */
function scEndow(n){const C=S.sc;n=Math.round(n);if(!(n>0))return 'Nothing to put in.';if(S.live)return 'Not during a game.';if(!spendBudget('endow',n))return 'Not enough in the program fund.';C.end.bal+=n;scLog(`${n} locked in the endowment.`);return ''}
function scWithdraw(n){const C=S.sc,E=C.end;n=Math.min(Math.round(n),Math.floor(E.bal));if(!(n>0))return 'The endowment is empty.';if(S.live)return 'Not during a game.';
  const big=n>E.bal/2;E.bal-=n;const got=Math.round(n*.8);fundAdd(got,'Endowment withdrawal','endw');polFavor('pres',big?-10:-6);scLog(`Took ${n} out of the endowment: ${got} after the 20% penalty. The president frowns.`);return ''}
function scChair(){const C=S.sc;if(C.end.chair)return 'You already endowed a chair here.';if(S.live)return 'Not during a game.';if(!spendBudget('chair',SC_CHAIR))return `You need ${SC_CHAIR} in the program fund.`;
  C.end.chair=1;const t=T(S.u);t.acaB=(t.acaB||0)+2;polFavor('pres',6);polFavor('pc',5);polFavor('fac',4);scLog(`You endowed an academic chair: the president +6, capital +5, academics +2 over time.`);news(`${esc(S.coach.n)} endows an academic chair at ${tn(S.u)}.`);return ''}
/* ----- investments, study hall, collective, auto ----- */
function scInv(k,lv){const C=S.sc;if(!SC_INV[k])return 'No such line.';lv=cl(lv|0,0,3);if(S.live)return 'Not during a game.';
  if(!C.paid||C.paid.y!==S.yr)C.paid={y:S.yr,aca:0,camp:0,fan:0};const pd=C.paid[k]|0;
  if(lv>pd){const c=SC_COST[lv]-SC_COST[pd];if(!spendBudget('inv',c))return `Level ${lv} costs ${c} more this year.`;C.paid[k]=lv}
  C.inv[k]=lv;return ''}
function scStudy(on){const C=S.sc;if(!on&&C.shY===S.yr)return 'You promised the president study hall this season.';C.sh=on?1:0;return ''}
function scCol(p){const C=S.sc;C.col.pct=cl(Math.round((+p||0)/10)*10,0,50);return ''}
function scAutoSet(on){S.sc.auto=on?1:0;if(on)scAutoYear(1);return ''}
// the AD's choices: sensible, a little worse than a careful player, never accepts donor strings
function scAutoYear(now){const C=S.sc,R=csRoll(),pts=S.pts||0;
  const want={aca:R<62?2:R<70?1:0,camp:pts>=230?1:0,fan:pts>=280?1:0};for(const k in want)if((C.inv[k]|0)!==want[k]){if(now)scInv(k,want[k]);else C.inv[k]=want[k]}
  if(C.shY!==S.yr)C.sh=R<65?1:0;if(!C.col.pct)C.col.pct=20;if(!now&&S.pts>350)scEndow(Math.round(S.pts*.1/5)*5)}
function scAutoOff(){const C=S.sc;if(scCmpRun()||(C.cmpH[0]&&C.cmpH[0].y>=S.yr-1)||polF('brd')<45)return;const t=T(S.u);
  scCmpStart(t.acaN<65?'aca':t.camp<65?'vil':facLv('st')<FAC_MAX?'stad':'perf',1)}
function scDemPick(){const P=S.pol;if(P&&P.dem&&(P.dem.k==='dstr'||P.dem.k==='cls')&&S.sc.auto)polPick(P.dem.df,1)}
/* ----- forecast ----- */
function scForecast(){const C=S.sc,u=S.u,al=budAlloc(u),cf=SC_CF[S.lgv>=2?T(u).cf:tdCf(T(u).sk)]??10,ei=Math.round(C.end.bal*.05),inv=Object.keys(SC_INV).reduce((a,k)=>a+SC_COST[C.inv[k]|0],0),
  pay=typeof payAll==='function'&&S.staff&&typeof tbOn==='function'&&tbOn()?payAll():(typeof stfPayroll==='function'&&S.staff?stfPayroll():0),carry=fundCarry();
  return{al,cf,ei,inv,pay,carry,net:carry+al+cf+ei-inv-pay+(typeof tbAllow==='function'&&typeof tbOn==='function'&&tbOn()?tbAllow():0)}}
/* ----- hooks ----- */
(HOOKS.endSeason||(HOOKS.endSeason=[])).unshift(o=>{try{scEnd(o)}catch(e){if(typeof console!=='undefined')console.error('school',e)}}); // before the grade snapshot and the politics
(gradeMods.pro||(gradeMods.pro=[])).push(id=>S&&S.T&&S.T[id]?cl(S.T[id].proD||0,-3,6):0);
on('fundYear',b=>{if(!scOn()||!b||b.cfy===S.yr)return;b.cfy=S.yr;const C=S.sc,u=S.u;
  fundAdd(SC_CF[T(u).cf]??10,`Conference share (${cfs(T(u).cf)})`,'conf');if(C.end.bal>=1)fundAdd(Math.round(C.end.bal*.05),'Endowment interest','endi');
  if(C.auto)scAutoYear();const pd={y:S.yr,aca:0,camp:0,fan:0};const was=C.paid;C.paid=pd;
  for(const k in SC_INV){let l=C.inv[k]|0;while(l>0&&!spendBudget('inv',SC_COST[l]))l--;if(l<(C.inv[k]|0))scLog(`Not enough in the fund: ${SC_INV[k].n} drops to level ${l}.`);C.inv[k]=l;pd[k]=l}
  if(was&&was.y===S.yr)for(const k in SC_INV)pd[k]=Math.max(pd[k],was[k]|0)});
on('newSeason',()=>{if(!scOn())return;const C=S.sc;C.cs.sus=0;if(C.shY&&C.shY<S.yr)C.shY=0;C.s0={y:S.yr,v:scGradeV(S.u)};
  if(C.cs.dq&&S.pol&&!S.pol.dem){C.cs.dq=0;polDem('cls');scDemPick()}});
on('userGameDone',(gm,g,won)=>{if(!scOn())return;const u=S.u,op=oth(gm,u),C=S.sc;
  if(gm.h===u&&!(typeof gdNeutral==='function'&&gdNeutral(gm))){const a=bstAttend(u,gm),n=Math.round(a.n/1000*SC_GATE*(1+(gradeNum(u,'atm')-70)/200));if(n>0)fundAdd(n,'Gate receipts','gate')}
  let tv=0;if((S.rk[u]||99)<=25||(S.rk[op]||99)<=25)tv+=1.5;if(gm.ko===2)tv+=1;if(gm.rv)tv+=1;if(isPost())tv+=3;tv=Math.round(tv*(1+(gradeNum(u,'brand')-70)/150));if(tv>0)fundAdd(tv,'TV money','tv');
  if(scCmpRun())scPledge((won?4+((S.rk[op]||99)<=25?3:0)+(gm.rv?6:0):1)*(.7+polF('bst')/166),won?'Wins':'Loyal donors')});
let scHad=0; // a card was waiting when the round began: no new card this round (one decision a week at most)
(HOOKS.roundDone||(HOOKS.roundDone=[])).unshift(()=>{scHad=!!(S&&S.pol&&S.pol.dem)});
on('roundDone',()=>{if(!scOn()||S.ph!=='reg'||!S.pol||scHad)return;const C=S.sc,P=S.pol;
  if(C.cs.dq&&!P.dem){C.cs.dq=0;polDem('cls');scDemPick();return}
  if(P.dem||C.don||C.dl===S.yr||S.wk<2||S.wk>8||!P.big||!P.big.length)return;const wk=2+Math.floor(scH(S.u*13+1,S.yr)*4);if(S.wk<wk)return;C.dl=S.yr;
  if(scH(S.u*17+3,S.yr*5)<.75){polDem('dstr');scDemPick()}});
// booster gifts: ratings above what prestige alone gives mean more giving; a running campaign takes a cut; the collective share
const bstMulSc=bstMul;
bstMul=()=>{let m=bstMulSc();if(!scOn())return m;const t=T(S.u);m*=cl(1+((t.trad-scTrBase(t))+(t.atm-scAtBase(t)))/60,.85,1.25);if(scCmpRun())m*=.85;return m};
const bstEarnSc=bstEarn;
bstEarn=function(n,tx){if(!scOn()||!(n>0)||!S.sc.col.pct)return bstEarnSc(n,tx);const C=S.sc,f=C.col.pct/100,c=Math.round(n*bstMul()*f);C.col.bal+=c;C.col.in=(C.col.in&&C.col.in.y===S.yr?C.col.in:{y:S.yr,n:0});C.col.in.n+=c;return bstEarnSc(n*(1-f),tx)+0};
// NIL draws from the collective first, at a 15% discount
const spendBudgetSc=spendBudget;
spendBudget=function(kind,amt){if((kind==='nil'||kind==='recruitNil')&&scOn()&&amt>0){const C=S.sc,c=Math.ceil(amt*.85);if(C.col.bal>=c){C.col.bal-=c;C.col.sp+=c;return true}}return spendBudgetSc(kind,amt)};
// study hall: a small practice cost
const dvMSc=dvM;
dvM=function(p,k){const m=dvMSc(p,k);return k==='pr'&&S&&S.sc&&S.sc.sh&&S.ph!=='off'?m*.97:m};
// classroom penalty: one scholarship and a couple of recruiting hours, for one season
const openSpotsSc=openSpots;
openSpots=function(){const v=openSpotsSc(),p=scOn()?scPen():null;return p&&p.sch?Math.max(0,v-p.sch):v};
const coachBonusSc=coachBonus;
coachBonus=function(k){const v=coachBonusSc(k);if(k!=='recruitHours'||!S||!S.sc)return v;const p=scPen();return p&&p.hrs?v-p.hrs:v};
// suspensions count against the classroom
const suspendSc=suspend;
suspend=function(id){const p=S.ros.find(x=>x.i===+id),was=susOn(p),r=suspendSc(id);if(r&&p&&!was&&susOn(p)&&S.sc)S.sc.cs.sus=(S.sc.cs.sus||0)+1;return r};
// a job change: the money state stays with the school
const SC_KEEP=['inv','paid','cmp','cmpH','end','col','cs','sh','shY'];
const scFresh=()=>({inv:{aca:0,camp:0,fan:0},paid:{y:null,aca:0,camp:0,fan:0},cmp:null,cmpH:[],end:{bal:0,chair:0},col:{pct:0,bal:0,sp:0},cs:{h:[],b:0,pen:null,dq:0,sus:0},sh:0,shY:0});
on('jobChange',(old,id)=>{const C=S.sc;if(!C)return;const keep={};for(const k of SC_KEEP)keep[k]=C[k];C.sch[old]=JSON.parse(JSON.stringify(keep));const o=C.sch[id]||scFresh();for(const k of SC_KEEP)C[k]=JSON.parse(JSON.stringify(o[k]??scFresh()[k]));
  C.don=null;C.snap=null;C.why={};C.s0=null;scLog(`New school, new books: ${tn(id)}.`)});
onUpgrade(s=>{if(!s.T)return;for(const t of s.T){t.acaN??=36+(t.aca||3)*12;t.camp??=46+((t.id*37)%45);t.trad??=30+t.pr*.75;t.atm??=34+t.pr*.62;t.proD??=0;t.sS??=[t.acaN,t.camp,t.pr]}
  const C=s.sc??={},F=scFresh();C.y0??=s.yr;for(const k of SC_KEEP)C[k]??=F[k];const K=C.cs;K.h??=[];K.b??=0;K.pen??=null;K.dq??=0;K.sus??=0;
  C.inv.aca??=0;C.inv.camp??=0;C.inv.fan??=0;C.end.bal??=0;C.end.chair??=0;C.col.pct??=0;C.col.bal??=0;C.col.sp??=0;
  C.don??=null;C.dl??=null;C.auto??=0;C.snap??=null;C.why??={};C.rv??=null;C.ry??=null;C.drY??=null;C.s0??=null;C.sch??={};C.log??=[];C.dw??=null});
