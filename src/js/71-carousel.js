/* ---------- living coaching carousel (backlog #14) ----------
   State: S.cc2, created only by the onUpgrade below (safe on v1 saves at any phase).
     u    the school the user coached when we last looked (spots a job change)
     hc   {schoolId:{n,rep,y0,bad}}  CPU head coach: name, reputation 5-99, first season, bad years in a row
     fa   [{n,rep}]                  fired coaches looking for work
     pr0  {schoolId:prestige}        prestige when the season started (what the AD expected)
     log  [{y,t,o,n}]                coaching changes, newest first
     int  {y,s:[{id,st}]}            in-season interest in the user; st p=asking l=listening n=turned down x=lapsed
     bd   {y,d,j,of,hold,po,fo,done} the season-end board. d = day 0..CC_DAYS, j = jobs
          {id,w,o,or,rec,st,by,br,fr,fa,me,od,fd}: w f=fired p=coach was hired away u=user fired m=user left;
          st 1 = filled. of = the user's live offers (always open jobs), hold = one job kept for a fired user.
   Flow: roundDone (week 10+) may bring a call from a bigger school. endSeason fires CPU coaches and opens the
   board. Each "Next day" tap fills jobs, so an offer can be gone tomorrow. Whatever is still open fills when the
   next season starts, so every change reaches the news even if the board is never touched. */
const CC_DAYS=3;
const ccExp=pr=>cl(6+(pr-62)/6,2.5,11.5);
const ccRep0=t=>cl(Math.round(30+(t.pr-45)*.9+((t.id*37)%13)-6),15,92);
const ccJob=id=>{const b=S.cc2&&S.cc2.bd;return b?b.j.find(j=>j.id===id):null};
const ccBoard=()=>{const b=S.cc2&&S.cc2.bd;return b&&S.ph==='off'&&b.y===S.yr?b:null};
function ccNewName(){const C=S.cc2,used=new Set(Object.values(C.hc).map(h=>h.n).concat(C.fa.map(f=>f.n),[S.coach.n]));
  for(let i=0;i<40;i++){const n=pick(FN)+' '+pick(LN);if(!used.has(n))return n}return pick(FN)+' '+pick(LN)}
// A school's job comes open. CPU coaches who were fired join the free agents; a coach who was hired away does not.
function ccVacate(id,w,r){const C=S.cc2,bd=C.bd,me=w==='u'||w==='m',h=C.hc[id];
  const j={id,w,o:me?S.coach.n:h.n,or:me?S.coach.rep:h.rep,rec:r?r.w+'-'+r.l:'',st:0,by:null,br:0,fr:null,od:bd.d,fd:0};
  if(w==='f'){C.fa.push({n:h.n,rep:Math.max(5,h.rep-6)});if(C.fa.length>14)C.fa.shift()}
  bd.j.push(j);return j}
// Fill a job: raid a smaller school (which opens that job), bring back a fired coach, or promote a new name.
function ccHire(j,fin){const C=S.cc2,bd=C.bd,t=T(j.id),x=R();let h=null,how='';
  if(!fin&&bd.po<3&&x<.4){const on=new Set(bd.j.map(q=>q.id));
    const c=S.T.filter(s=>s.id!==S.u&&!on.has(s.id)&&s.pr<=t.pr-5&&C.hc[s.id].rep>=t.pr*.55).sort((a,b)=>C.hc[b.id].rep-C.hc[a.id].rep)[ri(0,2)];
    if(c){h={n:C.hc[c.id].n,rep:C.hc[c.id].rep};j.fr=c.id;bd.po++;ccVacate(c.id,'p');how=`, who leaves ${tn(c.id)},`}}
  if(!h&&x<.75){const f=C.fa.filter(f=>f.n!==j.o&&f.rep>=t.pr*.45).sort((a,b)=>b.rep-a.rep)[0];
    if(f){C.fa.splice(C.fa.indexOf(f),1);h={n:f.n,rep:f.rep};j.fa=1;how=', back on a sideline,'}}
  if(!h){h={n:ccNewName(),rep:cl(Math.round(t.pr*.55+rf(-6,12)),15,85)};how=', a first-time head coach,'}
  C.hc[j.id]={n:h.n,rep:h.rep,y0:bd.y+1,bad:0};j.st=1;j.by=h.n;j.br=h.rep;j.fd=bd.d;
  C.log.unshift({y:bd.y,t:j.id,o:j.o,n:h.n});if(C.log.length>60)C.log.length=60;
  news(`Carousel: ${tn(j.id)} hire ${esc(h.n)}${how} to replace ${esc(j.o)}.`)}
