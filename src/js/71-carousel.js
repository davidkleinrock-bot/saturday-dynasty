/* ---------- living coaching carousel (career2) ----------
   Every CPU school has a named head coach with tenure, age and record (S.cc2.hc[id]); your school is coached by you.
   endSeason: CPU coaches who badly miss expectations (two bad years, or one awful one; impatient ADs act sooner) are
   fired, old coaches retire. Vacancies (S.cc2.vac) are filled over three "days" on the carousel offseason step: up-and-
   coming head coaches from smaller schools move up (which opens their old job), coordinators get their first head job
   (your poached coordinators included). Your job offers come only from real vacancies and can fill while you wait.
   Late in the season (weeks 9-12) a bigger school whose coach is struggling may reach out if you are overachieving:
   Listen (security -3, they become a near-certain offer if they make a change) or Not interested (+1).
   State: S.cc2={hc:{id:{n,ten,age,w,l,lw,ll,dw,bad,ex,from}},vac:[{id,why,n,rec,st,by,from}],mv:[{y,tx}],int:[{id,y,st}],day,iy,hy}
   Public: ccName(id) (head coach of any school, you included), ccVacancies(), ccDay(), ccOffers(o)
   Events (for sim-ahead and stories): emit('jobOffer',{id,kind:'interest',wk}) in season, emit('jobOffer',{ids,fired,kind:'end'})
   at season end; emit('hotSeat',{id,cpu:1,n,rec}) for CPU coaches at week 8 (15-program.js emits {id,user:1,sec} for you);
   emit('coachMove',{k:'fire'|'retire'|'hire'|'leave',id,n}) for every move. */
const CC_DAYS=3;
const ccNm=()=>pick(FN)+' '+pick(LN);
function ccNew(id,from){return{n:ccNm(),ten:0,age:ri(36,57),w:0,l:0,lw:0,ll:0,dw:0,bad:0,ex:expW(id),from:from||''}}
const ccName=id=>id===S.u?S.coach.n:(S.cc2&&S.cc2.hc[id]?S.cc2.hc[id].n:(typeof coachName==='function'?coachName(id):'Coach'));
let ccY=null; // ccFinish runs after the year rolls over; its moves belong to the offseason just ended
function ccLog(tx,k,id,n){const C=S.cc2;C.mv.unshift({y:ccY??S.yr,tx,id,k});if(C.mv.length>90)C.mv.length=90;emit('coachMove',{k,id,n})}
const ccBig=id=>T(id).pr>=76||T(id).cf===T(S.u).cf;
function ccVacate(id,why,toId){const C=S.cc2,h=C.hc[id];if(!h||id===S.u)return null;const rec=h.lw+'-'+h.ll,v={id,why,n:h.n,rec,st:0,by:'',from:''};C.vac.push(v);delete C.hc[id];
  if(why==='fired'){ccLog(`${T(id).n} fire ${h.n} after a ${rec} season (${h.ten} yr${h.ten===1?'':'s'}).`,'fire',id,h.n);if(ccBig(id))news(`${tn(id)} fire head coach ${esc(h.n)} after a ${rec} season.`)}
  else if(why==='retired'){ccLog(`${h.n} retires after ${h.ten} seasons at ${T(id).n}.`,'retire',id,h.n);if(ccBig(id))news(`${esc(h.n)} retires after ${h.ten} seasons at ${tn(id)}.`)}
  else ccLog(`${h.n} leaves ${T(id).n} for ${T(toId).n}.`,'leave',id,h.n);
  return v}
// fill one vacancy with a CPU hire; returns the hire's description
function ccHire(v){const C=S.cc2,P=T(v.id).pr,u=S.u;
  const ups=S.T.filter(t=>t.id!==u&&t.id!==v.id&&C.hc[t.id]&&t.pr<=P-6&&C.hc[t.id].ten>=2&&(C.hc[t.id].dw||0)>=1.5).sort((a,b)=>C.hc[b.id].dw-C.hc[a.id].dw);
  let h,from;
  if(ups.length&&R()<(P>=84?.75:P>=70?.55:.35)){const o=ups[Math.floor(R()*Math.min(3,ups.length))],x=C.hc[o.id];from=`head coach at ${o.n}`;h={...x,ten:0,w:0,l:0,bad:0,from};ccVacate(o.id,'left',v.id)}
  else{const big=S.T.filter(t=>t.pr>=Math.min(P+2,90)&&t.id!==u&&t.id!==v.id),b=big.length?pick(big):null,fm=R()<.25?'former head coach':`${pick(['offensive','defensive'])} coordinator at ${b?b.n:'a top program'}`;h=ccNew(v.id,fm);from=fm}
  h.ex=expW(v.id);C.hc[v.id]=h;v.st=1;v.by=h.n;v.from=from;ccLog(`${T(v.id).n} hire ${h.n}, ${from}.`,'hire',v.id,h.n);if(ccBig(v.id))news(`${tn(v.id)} hire ${esc(h.n)}, ${esc(from)}.`);return h}
