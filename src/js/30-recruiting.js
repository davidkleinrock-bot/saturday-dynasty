/* ---------- recruiting: model ----------
   Console-style weekly recruiting. Each prospect keeps a list of schools (user influence p.ui, CPU influence p.ci[id]).
   The list narrows on a schedule (Open -> Top 5 -> Top 3), the leader can take a Verbal, a Top 3 rival can flip it,
   it hardens into a Hard commit, and everyone left signs at Early (end of the regular season) or National Signing Day.
   Stage p.stg: 0 Open, 1 Top 5, 2 Top 3, 3 Verbal, 4 Hard commit, 5 Signed. p.lo=1: you are locked out for good. */
const STG=['Open','Top 5','Top 3','Verbal','Hard commit','Signed'];
const RBOARD=35,RCAP=50;
/* Motivations = school grades (1..5, shown F..A). Later modules can plug in real grades by replacing RG[k]=(id,p)=>1..5. */
const RMOT={win:'Contender',brand:'Brand exposure',pro:'Pro potential',pt:'Playing time',home:'Close to home',aca:'Academics',fac:'Facilities',coach:'Coach stability',conf:'Conference',trad:'Tradition',life:'Campus life',gday:'Gameday'};
const rhsh=(a,b)=>{let x=Math.imul((a|0)+1,374761393)+Math.imul((b|0)+7,668265263);x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)%1000/1000};
/* Home recruiting region of a team (the league module may add t.rg; older saves use the conference). */
const trg=id=>{if(typeof teamRg==='function')return teamRg(id);const t=T(id);return (((t.rg??t.cf)|0)%REG.length+REG.length)%REG.length};
const pstarT=id=>pstar(T(id).pr);
const RG={
  win:id=>{const r=S.rk[id]||99,n=S.T.length;return Math.max(r<=n*.125?5:r<=n*.3?4:r<=n*.6?3:r<=n*.8?2:1,pstarT(id)-1)},
  brand:id=>cl(pstarT(id)+((S.rk[id]||99)<=S.T.length*.1?1:0),1,5),
  pro:id=>id===S.u?cl(Math.round(((T(id).pr+S.coach.rep)/2-30)/12),1,5):cl(Math.round((T(id).pr-30)/13),1,5),
  pt:(id,p)=>{if(!p)return 3;if(id!==S.u)return 2+Math.floor(rhsh(id,POS.indexOf(p.p))*3.99);const n=S.ros.filter(x=>x.p===p.p&&x.y<4&&x.o>=p.o-3).length;return cl(5-Math.round(n*2/Math.max(1,START[p.p]||1)),1,5)},
  home:(id,p)=>p&&p.rg===trg(id)?5:2,
  aca:id=>cl(T(id).aca||3,1,5),
  fac:id=>cl(T(id).fac||3,1,5),
  coach:id=>id===S.u?cl(Math.round(S.coach.sec/20)+(S.coach.ten>=3?1:0),1,5):2+Math.floor(rhsh(id,91+S.yr)*3.99),
  conf:id=>{const c=T(id).cf,a=S.T.filter(t=>t.cf===c);return cl(pstar(a.reduce((s,t)=>s+t.pr,0)/a.length)+1,1,5)},
  trad:id=>cl(pstarT(id)-1+(S.champs||[]).filter(c=>c.id===id).length,1,5),
  life:id=>2+Math.floor(rhsh(id,3)*3.99),
  gday:id=>cl(Math.round((T(id).pr-40)/13+(T(id).fac||3)*.25),1,5)};