// The user's offers. Only open jobs can be offered; a fired coach always keeps one school on the line.
const JB_ELITE=85,jbLo=prB=>prB>=JB_ELITE?prB-12:prB+2; // the lowest prestige that counts as a step up (or across, at the top)
function ccOffers(o){const C=S.cc2,bd=C.bd,u=S.u;if(!bd||!o)return;const uj=ccJob(u);
  if(o.fired&&!uj)ccVacate(u,'u');else if(!o.fired&&uj&&!uj.st)bd.j.splice(bd.j.indexOf(uj),1);
  let open=bd.j.filter(j=>!j.st&&j.id!==u).map(j=>j.id),of=bd.of.filter(id=>open.includes(id));
  if(o.fired){
    if(!open.length){const t=S.T.filter(t=>t.id!==u&&!ccJob(t.id)).sort((a,b)=>a.pr-b.pr)[0];ccVacate(t.id,'f');open=[t.id]} // every chair is taken: a small school makes a late change
    if(bd.fo!==1||!of.length){let pool=open.filter(id=>T(id).pr<o.prB-4);if(!pool.length)pool=open.slice().sort((a,b)=>T(a).pr-T(b).pr).slice(0,3);of=shuf(pool).slice(0,3)}
    bd.fo=1;bd.hold=of.includes(bd.hold)?bd.hold:of.slice().sort((a,b)=>T(a).pr-T(b).pr)[0]}
  else{bd.hold=null;
    if(bd.fo!==0){const I=C.int,lis=I&&I.y===bd.y?I.s.filter(s=>s.st==='l'&&open.includes(s.id)).map(s=>s.id):[];
      const good=o.w-ccExp(o.prB)>=1||o.cc||(S.seed||[]).includes(u)||o.champ===u;
      // a coach at the top of the sport has nowhere higher to go: other top programs (within a few points) call instead,
      // and when none of them has an opening, one of them sometimes makes one to chase him (seeded, not Math.random)
      const lo=jbLo(o.prB);let up=good?open.filter(id=>T(id).pr>=lo&&T(id).pr<=S.coach.rep+40):[];
      if(good&&!up.length&&o.prB>=JB_ELITE&&(S.coach.ten||0)>=2&&rtH(S.yr*13+u,431+o.w*7)<.7){const t=S.T.filter(t=>t.id!==u&&t.pr>=lo&&!ccJob(t.id)).sort((a,b)=>b.pr-a.pr)[Math.floor(rtH(S.yr*17+u,57)*3)];
        if(t){ccVacate(t.id,'f');open.push(t.id);up=[t.id];news(`${tn(t.id)} make a coaching change, and the first call goes to ${esc(S.coach.n)}.`)}}
      of=[...new Set(lis.concat(shuf(up)))].slice(0,3)}
    bd.fo=0}
  if(typeof jbFilter==='function')of=jbFilter(bd,o,of,open); // Job offers setting, declined offers, the 'outgrown' call (73-jobs.js)
  bd.of=of;o.offers=of.slice()}
