/* ---------- offseason ---------- */
function endSeason(){
  emit('preEndSeason');
  const rc=recs(),u=S.u,r=rc[u],fin=S.po.filter(r=>r.length).pop(),champ=winner(fin[0]),ub=uBowl(),c=S.coach;S.cch=S.cch||[];
  const cc=S.cch.includes(u),inPO=(S.seed||[]).includes(u);let post='No bowl';
  if(champ===u)post='National champions';else if(inPO){const ix=S.po.findIndex(rd=>rd.some(g=>hasU(g)&&loser(g)===u));post=ix<0?'Playoff':'Lost in the '+(S.po.length>3?['first round','quarterfinal','semifinal','title game']:['quarterfinal','semifinal','title game'])[ix]}else if(ub)post=(winner(ub)===u?'Won the ':'Lost the ')+ub.n;
  S.champs.unshift({y:S.yr,id:champ,n:T(champ).n});
  S.hist.unshift({y:S.yr,id:u,n:T(u).n,w:r.w,l:r.l,rk:S.rk[u],cc,post});
  news(`${tm(champ)} win the ${S.yr} national championship.`);
  const prB=T(u).pr,exp=cl(6+(T(u).pr-62)/6,2.5,11.5),dw=r.w-exp;
  c.w+=r.w;c.l+=r.l;c.yrs++;c.ten++;if(cc)c.cc++;if(inPO)c.po++;if(champ===u)c.nt++;if(ub&&winner(ub)===u)c.bw++;
  const repB=c.rep;c.rep=cl(Math.round(c.rep+dw*2.2+(cc?4:0)+(inPO?5:0)+(champ===u?12:0)),0,100);
  for(const t of S.T){const q=rc[t.id],wp=q.w/Math.max(1,q.w+q.l);t.pr=cl(Math.round(t.pr+(wp-.5)*11+(S.cch.includes(t.id)?3:0)+((S.seed||[]).includes(t.id)?3:0)+(t.id===champ?6:0)+((S.bowls||[]).some(g=>winner(g)===t.id)?1:0)+prPull(t.pr)),35,97)}
  // records
  const R0=S.rec[u]||(S.rec[u]={});const chk=(k,v,n)=>{if(v>0&&(!R0[k]||v>R0[k].v)){const had=!!R0[k];R0[k]={v,n,y:S.yr};return had}return false}; /* the first season only seeds the record book */;const nr=[];
  for(const p of S.ros){const n=p.f+' '+p.l;if(chk('py',p.s.py||0,n))nr.push('passing yards');if(chk('pt',p.s.pt||0,n))nr.push('passing TDs');if(chk('ry',p.s.ry||0,n))nr.push('rushing yards');if(chk('cy',p.s.cy||0,n))nr.push('receiving yards');if(chk('sk',p.s.sk||0,n))nr.push('sacks')}
  if(chk('w',r.w,T(u).n))nr.push('wins');
  // departures
  const deps=[];S.ros=S.ros.filter(p=>{if(p.y>=4){deps.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:'Graduated'});return false}if(p.y===3&&drLeaves(p)){ /* juniors who declare wait for draft night (97g-draft.js) */deps.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:'Left early for the pros'});return false}return true});
  // signing day
  signingDay();const cls=commits().map(p=>({n:p.f+' '+p.l,p:p.p,st:p.st,o:p.o}));const ovrB=ovr(u);
  // progression
  const prog=progressRoster();
  prog.sort((a,b)=>(b.a-b.b)-(a.a-a.b));
  for(const p of commits()){const np=newPlayer(p.p,p.o,1);np.f=p.f;np.l=p.l;np.pt=p.pt;np.st=p.st;np.dv=p.dv;np.dt=p.dt;np.rid=p.i;S.ros.push(np)}
  let walk=0;for(const p of POS){let n=S.ros.filter(x=>x.p===p).length;while(n<NEED[p]){const w=newPlayer(p,ri(44,50)+T(u).pr*.12,1);w.st=1;w.wo=1;S.ros.push(w);n++;walk++}}
  if(S.ros.length>64){S.ros.sort((a,b)=>(a.wo?1:0)-(b.wo?1:0)||b.o-a.o);const keep=[];const cnt={};for(const p of S.ros){cnt[p.p]=(cnt[p.p]||0)+1;if(keep.length<64||cnt[p.p]<=NEED[p.p])keep.push(p)}
    for(const p of S.ros)if(!keep.includes(p)&&!p.wo)deps.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:'Released (64-man roster limit)'});S.ros=keep}
  // class ranks and CPU teams
  const cs={};for(const p of S.pool)if(p.cm!=null)cs[p.cm]=(cs[p.cm]||0)+p.st**1.4;const clsRank=classRank();
  for(const t of S.T){if(t.id===u)continue;const tgt=cpuTgt(t,cs[t.id]);t.off=cl(Math.round(t.off*.62+tgt*.38+rf(-4,4)),PAR.lo,PAR.hi);t.def=cl(Math.round(t.def*.62+tgt*.38+rf(-4,4)),PAR.lo,PAR.hi)}
  calcUR();const ovrA=ovr(u);
  // jobs
  const adr=adReview(dw,cc,champ===u,clsRank),fired=adr.fired;let offers=[];const others=S.T.filter(t=>t.id!==u);
  if(fired)offers=shuf(others.filter(t=>t.pr<prB-4)).slice(0,3).map(t=>t.id);
  else if(dw>=1||cc||inPO||champ===u)offers=shuf(others.filter(t=>t.pr>=prB+2&&t.pr<=c.rep+40)).slice(0,3).map(t=>t.id);
  if(fired&&!offers.length)offers=shuf(others).slice(0,3).map(t=>t.id);
  fundAdd(r.w>=exp?15:5,'Season-end bonus from the school','games');
  S.off={step:0,champ,post,w:r.w,l:r.l,rk:S.rk[u],cc,repB,repA:c.rep,prB,prA:T(u).pr,deps,cls,clsRank,walk,prog:prog.slice(0,8),ovrB,ovrA,fired,ad:adr,offers,nr:[...new Set(nr)]};
  emit('endSeason',S.off);
  S.ph='off';
}
function takeJob(id){const old=S.u;T(old).off=S.ur.off;T(old).def=S.ur.def;news(`${esc(S.coach.n)} leaves ${tn(old)} to take over at ${tm(id)}.`);S.u=id;S.ros=genRoster(T(id));calcUR();S.coach.ten=0;S.coach.sec=55;S.coach.jobs.push(id);emit('jobChange',old,id)}
function nextYear(){S.yr++;newSeason()}