const ccVacancies=()=>S.cc2?S.cc2.vac.filter(v=>!v.st&&v.id!==S.u):[];
const ccExp=o=>cl(6+(o.prB-62)/6,2.5,11.5)-(typeof diffExp==='function'?diffExp():0);
// offers come from open jobs only; a fired coach always gets at least one
function ccOffers(o){const C=S.cc2,u=S.u,prB=o.prB??T(u).pr,c=S.coach,open=ccVacancies().map(v=>v.id),lis=C.int.filter(i=>i.y===S.yr&&i.st===1).map(i=>i.id).filter(id=>open.includes(id));
  const good=o.w-ccExp(o)>=1||o.cc||(S.seed||[]).includes(u)||o.champ===u;let L=[];
  const make=f=>{const c2=S.T.filter(t=>t.id!==u&&C.hc[t.id]&&f(t)).sort((a,b)=>(C.hc[a.id].dw||0)-(C.hc[b.id].dw||0))[0];if(!c2)return;ccVacate(c2.id,'fired');L.push(c2.id)};
  if(o.fired){L=open.filter(id=>T(id).pr<prB-2).sort((a,b)=>T(b).pr-T(a).pr).slice(0,3);if(!L.length)make(t=>t.pr<prB-4);if(!L.length)make(()=>true)}
  else{if(good){L=[...lis,...shuf(open.filter(id=>T(id).pr>=prB+2&&T(id).pr<=c.rep+40))];if(!L.length&&R()<.65)make(t=>t.pr>=prB+2&&t.pr<=c.rep+40&&(C.hc[t.id].dw||0)<1)}else L=lis}
  return [...new Set(L)].slice(0,3)}
function ccDay(){const C=S.cc2,o=S.off;if(!C||!o||(C.day||0)>=CC_DAYS-1)return 0;C.day=(C.day||0)+1;const p=[.4,.45,.6][C.day]||.5;let n=0;
  for(const v of ccVacancies()){const off=o.offers.includes(v.id);if(off&&o.fired&&o.offers.filter(id=>ccVacancies().some(x=>x.id===id)).length<=1)continue;
    if(R()<p*(off?.8:1)){ccHire(v);n++;if(off){o.offers=o.offers.filter(id=>id!==v.id);news(`${tn(v.id)} filled their opening while you waited.`)}}}
  return n}
function ccFinish(){const C=S.cc2;let g=0;ccY=S.yr-1;try{ccFinish2(C,g)}finally{ccY=null}}
function ccFinish2(C,g){while(ccVacancies().length&&g++<80)ccHire(ccVacancies()[0]);
  if(C.hc[S.u]){ccLog(`${C.hc[S.u].n} is out at ${T(S.u).n} as ${S.coach.n} takes over.`,'leave',S.u,C.hc[S.u].n);delete C.hc[S.u]}
  for(const t of S.T)if(t.id!==S.u&&!C.hc[t.id]){const h=ccNew(t.id,'new hire');C.hc[t.id]=h;if(!(S.coach.jobs||[]).includes(t.id)){h.ten=ri(1,8);continue}ccLog(`${t.n} hire ${h.n} to replace ${S.coach.n}.`,'hire',t.id,h.n);news(`${tn(t.id)} hire ${esc(h.n)} as head coach.`)}
  for(const t of S.T)if(C.hc[t.id])C.hc[t.id].ex=expW(t.id);C.vac=[];C.day=0;C.int=C.int.filter(i=>i.y>=S.yr-1)}
onUpgrade(s=>{if(!s.T)return;const prev=S;S=s;try{const C=s.cc2??={hc:{},vac:[],mv:[],int:[],day:0,iy:0,hy:0};C.hc??={};C.vac??=[];C.mv??=[];C.int??=[];C.day??=0;
  for(const t of s.T)if(t.id!==s.u&&!C.hc[t.id]&&!C.vac.some(v=>v.id===t.id&&!v.st)){const h=ccNew(t.id);if(typeof coachName==='function')h.n=coachName(t.id);h.ten=ri(1,10);h.age=ri(40,64);const ex=expW(t.id);h.w=Math.round(ex*h.ten);h.l=12*h.ten-h.w;h.lw=Math.round(ex);h.ll=12-h.lw;C.hc[t.id]=h}}finally{S=prev}});
