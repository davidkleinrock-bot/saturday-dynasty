/* ---------- coaching carousel and coordinators ----------
   t.hc = [name, rating 30-95, seasons at the school] for every CPU-run school (null for the user's school).
   S.car = {y, open:[ids], int:[ids user is interested in], dec:{id:1 offer / 0 passed}, off:[offers], mv:[{s,t:'out'|'in',n,w}]}
   Contracts are processed after conference title week: CPU coaches with bad seasons are fired, then openings fill week by week through
   the postseason (hiring other schools' coaches opens their jobs too). The user can show interest in up to three openings.
   S.coach.oc / S.coach.dc = [name, rating, years]: coordinators give a small game-day boost and can leave for head jobs. */
const CR_MAXI=3;
const crName=()=>pick(FN)+' '+pick(LN);
const crNewHC=pr=>[crName(),cl(Math.round(pr*.72+ri(-8,10)+8),35,92),0];
const crCoord=r=>[crName(),cl(Math.round(r),45,92),0];
const crOn=()=>!!(S&&S.car&&S.car.y===S.yr&&S.ph!=='off'&&S.ph!=='reg');
function crMove(s,t,n,w){S.car.mv.push({s,t,n,w});if(S.car.mv.length>60)S.car.mv.shift()}
function crOpen(id,why){const t=T(id);if(S.car.open.includes(id))return;if(t.hc)crMove(id,'out',t.hc[0],why);t.hc=null;S.car.open.push(id)}
/* After the conference title games: contracts are processed. */
function crContracts(){const rc=recs(),u=S.u;S.car={y:S.yr,open:[],int:[],dec:{},off:[],mv:[]};
  for(const t of S.T){if(t.id===u||!t.hc)continue;const r=rc[t.id],dw=r.w-PG_EXP(t.pr),y=t.hc[2];
    if(y>=2&&dw<=-3&&R()<.75)crOpen(t.id,`Fired after ${r.w}-${r.l}`);else if(y>=4&&dw<=-2&&R()<.3)crOpen(t.id,`Fired after ${r.w}-${r.l}`);else if(y>=10&&R()<.12)crOpen(t.id,'Retires')}
  const n=S.car.open.length;if(n)news(`Coaching carousel: ${n} head coaching job${n>1?'s':''} open, including ${S.car.open.slice().sort((a,b)=>T(b).pr-T(a).pr).slice(0,2).map(tn).join(' and ')}.`)}
/* One school hires. Sometimes it poaches a coach from a smaller program, which opens that job too. */
function crHire(id){const t=T(id),rc=recs(),c=S.coach;
  if(c.oc&&c.oc[1]>=78&&t.pr<=c.oc[1]-2&&R()<.35){crLeave('oc',id);return}
  if(c.dc&&c.dc[1]>=78&&t.pr<=c.dc[1]-2&&R()<.35){crLeave('dc',id);return}
  const pool=S.T.filter(x=>x.hc&&x.id!==S.u&&x.pr<t.pr-3&&!S.car.open.includes(x.id)&&rc[x.id].w>=8&&x.hc[1]>=t.pr*.7);
  if(pool.length&&R()<.55){const x=pool.sort((a,b)=>b.hc[1]-a.hc[1])[0],h=x.hc;crOpen(x.id,`Leaves for ${T(id).n}`);t.hc=[h[0],Math.min(95,h[1]+2),0];crMove(id,'in',h[0],`Hired from ${x.n}`)}
  else{t.hc=crNewHC(t.pr);crMove(id,'in',t.hc[0],pick(['Promoted coordinator','Coordinator hire','Small-school head coach','Former assistant']))}
  S.car.open=S.car.open.filter(x=>x!==id)}
function crLeave(k,id){const c=S.coach,h=c[k];T(id).hc=[h[0],h[1],0];crMove(id,'in',h[0],`Your ${k==='oc'?'offensive':'defensive'} coordinator`);news(`${k==='oc'?'Offensive':'Defensive'} coordinator ${esc(h[0])} leaves to become head coach at ${tn(id)}.`);c[k]=null;S.car.open=S.car.open.filter(x=>x!==id);crCands()}
/* How attractive the user is to a school: reputation, or the standing of the current job, plus this season's record. */
const crOdds=id=>{const r=recs()[S.u],gp=r.w+r.l,cred=Math.max(S.coach.rep,T(S.u).pr-12)+(gp?(r.w/gp-.5)*20:0);return cl(.25+(cred-(T(id).pr-25))/40,.05,.9)};
/* A week of the carousel: schools decide on the user's interest, and some openings fill. */
function crStep(fin){if(!S.car)return;for(const id of S.car.int)if(S.car.dec[id]==null&&(fin||R()<.6)){const ok=R()<crOdds(id);S.car.dec[id]=ok?1:0;if(ok){S.car.off.push(id);news(`${tn(id)} want ${esc(S.coach.n)} as their next head coach.`)}}
  for(const id of S.car.open.slice().sort((a,b)=>T(b).pr-T(a).pr)){if(S.car.dec[id]===1||(S.car.int.includes(id)&&S.car.dec[id]==null))continue;if(fin||R()<.45)crHire(id)}}