let RGC={k:'',m:{}};
/* School grade of team id on motivation k (1..5), cached per week for grades that do not depend on the prospect. */
function sgT(id,k,p){if(!RG[k])return 3;if(k==='pt'||k==='home')return RG[k](id,p);const key=S.yr+'.'+S.wkey;if(RGC.k!==key)RGC={k:key,m:{}};const c=id+k;return RGC.m[c]??(RGC.m[c]=RG[k](id,p))}
const sg=(k,p)=>sgT(S.u,k,p);
const LG=v=>'FDCBA'[cl(v,1,5)-1];
const th=p=>(50+p.st*22)*(p.tr?.7:1);
const dbOk=(p,id)=>!p.db||sgT(id,p.db[0],p)>=p.db[1];
/* ---- hours ---- */
function hrsBase(){return (1+cxFx("phone"))*[350,500,650,800,1000][pstarT(S.u)-1]*(1+.08*((S.up||{}).rec||0))}
/* Weekly budget: full in preseason, game prep eats most of it in-season, the postseason window is big again. */
function hrsWk(ph,wk){ph=ph??S.ph;wk=wk??S.wk;if(ph==='off')return 0;return Math.round(hrsBase()*(ph!=='reg'?.8:wk===0?1:.45)/5)*5}
const CON=[{n:'None',h:0,g:0},{n:'DM',h:10,g:7},{n:'Family',h:25,g:15},{n:'Send the house',h:50,g:28}];
const PIT=[{n:'No pitch',h:0},{n:'Soft sell',h:20},{n:'Hard sell',h:40}];
const planH=p=>CON[p.pc|0].h+(p.pp?PIT[p.pp].h:0);
const visCost=p=>[10,25,40][Math.min(2,Math.abs(p.rg-trg(S.u)))];
/* ---- NIL ($K) ---- */
const nilBudget=()=>[400,700,1100,1700,2600][pstarT(S.u)-1];
const nilAmt=p=>Math.round((p.nx||0)*(p.nr||0));
const nilUsed=()=>S.pool.reduce((s,p)=>s+((p.nr&&!p.lo&&(p.cm==null||p.cm===S.u))?nilAmt(p):0),0);
const nilLeft=()=>Math.max(0,(S.rcx?S.rcx.nb:nilBudget())-nilUsed());
const money=k=>k>=1000?'$'+(k/1000).toFixed(k>=10000?0:1).replace(/\.0$/,'')+'M':'$'+Math.round(k)+'K';
const nilM=p=>{const r=p.nr||0;return 1+(r-1)*(r<1?.3:.15)*(p.tr?1.5:1)};
/* ---- affinity: how much a school's effort is worth to this prospect ---- */
function aff(p,id){if(!dbOk(p,id))return 0;let x=0;(p.mo||[]).forEach((k,i)=>x+=[.5,.3,.2][i]*(sgT(id,k,p)-3));
  return (1+.15*x)*(id===S.u?(p.fit||1):.85+rhsh(id,p.i)*.3)*cl(1-(p.st-pstarT(id))*.1,.6,1.15)*(p.rg===trg(id)?1.1:1)}
function rMult(p){return aff(p,S.u)*(p.of?1.15:1)*nilM(p)}
/* ---- prospects ---- */
const ARCH={QB:['Pocket passer','Dual threat','Field general','Scrambler'],RB:['Power back','Elusive back','Receiving back'],WR:['Deep threat','Route runner','Physical'],TE:['Blocker','Vertical threat','Possession'],OL:['Pass protector','Road grader','Agile'],DL:['Edge rusher','Run stopper','Power rusher'],LB:['Run stopper','Coverage','Lurker'],CB:['Man cover','Zone','Press'],S:['Zone','Box','Hybrid'],K:['Power','Accurate'],P:['Power','Accurate']};
const HW={QB:[73,76,205,225],RB:[68,72,195,220],WR:[70,76,180,205],TE:[75,78,235,255],OL:[75,79,290,325],DL:[74,78,260,300],LB:[72,75,220,240],CB:[69,73,180,195],S:[70,74,195,210],K:[70,74,180,200],P:[72,76,190,210]};
const TWA='Oak Cedar Pine Elm Ash Maple Willow Red Clear Stone Mill Fair Green Spring River Lake Glen Brook Rock Iron Silver Copper Hazel Laurel Sandy Cotton Bramble Fox Hollow Marsh'.split(' ');
const TWB='ville|ton|field|wood|dale|brook|ford|port|burg| Springs| Hollow| City| Grove| Creek| Falls| Valley| Ridge| Point| Crossing| Bluff'.split('|');
const STR=[['southeast',['GA','FL','AL','SC','NC','TN','MS']],['southwest',['TX','AZ','NM','OK']],['northeast',['NY','PA','MA','NJ','CT','ME','NH']],['new england',['MA','CT','ME','NH','VT','RI']],['northwest',['WA','OR','ID']],['mid-atlantic',['VA','MD','DE','NJ','PA','WV']],['atlantic',['VA','MD','NC','SC','NJ']],['great lakes',['MI','OH','IN','IL','WI']],['midwest',['OH','MI','IN','IL','WI','IA','MN','MO']],['plains',['KS','NE','OK','SD','ND','IA']],['mountain',['CO','UT','ID','MT','WY','NV']],['rock',['CO','UT','MT','WY']],['pacific',['CA','OR','WA']],['texas',['TX']],['florida',['FL']],['california',['CA']],['gulf',['LA','MS','AL','TX']],['south',['GA','AL','LA','MS','TN','FL','SC','TX']],['east',['NY','PA','NJ','MA','VA','MD','CT','NC']],['west',['CA','AZ','OR','WA','CO','UT','NV']]];
function regStates(rg){const n=String(REG[rg]||'').toLowerCase();for(const [k,v] of STR)if(n.includes(k))return v;return [['NY','PA','NJ','VA'],['OH','MI','IL','IN'],['GA','AL','TX','FL'],['CA','AZ','OR','CO']][rg%4]}
const ftIn=h=>Math.floor(h/12)+"'"+(h%12)+'"';
function pickMot(st){const w={win:st*.7,brand:st*.6,pro:st*.7,gday:.6+st*.25,conf:.5+st*.2,pt:2,fac:1.4,trad:1.1,aca:.4+(5-st)*.6,coach:.4+(5-st)*.55,home:.6+(5-st)*.6,life:.9};const out=[];
  while(out.length<3){let tot=0;for(const k in w)if(!out.includes(k))tot+=w[k];let x=R()*tot;for(const k in w){if(out.includes(k))continue;x-=w[k];if(x<=0){out.push(k);break}}if(x>0)out.push(Object.keys(w).find(k=>!out.includes(k)))}return out}