// Season end: reputations move, ADs act on bad years, the board opens.
function ccOpen(o){const C=S.cc2,rc=recs(),u=S.u,bd=C.bd={y:S.yr,d:0,j:[],of:[],hold:null,po:0,fo:null,done:0},heat=[];
  for(const t of S.T){if(t.id===u)continue;const h=C.hc[t.id],r=rc[t.id],dw=r.w-ccExp(C.pr0[t.id]??t.pr),cch=(S.cch||[]).includes(t.id),po=(S.seed||[]).includes(t.id);
    h.rep=cl(Math.round(h.rep+dw*2.2+(cch?4:0)+(po?5:0)+(t.id===o.champ?12:0)),5,99);h.bad=dw<=-1.5?(h.bad||0)+1:dw>=0?0:(h.bad||0);
    heat.push({id:t.id,sc:-dw+h.bad*1.1+(t.adt??1)*.6+rf(0,1.6)-(S.yr-h.y0+1<2?4:0)-(cch||po?5:0)})}
  heat.sort((a,b)=>b.sc-a.sc);const n=cl(heat.filter(x=>x.sc>=6).length,7,10);
  for(const x of heat.slice(0,n))ccVacate(x.id,'f',rc[x.id]);
  const I=C.int;if(I&&I.y===S.yr)for(const s of I.s){if(s.st==='l'&&!ccJob(s.id))ccVacate(s.id,'f',rc[s.id]);if(s.st==='p')s.st='x'}
  const top=bd.j.slice().sort((a,b)=>T(b.id).pr-T(a.id).pr)[0];
  news(`The coaching carousel opens: ${bd.j.length} schools fire their head coach. ${tn(top.id)}${top.rec?' ('+top.rec+')':''} is the biggest job open.`);
  ccOffers(o)}
// One day passes: the best jobs tend to go first. On the last day every open job fills.
function ccDay(){const bd=ccBoard();if(!bd||bd.d>=CC_DAYS)return;bd.d++;const fin=bd.d>=CC_DAYS;
  const open=bd.j.filter(j=>!j.st&&j.id!==bd.hold).map(j=>({j,k:T(j.id).pr+rf(0,34)})).sort((a,b)=>b.k-a.k).map(x=>x.j);
  const n=fin?open.length:Math.max(1,Math.round(open.length*(bd.d===1?.4:.55)));
  for(const j of open.slice(0,n))ccHire(j,fin);
  if(fin)for(const j of bd.j.filter(j=>!j.st&&j.id!==bd.hold))ccHire(j,true);
  ccOffers(S.off)}
on('roundDone',(ph,wk)=>{const C=S.cc2;if(!C||ph!=='reg'||wkNo(wk)<10||setting('jobs')===0)return;
  let I=C.int;if(!I||I.y!==S.yr)I=C.int={y:S.yr,s:[]};
  if(I.s.length>=2||I.s.some(x=>x.st==='p'))return;
  const rc=recs(),u=S.u,r=rc[u],gp=r.w+r.l,pace=id=>{const q=rc[id],g=q.w+q.l;return q.w-ccExp(C.pr0[id]??T(id).pr)*g/12};
  if(gp<7||pace(u)<1||(I.s.length&&R()<.5))return;
  const c=S.T.filter(t=>t.id!==u&&t.pr>=T(u).pr+3&&t.pr<=S.coach.rep+45&&!I.s.some(x=>x.id===t.id)&&pace(t.id)<0).map(t=>({id:t.id,k:-pace(t.id)+rf(0,2)})).sort((a,b)=>b.k-a.k)[0];
  if(!c)return;I.s.push({id:c.id,st:'p'});news(`Rumor mill: ${tn(c.id)} are asking around about ${esc(S.coach.n)}.`)});
on('endSeason',o=>{if(S.cc2)ccOpen(o)});
on('classFinal',()=>{if(S.cc2&&S.cc2.bd&&S.off&&S.cc2.bd.y===S.yr){S.cc2.bd.fo=null;ccOffers(S.off)}}); // signing day can change the AD's verdict
on('newSeason',()=>{const C=S.cc2;if(!C)return;const bd=C.bd;
  if(bd&&!bd.done){const mine=bd.j.find(j=>j.id===S.u&&!j.st);if(mine){mine.st=1;mine.by=S.coach.n;mine.me=1;mine.fd=bd.d}
    if(C.u!==S.u&&!ccJob(C.u))ccVacate(C.u,'m');
    bd.hold=null;for(const j of bd.j.filter(j=>!j.st))ccHire(j,true);bd.done=1;bd.of=[]}
  else if(C.u!==S.u&&C.hc[C.u])C.hc[C.u]={n:ccNewName(),rep:ccRep0(T(C.u)),y0:S.yr,bad:0};
  C.u=S.u;C.int=null;for(const t of S.T)C.pr0[t.id]=t.pr});