on('ranked',()=>{if(!S)return;if(S.ph==='ccg'||(S.ph[0]==='p'&&(!S.car||S.car.y!==S.yr))){if(!S.car||S.car.y!==S.yr)crContracts()}else if(S.ph[0]==='p')crStep(false)});
/* Season end: decisions on the user's interest, offers for a good (or fired) coach, staff moves wrap up. */
on('endSeason',off=>{if(!S.car||S.car.y!==S.yr)crContracts();crStep(true);const u=S.u,c=S.coach,pr=T(u).pr,offers=new Set(S.car.off);
  const good=off.w-PG_EXP(pr)>=1||off.cc||(S.seed||[]).includes(u)||off.champ===u;
  if(off.fired){crMove(u,"out",c.n,"Fired");S.car.open=S.car.open.filter(x=>x!==u);
    const lo=S.T.filter(t=>t.id!==u&&t.pr<pr-4&&t.pr<=c.rep+45);let o=S.car.open.filter(id=>T(id).pr<pr-4);
    for(const t of shuf(lo))if(o.length<3&&t.hc&&t.hc[1]<60){crOpen(t.id,'Fired');S.car.open=S.car.open.filter(x=>x!==t.id);o.push(t.id)}
    if(!o.length)o=shuf(S.T.filter(t=>t.id!==u)).sort((a,b)=>a.pr-b.pr).slice(0,2).map(t=>{if(t.hc)crMove(t.id,'out',t.hc[0],'Fired');t.hc=null;return t.id});
    for(const id of o.slice(0,3))offers.add(id)}
  else if(good)for(const id of shuf(S.car.open))if(offers.size<3&&T(id).pr>=pr+2&&T(id).pr<=c.rep+40&&R()<.7)offers.add(id);
  for(const id of offers)S.car.open=S.car.open.filter(x=>x!==id);
  let g=0;while(S.car.open.length&&g++<200)crHire(S.car.open[0]);
  off.offers=[...offers];S.car.hold=[...offers]});
/* Taking a job: the new school's opening closes, the old one opens and fills before the next season. */
ACT.job=v=>{const id=+v,old=S.u;if(!S.off||!S.off.offers.includes(id))return;if(S.car){if(T(id).hc)crMove(id,'out',T(id).hc[0],'Replaced by '+S.coach.n);crMove(id,'in',S.coach.n,'Hired from '+T(old).n);S.car.hold=(S.car.hold||[]).filter(x=>x!==id);S.car.leave=old}
  T(id).hc=null;coBuiltin('job',v)};
on('beforeNewYear',()=>{const c=S.coach;if(S.car){for(const id of S.car.hold||[])if(!T(id).hc&&id!==S.u)crHire(id);const o=S.car.leave;if(o!=null&&o!==S.u&&!T(o).hc){crOpen(o,'');T(o).hc=crNewHC(T(o).pr);crMove(o,'in',T(o).hc[0],'Replaces '+c.n);S.car.open=S.car.open.filter(x=>x!==o)}S.car.hold=[];S.car.leave=null;S.car.open=[];S.car.int=[]}
  for(const t of S.T)if(!t.hc&&t.id!==S.u){t.hc=crNewHC(t.pr);if(S.car)crMove(t.id,'in',t.hc[0],'Coordinator hire')}
  const rc=recs();for(const t of S.T)if(t.hc&&t.id!==S.u){t.hc[2]++;const r=rc[t.id];t.hc[1]=cl(t.hc[1]+(r.w>r.l?1:r.w<r.l-3?-1:0),30,95)}
  for(const k of ['oc','dc']){if(c[k]){c[k][2]++;if(R()<.5)c[k][1]=Math.min(92,c[k][1]+1)}else{const b=(c.cand&&c.cand[k]&&c.cand[k][1])||[0,58+T(S.u).pr*.12];c[k]=crCoord(b[1]-2);news(`${esc(c[k][0])} is assigned as your ${k==='oc'?'offensive':'defensive'} coordinator.`)}}
  c.cand=null});
/* Coordinator candidates when a spot is open: three choices, better ones cost more program points. */
function crCands(){const c=S.coach,b=55+T(S.u).pr*.15;c.cand=c.cand||{};
  for(const k of ['oc','dc'])if(!c[k]&&!c.cand[k])c.cand[k]=[crCoord(b-6+ri(-3,3)),crCoord(b+ri(-2,3)),crCoord(b+8+ri(-2,4))]}
const crCost=h=>Math.max(5,Math.round((h[1]-50)*1.5));
ACT.hire=v=>{const [k,i]=String(v).split(':'),c=S.coach,h=c.cand&&c.cand[k]&&c.cand[k][+i];if(!h||c[k])return;const cost=crCost(h);if(S.pts<cost){toast('Not enough program points');return}
  S.pts-=cost;c[k]=h;c.cand[k]=null;news(`${esc(S.coach.n)} hires ${esc(h[0])} as ${k==='oc'?'offensive':'defensive'} coordinator.`);save();render();toast('Coordinator hired')};