/* Fill in every field the new system needs; keeps whatever a prospect already has (used for new prospects and v1 migration). */
function fillProspect(p){const hw=HW[p.p]||HW.LB;
  if(p.ar==null)p.ar=ri(0,(ARCH[p.p]||['Athlete']).length-1);
  if(p.h==null){p.h=ri(hw[0],hw[1]);p.w=ri(hw[2],hw[3])}
  if(p.tw==null){p.tw=pick(TWA)+pick(TWB);p.sa=pick(regStates(p.rg|0))}
  if(!Array.isArray(p.mo))p.mo=[];if(p.mo.length<3){const ex=pickMot(p.st).filter(k=>!p.mo.includes(k));while(p.mo.length<3&&ex.length)p.mo.push(ex.shift())}
  if(!p.db){const k=pick(p.mo);p.db=[k,p.st>=5?ri(3,4):p.st>=4?3:p.st>=3?ri(2,3):2]}
  if(p.nx==null)p.nx=Math.round([0,8,20,50,120,300][p.st]*rf(.7,1.3)*(p.tr?1.4:1));
  for(const k of ['nr','stg','pc','pp','ac','hw','ov','lo','mv','ui','b','of','v','sc'])if(p[k]==null)p[k]=0;
  if(p.ci==null)p.ci={};if(p.fit==null)p.fit=+rf(.75,1.25).toFixed(2);if(p.cm===undefined)p.cm=null;
  if(p.t5==null){p.t5=ri(2,8)+(p.st>=4?1:0);p.t3=p.t5+ri(2,5)}
  if(p.pk==null)p.pk=p.mo[0];return p}
function candidates(p,n,excl){const want=30+p.st*13;return S.T.filter(t=>t.id!==S.u&&t.id!==excl&&dbOk(p,t.id)).map(t=>({id:t.id,w:Math.exp(-Math.abs(t.pr-want)/11)*(trg(t.id)===p.rg?1.8:1)*R()})).sort((a,b)=>b.w-a.w).slice(0,n)}
function newProspect(o){const x=R(),st=o.st;const bust=.08+.03*(5-st),gem=.08+.04*(5-st);const dv=x<bust?0:x<1-gem?1:2;
  const p=fillProspect({i:++S.pid,f:pick(FN),l:pick(LN),p:o.p,st,o:o.o,est:cl(o.o+ri(-7,7),40,99),pt:cl(Math.round(o.o+(o.tr?ri(2,14):ri(8,24))+(dv-1)*5),o.o,99),dv,mo:pickMot(st),rg:o.rg,fit:+rf(.75,1.25).toFixed(2),ui:0,ci:{},b:0,of:0,v:0,vs:0,sc:0,pw:-1,cm:null,...(o.x||{})});
  /* dealbreaker must leave at least three CPU schools able to recruit him */
  while(p.db[1]>1&&S.T.filter(t=>t.id!==S.u&&dbOk(p,t.id)).length<3)p.db[1]--;
  for(const c of candidates(p,o.n??ri(5,8)))p.ci[c.id]=+rf(0,14).toFixed(1);S.pool.push(p);return p}