onUpgrade(s=>{const C=s.cc2??={};C.hc??={};C.fa??=[];C.log??=[];C.pr0??={};C.int??=null;C.bd??=null;C.u??=s.u;
  for(const t of s.T){C.hc[t.id]??={n:FN[(t.id*17+5)%FN.length]+' '+LN[(t.id*29+11)%LN.length],rep:ccRep0(t),y0:s.yr-1-(t.id*7)%5,bad:0};C.pr0[t.id]??=t.pr}
  if(s.ph==='off'&&s.off&&(!C.bd||C.bd.y!==s.yr))ccOpen(s.off); // a save from before the board, loaded in the offseason
  ccStep()});

/* ----- hub card: a bigger school is calling ----- */
function ccHubCard(){const C=S.cc2,I=C&&C.int;if(!I||I.y!==S.yr||S.ph==='off')return '';const rc=recs();
  return I.s.map(s=>{const x=T(s.id),h=C.hc[s.id],r=rc[s.id];
    if(s.st==='l')return `<div class="card cc-wait">${badge(s.id,28)}<div class="grow"><b>${tn(s.id)}</b><span class="mu sm">Talks after the season</span></div><span class="tag y">Listening</span></div>`;
    if(s.st!=='p')return '';
    return `<div class="ev cc-call" style="--cc:${esc(x.c1)}"><div class="lab">${ico('phone',16)} A bigger school is calling</div>
    <div class="cc-sch">${badge(s.id,46)}<div class="grow"><h3>${tn(s.id)}</h3><div class="mu sm">${esc(cfs(x.cf))} · <span class="stars">${'★'.repeat(pstar(x.pr))}</span> · ${r.w}-${r.l} this year</div></div></div>
    <p>Their AD is losing patience with ${esc(h.n)} and wants to know if you would listen once the season ends.</p>
    <div class="cc-btns"><button class="btn pri" data-a="ccint" data-v="${s.id}:l">Listen</button><button class="btn" data-a="ccint" data-v="${s.id}:n">Not interested</button></div>
    <div class="mu sm">Listening puts ${tn(s.id)} on your offer list, but word gets around: job security −3 at ${tn(S.u)}.</div></div>`}).join('')}