ACT.cint=v=>{const id=+v;if(!crOn()||!S.car.open.includes(id)&&!S.car.int.includes(id))return;const i=S.car.int.indexOf(id);
  if(i>=0){if(S.car.dec[id]!=null)return;S.car.int.splice(i,1)}else{if(S.car.int.length>=CR_MAXI||id===S.u)return;S.car.int.push(id)}save();render()};
MIG.push(s=>{if(!s||!Array.isArray(s.T)||!s.coach)return;for(const t of s.T){if(t.id===s.u)t.hc=null;else if(!Array.isArray(t.hc))t.hc=[pick(FN)+' '+pick(LN),cl(Math.round(t.pr*.72+ri(-8,10)+8),35,92),ri(0,9)]}
  const c=s.coach,b=56+(s.T[s.u]?s.T[s.u].pr:60)*.15;if(c.oc===undefined)c.oc=[pick(FN)+' '+pick(LN),Math.round(b+ri(-4,4)),ri(0,4)];if(c.dc===undefined)c.dc=[pick(FN)+' '+pick(LN),Math.round(b+ri(-4,4)),ri(0,4)];if(s.car===undefined)s.car=null});
/* ---------- views ---------- */
function crMoves(lim){const mv=(S.car&&S.car.mv)||[];if(!mv.length)return '<div class="card empty"><p class="mu" style="margin:0">No staff moves yet. Contracts are processed after conference title week.</p></div>';
  return `<div class="list">${mv.slice().reverse().slice(0,lim||40).map(m=>`<div class="li">${badge(m.s,28)}<div class="grow"><div class="t">${tn(m.s)}</div><div class="s">${m.t==='in'?'Hires':'Out'}: ${esc(m.n)}${m.w?' · '+esc(m.w):''}</div></div><span class="tag ${m.t==='in'?'g':'b'}">${m.t==='in'?'In':'Out'}</span></div>`).join('')}</div>`}
function crStaff(){const c=S.coach,row=(k,n)=>{const h=c[k];if(h)return `<div class="li"><span class="ob" style="background:${tier(h[1])}">${h[1]}</span><div class="grow"><div class="t">${esc(h[0])}</div><div class="s">${n} coordinator · ${h[2]} yr${h[2]===1?'':'s'} · ${h[1]>=60?'+':''}${(cl((h[1]-60)/15,-1,2.5)).toFixed(1)} ${k==='oc'?'offense':'defense'} on game day</div></div></div>`;
    const cd=c.cand&&c.cand[k];if(!cd)crCands();const L=c.cand[k]||[];return `<div class="li"><div class="grow"><div class="t L">${n} coordinator: open</div><div class="s">Hire one now, or someone is assigned before next season</div></div></div>${L.map((h,i)=>`<div class="li"><span class="ob" style="background:${tier(h[1])}">${h[1]}</span><div class="grow"><div class="t">${esc(h[0])}</div><div class="s">${crCost(h)} program pts</div></div><button class="btn sm ${S.pts>=crCost(h)?'pri':''}" data-a="hire" data-v="${k}:${i}" ${S.pts>=crCost(h)?'':'disabled'}>Hire</button></div>`).join('')}`};
  return `<h2>Staff</h2><div class="list">${row('oc','Offensive')}${row('dc','Defensive')}</div>`}
function crView(){if(!S.car||S.car.y!==S.yr)return '';const on=crOn(),op=S.car.open.concat(S.car.int.filter(id=>!S.car.open.includes(id))).filter((x,i,a)=>a.indexOf(x)===i&&x!==S.u).sort((a,b)=>T(b).pr-T(a).pr);
  const st=id=>{const d=S.car.dec[id];return d===1?'<span class="tag g">Offer</span>':d===0?'<span class="tag b">Passed</span>':S.car.int.includes(id)?`<button class="btn sm" data-a="cint" data-v="${id}">Interested ✓</button>`:`<button class="btn sm pri" data-a="cint" data-v="${id}" ${S.car.int.length>=CR_MAXI||!on?'disabled':''}>Interest</button>`};
  return `<h2>Coaching carousel</h2>${on?`<p class="mu sm" style="margin:-4px 0 10px">Show interest in up to ${CR_MAXI} openings (${S.car.int.length} used). Schools decide during the postseason; offers arrive after the title game. Each one lowers your Coach Stability grade at ${tn(S.u)}.</p>`:''}
  ${op.length?`<div class="list">${op.map(id=>`<div class="li">${badge(id,30)}<div class="grow"><div class="t">${tn(id)}</div><div class="s">${esc(cfS(T(id).cf))} · <span class="stars">${'★'.repeat(teamPrestige(id))}</span> · ${Math.round(crOdds(id)*100)}% fit</div></div>${st(id)}</div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">No open jobs right now.</p></div>'}
  <h2>Staff moves</h2>${crMoves(12)}`}
addSlot('coach.staff',crStaff);addSlot('coach.carousel',crView);
addSlot('off.carousel',()=>S.car&&S.car.y===S.yr&&S.car.mv.length?`<h2>Staff moves</h2>${crMoves(20)}`:'');
Object.assign(TEST,{crContracts,crStep,crHire,crOdds,crCands});