function genPool(){S.pool=[];const ps=[];for(const p of POS)for(let i=0;i<PW[p];i++)ps.push(p);RGC={k:'',m:{}};
  const n=Math.max(150,Math.round(S.T.length*4.5));
  for(let i=0;i<n;i++){const x=R(),st=x<.05?5:x<.2?4:x<.58?3:x<.88?2:1;newProspect({st,p:pick(ps),o:Math.round([0,46,53,59,66,73][st]+rf(0,7)),rg:ri(0,REG.length-1)})}
  S.pool.sort((a,b)=>b.st-a.st||b.est-a.est);
  S.rcx={n:0,hb:S.hrs||hrsWk(),nb:nilBudget(),esd:0,nsd:0,sm:{w:'Preseason',it:[]},out:[],crk:null}}
/* ---- helpers used across views ---- */
const leaving=()=>S.ros.filter(p=>p.y>=4).length;
const commits=()=>S.pool.filter(p=>p.cm===S.u&&p.fr!==S.u);
const portalOut=()=>S.pool.filter(p=>p.tr&&p.fr===S.u&&p.cm!==S.u).length;
const openSpots=()=>Math.max(0,56-(S.ros.length-leaving()));
const board=()=>S.pool.filter(p=>p.b);
const offersOut=()=>S.pool.filter(p=>p.of&&p.cm==null&&!p.lo).length;
const maxOffers=()=>Math.max(6,openSpots()-commits().length+8);
const pName=p=>esc(p.f+' '+p.l);
/* The prospect's list of schools, best first: [{id,v}] (the user is in it unless locked out or never engaged). */
function plist(p){const L=[];for(const id in p.ci)L.push({id:+id,v:p.ci[id]});if(!p.lo&&(p.ui>0||p.b||p.cm===S.u))L.push({id:S.u,v:p.ui});return L.sort((a,b)=>b.v-a.v)}
function rival(p){const L=plist(p).filter(x=>x.id!==S.u);return L.length?L[0]:{id:null,v:0}}
const myRank=p=>{if(p.lo)return 0;return plist(p).findIndex(x=>x.id===S.u)+1};
const infOf=(p,id)=>id===S.u?p.ui:(p.ci[id]||0);
const addInf=(p,id,g)=>{if(id===S.u)p.ui=Math.max(0,p.ui+g);else if(p.ci[id]!=null)p.ci[id]=Math.max(0,p.ci[id]+g)};
/* Kept for older callers: suggested pitch topics (his known motivations first). */
function pitches(p){return (p.mo||[]).slice(0,3)}
const SYN={QB:['WR','TE','OL'],WR:['QB'],TE:['QB'],RB:['OL'],OL:['QB','RB'],DL:['LB'],LB:['DL','S'],CB:['S'],S:['CB','LB']};
/* Visits are open at home games and bye weeks (any week your team is not on the road). */
const visitOpen=()=>{if(S.ph==='off')return false;const g=uGame();return !g||g.h===S.u};
const visitsBooked=()=>S.pool.filter(p=>p.ov).length;
function pitchGain0(p,k,hard){const ix=p.mo.indexOf(k),g=sg(k,p),w=[1,.75,.55][ix]||0;
  return hard?24*(ix>=0?w*(.45*g-.95):-.3)*rf(.6,1.4):12*(ix>=0?w*(.3+.2*g):.2)*rf(.8,1.2)}
function visitGain0(p,gm,vis){let base=14;if(gm&&gm.h===S.u&&gm.hs!=null){const won=winner(gm)===S.u,op=oth(gm,S.u),st=1+(gm.rv?.4:0)+((S.rk[op]||99)<=25?.35:0)+(gm.c?.15:0)+(S.ph!=='reg'?.5:0);base=won?18*st:8-10*(st-1)}
  let sy=1;for(const q of vis)if(q!==p){if(q.p===p.p)sy*=.85;else if((SYN[p.p]||[]).includes(q.p))sy*=1.15}
  return base*(base>0?sy:1)*(1+.1*(sg('gday',p)-3)+.05*(sg('fac',p)-3))*rMult(p)}