/* ----- offseason step: the live board (replaces the static carousel step, same key) ----- */
function ccBoardView(o,nx){const bd=ccBoard(),C=S.cc2,rv=typeof progAdReview==='function'?progAdReview():'';
  const head=`${rv}<div class="card"${rv&&!o.fired?' style="padding:10px 14px"':''}>${rv&&!o.fired?'':`<div class="lab">${o.fired?'Fired':'Job security'}</div><h1 style="margin:6px 0 4px" class="${o.fired?'L':''}">${o.fired?"You've been let go":S.coach.sec+' / 100'}</h1>`}<p class="mu" style="margin:0">${o.fired?'Pick a new school to keep your career going.':S.coach.sec<30?'The boosters are restless.':o.ad&&o.ad.d<0?'The AD expects more next season.':'The administration likes the direction.'}</p></div>`;
  const offers=o.offers||[],last=!bd||bd.d>=CC_DAYS,open=bd?bd.j.filter(j=>!j.st).length:0;
  const oc=offers.length?`<h2>${o.fired?'Schools interested':'Job offers'}</h2>${offers.map(id=>{const x=T(id);return `<div class="card cc-of" style="background:linear-gradient(120deg,color-mix(in srgb,${esc(x.c1)} 40%,var(--pn2)),var(--pn))">${badge(id,50)}<div class="grow"><h3>${tn(id)}</h3><div class="mu sm">${esc(cfs(x.cf))} · <span class="stars">${'★'.repeat(pstar(x.pr))}</span> · ${ovr(id)} ovr</div></div><button class="btn pri" data-a="${typeof jbSheet==='function'?'jbopen':'job'}" data-v="${id}">${typeof jbSheet==='function'?'View offer':'Take job'}</button></div>`}).join('')}${last?'':`<p class="mu sm cc-warn">${o.fired&&offers.length===1?'This school will wait for you.':'These jobs will not wait. Any of them can be filled tomorrow.'}</p>`}`
    :`<p class="mu" style="text-align:center;margin:14px 0 0">${bd&&bd.d>0&&!o.fired?'No offers left. The jobs you had are taken.':'No other schools called this year.'}</p>`;
  let board='';
  if(bd){const rows=bd.j.slice().sort((a,b)=>a.st-b.st||T(b.id).pr-T(a.id).pr).map(j=>{const x=T(j.id),isO=offers.includes(j.id),mine=j.id===S.u;
      const why=j.w==='f'?`Fired ${esc(j.o)}${j.rec?' ('+j.rec+')':''}`:j.w==='p'?`${esc(j.o)} left for another job`:'Your old job';
      const sub=j.st?(j.me?'You took this job':`${esc(j.by)} (rep ${j.br}) · ${j.fr!=null?'from '+tn(j.fr):j.fa?'returns':'first job'}`):why;
      return `<div class="li cc-j${j.st?' dim':''}${mine?' me':''}">${badge(j.id,30)}<div class="grow" style="min-width:0"><div class="t">${tn(j.id)} <span class="stars cc-st">${'★'.repeat(pstar(x.pr))}</span></div><div class="s">${sub}</div></div>${j.st?`<span class="tag">${j.fd>=bd.d&&bd.d>0?'Just filled':'Filled'}</span>`:isO?'<span class="tag t">Offer</span>':'<span class="tag y">Open</span>'}</div>`}).join('');
    board=`<h2>The board</h2><div class="cc-day"><div class="cc-pips">${Array.from({length:CC_DAYS},(_,i)=>`<i class="${i<bd.d?'dn':i===bd.d?'on':''}"></i>`).join('')}</div><span class="lab">${last?'Carousel closed':'Day '+(bd.d+1)+' of '+CC_DAYS}</span><span class="mu sm">${open} open · ${bd.j.length-open} filled</span></div>
    <div class="list">${rows}</div>
    ${last?`<p class="mu sm cc-warn">${o.fired?'The carousel has stopped. One school is still holding a job for you.':'The carousel has stopped for this year.'}</p>`:`<button class="btn wide cc-next" data-a="ccday">${bd.d===CC_DAYS-1?'Last day':'Next day'} ${ico('chev',18)}</button><p class="mu sm cc-warn">${bd.d===CC_DAYS-1?'Every job still open fills tonight.':'Some of these jobs will fill overnight.'}</p>`}`}
  return `${head}${oc}${board}${o.fired?'':`<button class="btn pri go" style="margin-top:14px" data-a="stay">Stay for ${S.yr+1} ${ico('chev',20)}</button>`}`}
// offStep lives in 90-views.js, which loads after this file, so the step is registered from the upgrade above
// (it runs on every load and new dynasty, before anything is drawn). Registering the same key replaces the old step.
function ccStep(){if(typeof offStep==='function')offStep({k:'carousel',n:'Coaching carousel',at:100,v:ccBoardView})}
function ccAct(a,v){const C=S&&S.cc2;if(!C)return false;
  if(a==='ccint'){const [id,st]=String(v).split(':'),I=C.int,s=I&&I.y===S.yr&&I.s.find(x=>x.id===+id&&x.st==='p');if(!s)return true;
    if(st==='l'){s.st='l';S.coach.sec=cl(S.coach.sec-3,0,100);news(`Rumor mill: ${esc(S.coach.n)} has taken a call from ${tn(s.id)}.`);save();render();toast('Word gets around. Job security -3')}
    else{s.st='n';save();render();toast(`You told ${T(s.id).n} no`)}
    return true}
  if(a==='ccday'){ccDay();UI.anim=1;save();render();return true}
  if(a==='job'){const bd=ccBoard(),j=bd&&ccJob(+v);if(bd&&(!j||j.st)){render();toast('That job has been filled');return true}}
  return false}