/* ----- season hooks ----- */
on('roundDone',(ph)=>{const C=S.cc2;if(!C||ph!=='reg')return;const w=wkNo(S.wk),rc=recs(),u=S.u,gp=rc[u].w+rc[u].l;
  if(w===8&&C.hy!==S.yr){C.hy=S.yr;const L=S.T.filter(t=>t.id!==u&&C.hc[t.id]&&C.hc[t.id].ten>=2).map(t=>({t,d:rc[t.id].w-C.hc[t.id].ex*(rc[t.id].w+rc[t.id].l)/12})).sort((a,b)=>a.d-b.d).slice(0,2);
    for(const {t,d} of L)if(d<-1.5){const h=C.hc[t.id],r=rc[t.id].w+'-'+rc[t.id].l;news(`Hot seat: ${esc(h.n)} at ${tn(t.id)} (${r}).`);emit('hotSeat',{id:t.id,cpu:1,n:h.n,rec:r})}}
  if(w<9||w>12||C.iy===S.yr||!gp)return;const ex=expW(u)*gp/12,over=rc[u].w-ex>=1.5||(S.rk[u]<=12&&T(u).pr<84);if(!over||R()>.45)return;
  const L=S.T.filter(t=>t.id!==u&&C.hc[t.id]&&t.pr>=T(u).pr+4&&t.pr<=S.coach.rep+45&&rc[t.id].w-C.hc[t.id].ex*(rc[t.id].w+rc[t.id].l)/12<=-1).sort((a,b)=>b.pr-a.pr).slice(0,R()<.35?2:1);
  if(!L.length)return;C.iy=S.yr;for(const t of L){C.int.push({id:t.id,y:S.yr,st:0});news(`Word around the league: ${tn(t.id)} have reached out about ${esc(S.coach.n)}.`);emit('jobOffer',{id:t.id,kind:'interest',wk:w})}});
function ccInterest(id,yes){const C=S.cc2,x=C&&C.int.find(i=>i.id===id&&i.y===S.yr&&i.st===0);if(!x)return false;x.st=yes?1:-1;const c=S.coach;
  if(yes){c.sec=cl(c.sec-3,0,100);news(`${tn(S.u)}'s AD hears that ${esc(c.n)} took a call from ${tn(id)}.`)}else c.sec=cl(c.sec+1,0,100);return true}
on('endSeason',o=>{const C=S.cc2;if(!C||!o)return;const rc=recs(),u=S.u;C.vac=[];C.day=0;
  for(const t of S.T){if(t.id===u)continue;const h=C.hc[t.id]||(C.hc[t.id]=ccNew(t.id)),r=rc[t.id];h.w+=r.w;h.l+=r.l;h.lw=r.w;h.ll=r.l;h.ten++;h.age++;
    const dw=r.w-(h.ex??expW(t.id));h.dw=+dw.toFixed(1);h.bad=dw<=-1.5?(h.bad||0)+1:0;let pf=0;
    if(h.ten>=2){if(dw<=-4)pf=.7;else if(dw<=-2.5)pf=.3;if(h.bad>=2)pf+=.25;if(h.bad>=3)pf+=.3}else if(dw<=-5)pf=.2;
    pf*=[.7,1,1.35][t.adt??1];if(C.int.some(i=>i.id===t.id&&i.y===S.yr&&i.st===1))pf=Math.max(pf,dw<=0?.85:dw<1.5?.3:0); // they called you: a struggling coach is likely out
    if(R()<pf)ccVacate(t.id,'fired');else if(h.age>=67||(h.age>=62&&R()<.18))ccVacate(t.id,'retired')}
  // your poached coordinators: a head job at a smaller school if one is open, else a coordinator job at a bigger one
  const st=S.staff;if(st&&st.left)for(const l of st.left){const v=ccVacancies().filter(v=>T(v.id).pr<T(u).pr).sort((a,b)=>T(b.id).pr-T(a.id).pr)[0];
    if(v){const h=ccNew(v.id,`${l.k==='oc'?'offensive':'defensive'} coordinator at ${T(u).n}`);h.n=l.c.n;C.hc[v.id]=h;v.st=1;v.by=h.n;v.from=h.from;l.to=v.id;l.hc=1;st.tree=(st.tree||0)+1;
      ccLog(`${T(v.id).n} hire ${h.n}, ${h.from}.`,'hire',v.id,h.n);news(`Your ${l.k==='oc'?'offensive':'defensive'} coordinator ${esc(l.c.n)} leaves to become head coach at ${tn(v.id)}.`)}
    else{const big=S.T.filter(t=>t.id!==u&&t.pr>T(u).pr+2),b=big.length?pick(big):pick(S.T.filter(t=>t.id!==u));l.to=b.id;l.hc=0;news(`${tn(b.id)} hire away your ${l.k==='oc'?'offensive':'defensive'} coordinator ${esc(l.c.n)}.`)}}
  o.offers=ccOffers(o);o.ccF=!!o.fired;if(o.offers.length)emit('jobOffer',{ids:o.offers.slice(),fired:!!o.fired,kind:'end'})});
// signing day can change whether you were fired (15-program.js classFinal); offers follow the real vacancies
on('classFinal',()=>{const o=S.off;if(!o||!S.cc2||o.ccF===!!o.fired)return;o.ccF=!!o.fired;o.offers=ccOffers(o);if(o.offers.length)emit('jobOffer',{ids:o.offers.slice(),fired:!!o.fired,kind:'end'})});
on('newSeason',()=>{if(S.cc2)ccFinish()});
if(typeof document==='undefined')globalThis.__CC={ccName,ccVacancies,ccDay,ccOffers,ccInterest,ccFinish};