/* ---- the week ---- */
function summ(k,tx){const it=S.rcx.sm.it;if(it.length<16)it.push([k,tx])}
/* Apply this week's effort: visits, your weekly plans, and every CPU school's recruiting. */
function weekEffects(){const gm=roundGames().find(g=>hasU(g)&&g.hs!=null),vis=S.pool.filter(p=>p.ov&&!p.lo);let vn=0,vg=0;
  for(const p of vis){const g=visitGain(p,gm,vis);p.ui=Math.max(0,p.ui+g);p.v=1;vn++;vg+=g/th(p)}
  if(vn){const won=gm&&gm.h===S.u?winner(gm)===S.u:null;summ(won===false?'dn':'up',`${vn} official visit${vn>1?'s':''}${won==null?' on a quiet campus week':won?' saw a home win':' saw a home loss'}: interest ${vg>=0?'+':''}${Math.round(vg/vn*100)}% each.`)}
  for(const p of S.pool){if(p.cm!=null&&p.stg>=5)continue;
    if(p.b&&p.ac&&!p.lo){const m=rMult(p);let g=CON[p.pc|0].g*rf(.85,1.15)*m;if(p.pp&&p.stg>=1)g+=pitchGain(p,p.pk,p.pp===2)*m;p.ui=Math.max(0,p.ui+g)}
    for(const id in p.ci){const t=+id;let g=rf(.6,1.4)*(3+T(t).pr/12)*[.6,.9,1.1,1,1][p.stg]*aff(p,t);if(R()<.06)g+=th(p)*.12*aff(p,t);if(p.cm!=null)g*=p.cm===t?.5:p.stg===3?1:.3;p.ci[id]=+(p.ci[id]+g).toFixed(1)}}}
function cutTo(p,N){const L=plist(p),keep=new Set(L.slice(0,N).map(x=>x.id));if(p.cm!=null)keep.add(p.cm);
  for(const id in p.ci)if(!keep.has(+id))delete p.ci[id];
  if(!p.lo&&!keep.has(S.u)){p.lo=1;if(p.b){summ('lo',`${pName(p)} cut his list to ${N}. You are locked out.`);p.pc=p.pp=0}}}
/* Funnel: cuts on schedule, verbals, flips, hard commits and dealbreaker decommits. */
function funnel(){const n=S.rcx.n;
  for(const p of S.pool){if(p.stg>=5)continue;
    if(p.stg===0&&n>=p.t5){cutTo(p,5);p.stg=1}
    if(p.stg===1&&n>=p.t3){cutTo(p,3);p.stg=2}
    if(p.cm!=null&&!dbOk(p,p.cm)&&R()<.5){const was=p.cm;p.cm=null;p.stg=2;if(was===S.u){p.ui*=.6;summ('dc',`${pName(p)} decommitted: your ${RMOT[p.db[0]]} grade fell below his dealbreaker.`)}else{p.ci[was]=(p.ci[was]||0)*.6;if(p.b)summ('in',`${pName(p)} decommitted from ${tn(was)}.`)}continue}
    const L=plist(p).filter(x=>dbOk(p,x.id));
    if(p.cm==null&&p.stg>=2&&L.length){let top=L[0];if(top.id===S.u&&!p.of&&L[1]&&L[1].v>=th(p)*1.15)top=L[1];
      if(top.v>=th(p)&&(top.id!==S.u||p.of)){p.cm=top.id;p.stg=3;p.cw=n;
        if(top.id===S.u){summ('cm',`${'★'.repeat(p.st)} ${p.p} ${pName(p)} gave you his verbal!`);news(`${'★'.repeat(p.st)} ${p.p} ${pName(p)} commits to ${tn(S.u)}!`)}else if(p.b)summ('dn',`${pName(p)} committed to ${tn(top.id)}.`)}}
    else if(p.stg===3){const cv=infOf(p,p.cm),fl=L.find(x=>x.id!==p.cm&&x.v>cv*1.1);
      if(fl){const was=p.cm;p.cm=fl.id;p.cw=n;if(fl.id===S.u){summ('cm',`You flipped ${pName(p)} from ${tn(was)}!`);news(`${pName(p)} flips from ${tn(was)} to ${tn(S.u)}.`)}else if(was===S.u){summ('fl',`${tn(fl.id)} flipped your verbal ${pName(p)}.`);news(`${tn(fl.id)} flip ${pName(p)} away from ${tn(S.u)}.`)}}
      else{const sec=L.find(x=>x.id!==p.cm);if(n-p.cw>=3&&cv>=(sec?sec.v:0)*1.25){p.stg=4;if(p.cm===S.u)summ('cm',`${pName(p)} is now a hard commit.`)}}}}}
/* Every recruiting action that repeats ("set it and forget it") is re-funded from the new week's hours, board order. */
function refund(){S.hrs=S.rcx.hb;let paused=0;for(const p of S.pool){p.hw=0;p.ov=0;p.ac=0}
  const B=board().sort((a,b)=>(b.cm===S.u)-(a.cm===S.u)||b.stg-a.stg||b.st-a.st);
  for(const p of B){if(p.lo||p.stg>=5||(p.cm!=null&&p.cm!==S.u&&!plist(p).some(x=>x.id===S.u))){p.pc=p.pp=0;continue}const h=planH(p);if(!h)continue;if(h<=S.hrs){S.hrs-=h;p.hw=h;p.ac=1}else paused++}
  if(paused)summ('in',`${paused} weekly plan${paused>1?'s are':' is'} paused: not enough hours this week.`)}
function recruitWeek(){if(!S.rcx)return;const bd=board(),r0=new Map(bd.map(p=>[p.i,myRank(p)]));S.rcx.sm={w:S.ph==='reg'?'Week '+(S.wk+1):roundName(),it:[]};
  weekEffects();S.rcx.n++;funnel();
  for(const p of bd){const a=r0.get(p.i),b=myRank(p);p.mv=a&&b?Math.sign(a-b):0;if(p.cm==null&&a&&b&&a!==b&&!p.lo)summ(b<a?'up':'dn',`${pName(p)} moved you ${b<a?'up':'down'} to #${b} on his list.`)}
  const nextReg=S.ph==='reg'&&S.wk+1<S.sch.length;
  if(!nextReg&&!S.rcx.esd)earlySigning();
  S.rcx.hb=nextReg?hrsWk('reg',S.wk+1):hrsWk('po');refund();
  S.rcx.sm.it.sort((a,b)=>'cm up fl dc lo dn in'.indexOf(a[0])-'cm up fl dc lo dn in'.indexOf(b[0]))}
function earlySigning(){S.rcx.esd=1;let n=0;for(const p of S.pool)if(p.stg===3||p.stg===4){p.stg=5;if(p.cm===S.u)n++}
  summ('cm',`Early Signing Day: ${n} commit${n===1?'':'s'} signed with ${tn(S.u)}.`);news(`Early Signing Day: ${tn(S.u)} sign ${n} recruit${n===1?'':'s'}.`);
  if(typeof openPortal==='function')openPortal()}
/* National Signing Day (called by endSeason): resolve the last week, then everyone signs somewhere. */
function signingDay(){if(!S.rcx||S.rcx.nsd)return;S.rcx.sm={w:'National Signing Day',it:[]};weekEffects();S.rcx.n++;funnel();
  for(const p of S.pool){if(p.cm!=null){p.stg=5;continue}const L=plist(p).filter(x=>dbOk(p,x.id)&&x.v>0);
    for(const x of L){if(x.id===S.u){if(p.of&&p.ui>=th(p)*.6&&commits().length<openSpots()+4){p.cm=S.u;break}}else{p.cm=x.id;break}}
    if(p.cm==null&&!p.tr){const c=candidates(p,1,S.u)[0];if(c)p.cm=c.id}if(p.cm!=null)p.stg=5}
  S.rcx.out=[];for(const p of S.pool)if(p.tr&&p.fr===S.u&&p.cm!==S.u){const ix=S.ros.findIndex(x=>x.i===p.rid);if(ix>=0){S.ros.splice(ix,1);S.rcx.out.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:p.cm!=null?'Transferred to '+T(p.cm).n:'Left in the transfer portal'})}}
  S.rcx.nsd=1;S.rcx.crk=classRanks().slice(0,10);summ('cm',`National Signing Day: ${commits().length} signed with ${tn(S.u)}.`)}
/* Class rankings for every team: stars-weighted points of the best six signed or committed players, plus a depth bonus. */
const cpts=p=>[0,6,14,30,60,110][p.st]*(p.tr?.8:1);
function classRanks(){const m={};for(const t of S.T)m[t.id]={id:t.id,pts:0,n:0,a:[]};for(const p of S.pool)if(p.cm!=null&&m[p.cm]&&!(p.tr&&p.fr===p.cm)){const x=m[p.cm];x.a.push(cpts(p));x.n++}
  for(const x of Object.values(m)){x.a.sort((a,b)=>b-a);x.pts=x.a.reduce((s,v,i)=>s+(i<6?v:v*.2),0);delete x.a}
  return Object.values(m).sort((a,b)=>b.pts-a.pts||b.n-a.n).map((x,i)=>({...x,pts:Math.round(x.pts),rk:i+1}))}
const classRank=()=>{const c=classRanks();return (c.find(x=>x.id===S.u)||{rk:c.length}).rk};
const DTN=['Normal','Impact','Star','Elite'];
const dtOf=p=>{const g=p.pt-p.o;return g>=24?3:g>=18?2:g>=12?1:0};
/* Team needs: open spots per position after seniors leave, minus commits. */
function needs(){return POS.map(p=>({p,n:Math.max(0,NEED[p]-S.ros.filter(x=>x.p===p&&x.y<4).length-S.pool.filter(x=>x.cm===S.u&&x.p===p&&x.fr!==S.u).length)})).filter(x=>x.n)}
/* Short weekly summary for the recruit tab and the home screen. */
function recruitSummary(){const s=S.rcx&&S.rcx.sm;return s?{w:s.w,it:s.it.slice()}:{w:'',it:[]}}
on('endSeason',off=>{if(!S.rcx)return;const cm=commits();
  off.cls=cm.map(p=>({n:p.f+' '+p.l,p:p.p,st:p.st,o:p.o,dt:DTN[dtOf(p)],tr:p.tr?1:0}));const cr=classRanks();off.clsRank=(cr.find(x=>x.id===S.u)||{rk:off.clsRank}).rk;off.crk=cr.slice(0,10).map(x=>({id:x.id,pts:x.pts,n:x.n}));
  if(S.rcx.out&&S.rcx.out.length)off.deps=(off.deps||[]).concat(S.rcx.out)});
/* Save migration: v1 prospects {i,f,l,p,st,o,est,pt,dv,mo,rg,fit,ui,ci,b,of,v,vs,sc,pw,cm} are upgraded in place. */
MIG.push(s=>{if(!s||!Array.isArray(s.pool))return;const prev=S;S=s;try{
  const n=s.ph==='reg'?(s.wk|0):(s.sch||[]).length+1;
  for(const p of s.pool){if(p.stg!=null&&p.h!=null)continue;const v1=p.h==null;
    if(v1){p.sc=p.sc?3:0;if(p.vs){p.ov=1;p.vs=0}if(p.cm!=null){p.stg=s.ph==='reg'?4:5;if(p.cm===s.u)p.db=[p.mo&&p.mo[0]||'fac',1]}else{p.t5=ri(2,8)+(p.st>=4?1:0);p.t3=p.t5+ri(2,5);p.stg=s.ph!=='reg'?2:n>=p.t3?2:n>=p.t5?1:0}}
    fillProspect(p)}
  if(!s.rcx){const hb=s.ph==='off'?0:hrsWk();s.rcx={n,hb,nb:nilBudget(),esd:s.ph!=='reg'?1:0,nsd:s.ph==='off'?1:0,sm:{w:'',it:[]},out:[],crk:null};if(s.ph!=='off')s.hrs=hb}
  if(typeof s.hrs!=='number'||!(s.hrs>=0))s.hrs=0;
  let nb=0;for(const p of s.pool)if(p.b&&++nb>RBOARD)p.b=0}catch(e){if(typeof console!=='undefined')console.error('recruit migration',e)}finally{S=prev}});
Object.assign(TEST,{sgT,hrsWk,plist,myRank,board,classRanks,classRank,needs,recruitSummary,weekEffects,funnel,refund,planH,nilLeft,nilUsed,dtOf,genPool,fillProspect,visitOpen,RBOARD,RCAP,maxOffers,offersOut});
