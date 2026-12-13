/* ---------- career views (career2): staff, coaching carousel step, hub nudges, sim sliders ----------
   Hooked from 92-program-views.js: programView 'staff' segment (staffSeg), progHubCard (careerHub), setSeg (sliderCard),
   progAct (careerAct). Offseason steps: 'staff' at 90 (coordinators) and 'carousel' at 100 (replaces the old one). */
const SDN={oc:'Offensive',dc:'Defensive'};
function coordCard(k,c){const st=S.staff;if(!c)return `<div class="card stf vac"><div class="sth"><div class="av sta">${k.toUpperCase()}</div><div class="grow"><div class="lab">${SDN[k]} coordinator</div><h3>Vacant</h3><span class="mu sm">${S.ph==='off'?'Hire from the list below.':'An interim will be named.'}</span></div></div></div>`;
  const P=STPK[c.pk]||{},w=st.watch&&st.watch[k]===S.yr,amt=Math.max(5,Math.round(c.sal*.5));
  return `<div class="card stf"><div class="sth"><div class="av sta">${k.toUpperCase()}</div><div class="grow"><div class="lab">${SDN[k]} coordinator</div><h3>${esc(c.n)}</h3><span class="tag t">${STAR[P.ar]||''}</span> <span class="tag">Level ${c.lvl}</span></div><div class="str"><b>${c.r}</b><span>Rating</span></div></div>
  <div class="perk"><b>${esc(P.n||'')}</b><span>${esc(perkText(c))}</span></div>
  <div class="mrow"><span>XP</span><div class="meter y"><i style="width:${c.lvl>=10?100:Math.round(c.xp)}%"></i></div><b>${c.lvl>=10?'10':c.lvl+1}</b></div>
  <div class="mu sm" style="margin-top:4px">Salary ${c.sal} a year · ${c.yrs} season${c.yrs===1?'':'s'} with you · perk grows with rating and level</div>
  ${w?`<div class="hot">Bigger schools are watching. ${Math.round(poachOdds(c)*100)}% chance he leaves after a 9+ win season.</div><button class="btn sm wide" style="margin-top:8px" data-a="straise" data-v="${k}" ${c.rz===S.yr?'disabled':''}>${c.rz===S.yr?'Raise given: risk halved':`Give a raise (${amt} funds): halves the risk`}</button>`:''}</div>`}
function candRow(c,i){const k=c.sd==='o'?'oc':'dc',P=STPK[c.pk]||{},over=staffSal(k)+c.sal>staffCap();
  return `<div class="cnd"><div class="grow"><div class="t">${esc(c.n)} <span class="tag">${STAR[P.ar]||''}</span></div><div class="s"><b>${esc(P.n||'')}</b>: ${esc(perkText(c))}</div><div class="s">Rating ${c.r} · Level ${c.lvl} · ${c.sal} a year${over?' · <span class="L">over your pool</span>':''}</div></div><button class="btn sm ${over?'':'pri'}" data-a="sthire" data-v="${i}" ${over?'disabled':''}>Hire</button></div>`}
function staffBody(){const st=S.staff;if(!st)return '';const cap=staffCap(),used=staffSal(),off=S.ph==='off';
  const cand=k=>st.cand.map((c,i)=>[c,i]).filter(([c])=>c.sd===k[0]);
  return `<div class="card"><div class="mrow"><span>Staff pool</span><div class="meter ${used>cap?'r':''}"><i style="width:${cl(used/Math.max(1,cap)*100,0,100)}%"></i></div><b>${used}/${cap}</b></div>
  <p class="mu sm" style="margin:6px 0 0">Salaries are paid from the budget at the start of each season. The pool is about a third of your yearly budget.${st.tree?` Coaching tree: ${st.tree} former coordinator${st.tree>1?'s are head coaches':' is a head coach'} (+${Math.min(6,st.tree)}% recruiting pitch).`:''}</p></div>
  ${coordCard('oc',st.oc)}${coordCard('dc',st.dc)}
  ${off?['oc','dc'].map(k=>`<h2>${SDN[k]} candidates</h2><p class="mu sm" style="margin:-4px 0 8px">Hiring one replaces ${st[k]?esc(st[k].n):'nobody: the job is open'}.</p><div>${cand(k).map(([c,i])=>candRow(c,i)).join('')||'<p class="mu sm">No candidates left.</p>'}</div>`).join(''):`<p class="mu sm" style="text-align:center;margin-top:10px">Hiring opens in the offseason. Coordinators earn XP with every game and level up after good seasons.</p>`}
  ${st.log.length?`<h2>Staff moves</h2><div class="list">${st.log.slice(0,5).map(x=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px">${esc(x.tx)}</div><div class="s">${x.y}</div></div></div>`).join('')}</div>`:''}`}
function staffSeg(){return staffBody()}
offStep({k:'staff',n:'Coordinators',at:90,v:(o,nx)=>{const st=S.staff,L=(st&&st.left)||[];
  return `${L.map(l=>`<div class="card stf" style="display:flex;align-items:center;gap:12px">${l.to!=null?badge(l.to,44):''}<div class="grow"><div class="lab">${l.hc?'Your coaching tree grows':'Poached'}</div><h3 style="margin:4px 0 2px">${esc(l.c.n)}</h3><div class="mu sm">Your ${SDN[l.k].toLowerCase()} coordinator ${l.hc?'is the new head coach at':'leaves for'} ${l.to!=null?tn(l.to):'a bigger school'}.</div></div></div>`).join('')}
  ${!L.length?'<p class="mu sm" style="margin:0 0 10px">Keep your coordinators, or replace one with a candidate below. Better coaches cost more.</p>':''}${staffBody()}${nx()}`}});
/* ----- coaching carousel step ----- */
function carouselBody(o){const C=S.cc2,day=C.day||0,vac=C.vac.filter(v=>v.id!==S.u).sort((a,b)=>(o.offers.includes(b.id)-o.offers.includes(a.id))||(a.st-b.st)||T(b.id).pr-T(a.id).pr),open=vac.filter(v=>!v.st),mv=C.mv.filter(m=>m.y===S.yr),all=UI.ccAll;
  const offers=o.offers.filter(id=>!vac.some(v=>v.id===id&&v.st));
  return `${offers.length?`<h2>${o.fired?'Schools interested':'Job offers'}</h2>${offers.map(id=>{const x=T(id);return `<div class="card" style="display:flex;align-items:center;gap:12px;background:linear-gradient(120deg,color-mix(in srgb,${esc(x.c1)} 40%,var(--pn2)),var(--pn))">${badge(id,50)}<div style="flex:1;min-width:0"><h3>${tn(id)}</h3><div class="mu sm">${esc(cfs(x.cf))} · <span class="stars">${'★'.repeat(pstar(x.pr))}</span> · ${ovr(id)} ovr</div></div><button class="btn sm pri" data-a="job" data-v="${id}">Take job</button></div>`}).join('')}`:`<p class="mu" style="text-align:center;margin-top:12px">${o.fired?'No offers yet.':'No other schools called this year.'}</p>`}
  <h2>Open jobs <span class="tag" style="margin-left:auto">Day ${day+1} of ${CC_DAYS}</span></h2>
  ${vac.length?`<div class="list">${vac.map(v=>`<div class="li ${offers.includes(v.id)?'me':''}">${badge(v.id,30)}<div class="grow"><div class="t">${tn(v.id)}</div><div class="s" style="white-space:normal">${v.st?`Hired ${esc(v.by)}, ${esc(v.from)}`:`${v.why==='fired'?'Fired':v.why==='retired'?'Retired':'Left'}: ${esc(v.n)}${v.why!=='left'?' ('+esc(v.rec)+')':''}`}</div></div><span class="tag ${v.st?'':'y'}">${v.st?'Filled':'Open'}</span></div>`).join('')}</div>`:'<p class="mu sm">Every head coach kept his job this year.</p>'}
  ${open.length&&day<CC_DAYS-1?`<button class="btn wide" style="margin-top:10px" data-a="ccday">Wait a day ${ico('ff',18)}</button><p class="mu sm" style="margin:6px 0 0">Schools fill their openings each day you wait${offers.length?', your offers included':''}.</p>`:''}
  ${mv.length?`<h2>Around the league</h2><div class="list">${mv.slice(0,all?99:5).map(m=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px;line-height:1.2">${esc(m.tx)}</div></div><span class="tag ${m.k==='fire'?'b':m.k==='hire'?'g':''}">${m.k==='fire'?'Fired':m.k==='hire'?'Hired':m.k==='retire'?'Retired':'Moved'}</span></div>`).join('')}</div>${mv.length>5&&!all?`<button class="btn sm gh wide" data-a="ccall">Show all ${mv.length} moves</button>`:''}`:''}`}
offStep({k:'carousel',n:'Coaching carousel',at:100,v:(o,nx)=>{const rv=typeof progAdReview==='function'?progAdReview():'';
  return `${rv}<div class="card"${rv&&!o.fired?' style="padding:10px 14px"':''}>${rv&&!o.fired?'':`<div class="lab">${o.fired?'Fired':'Job security'}</div><h1 style="margin:6px 0 4px" class="${o.fired?'L':''}">${o.fired?"You've been let go":S.coach.sec+' / 100'}</h1>`}<p class="mu" style="margin:0">${o.fired?'Pick a new school to keep your career going.':S.coach.sec<30?'The boosters are restless.':o.ad&&o.ad.d<0?'The AD expects more next season.':'The administration likes the direction.'}</p></div>
  ${S.cc2?carouselBody(o):''}
  ${o.fired?'':`<button class="btn pri go" style="margin-top:14px" data-a="stay">Stay for ${S.yr+1} ${ico('chev',20)}</button>`}`}});
/* ----- hub: job interest, and nudges for things that pile up unseen ----- */
function careerHub(){if(!S||S.live)return '';const C=S.cc2,c=S.coach,rows=[];
  const pend=C?C.int.filter(i=>i.y===S.yr&&i.st===0&&S.ph!=='off'):[];
  const cards=pend.map(i=>`<div class="card cci" style="background:linear-gradient(120deg,color-mix(in srgb,${esc(T(i.id).c1)} 38%,var(--pn2)),var(--pn))"><div style="display:flex;align-items:center;gap:12px">${badge(i.id,44)}<div class="grow"><div class="lab">A bigger school calls</div><h3 style="margin:4px 0 2px">${tn(i.id)}</h3><div class="mu sm">Their coach is struggling and they like what you are building. Listening shows up at home.</div></div></div>
    <div class="two"><button class="btn" data-a="ccint" data-v="${i.id}:0">Not interested</button><button class="btn pri" data-a="ccint" data-v="${i.id}:1">Listen</button></div></div>`).join('');
  const lis=C?C.int.filter(i=>i.y===S.yr&&i.st===1&&S.ph!=='off'):[];for(const i of lis)rows.push([`You are listening to ${tn(i.id)}`,'','']);
  if(S.rw&&!S.rw.auto&&(S.ph!=='off'||(typeof isOffRec==='function'&&isOffRec()))&&S.hrs>=10&&S.pool.some(p=>p.b&&p.cm==null&&!p.lo&&!p.sn&&!planCost(p)))rows.push([`${S.hrs} recruiting hours unassigned`,'rauto','','Assign']);
  if((c.cp||0)>=2)rows.push([`${c.cp} coach points to spend`,'pgo','coach','Spend']);
  const st=S.staff;if(st&&S.ph!=='off')for(const k of ['oc','dc'])if(st.watch&&st.watch[k]===S.yr&&st[k]&&st[k].rz!==S.yr)rows.push([`Schools are asking about your ${k.toUpperCase()} ${esc(st[k].n)}`,'pgo','staff','Staff']);
  return cards+(rows.length?`<div class="card todo">${rows.map(([t,a,v,b])=>`<div class="tdr"><span class="grow">${t}</span>${a?`<button class="btn sm" data-a="${a}" data-v="${v}">${b}</button>`:''}</div>`).join('')}</div>`:'')}
/* ----- settings: sim sliders ----- */
function sliderCard(){return `<h2>Sim sliders</h2><div class="card">${SLD.map(d=>{const v=cl(+setting(d.k),0,4);return `<div class="sldr"><div class="slh"><span class="lab">${d.n}</span><b id="slv-${d.k}">${d.lv[v]}</b></div><input type="range" min="0" max="4" step="1" value="${v}" data-sl="${d.k}" aria-label="${d.n}"><p class="mu sm">${d.h}</p></div>`}).join('')}
  <p class="mu sm" style="margin:4px 0 10px">Normal keeps the game as tuned. Sliders sit on top of the difficulty level and can change any time.</p><button class="btn sm" data-a="slreset">Reset to Normal</button></div>`}
if(typeof document!=='undefined'){const slv=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.sl||!S||!S.set)return null;const d=SLD.find(x=>x.k===t.dataset.sl);if(!d)return null;const v=cl(+t.value,0,4),b=document.getElementById('slv-'+d.k);if(b)b.textContent=d.lv[v];return[d,v]};
  document.addEventListener('input',slv);document.addEventListener('change',e=>{const r=slv(e);if(!r)return;S.set[r[0].k]=r[1];save()})}
/* ----- actions (from progAct) ----- */
function careerAct(a,v){
  if(a==='ccday'){const n=ccDay();UI.anim=1;save();render();toast(n?`${n} job${n>1?'s':''} filled overnight`:'Nobody hired today');return true}
  if(a==='ccall'){UI.ccAll=1;render();return true}
  if(a==='ccint'){const [id,y]=String(v).split(':');if(ccInterest(+id,y==='1')){save();render();toast(y==='1'?'You took the call':'You told them no')}return true}
  if(a==='sthire'){const e=hireCoord(+v);if(e)toast(e);else{save();render();toast('Coordinator hired')}return true}
  if(a==='straise'){const e=giveRaise(v);if(e)toast(e);else{save();render();toast('Raise given')}return true}
  if(a==='slreset'){for(const d of SLD)S.set[d.k]=2;save();render();toast('Sliders reset');return true}
  return false}
const CCSS=`.seg.p5 button{font-size:13px;letter-spacing:.02em;padding:0 1px}
.stf .sth{display:flex;align-items:center;gap:12px}.stf .sth .grow{flex:1;min-width:0}.stf h3{margin:4px 0 6px}.av.sta{font-size:20px;background:var(--pn3);color:var(--gold);border-color:var(--ln2)}
.str{flex:none;text-align:center}.str b{display:block;font:800 30px/1 var(--d)}.str span{font:700 10px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}
.perk{margin:10px 0 4px;padding:9px 11px;border-radius:12px;background:color-mix(in srgb,var(--gold) 12%,var(--pn3));border:1px solid var(--ln)}.perk b{display:block;font:800 16px/1.1 var(--d);text-transform:uppercase;color:var(--gold)}.perk span{font-size:14px}
.stf.vac{opacity:.8;border-style:dashed}
.cnd{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);margin-bottom:6px}.cnd .grow{flex:1;min-width:0}.cnd .t{font:800 17px/1.1 var(--d);text-transform:uppercase}.cnd .s{font-size:13px;color:var(--mu);margin-top:3px}.cnd .s b{color:var(--ink)}.cnd .btn{flex:none;min-height:44px;min-width:64px}
.cci{margin-top:12px}.cci .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.cci .btn{min-height:46px}
.todo{margin-top:12px;padding:6px 14px}.tdr{display:flex;align-items:center;gap:10px;min-height:48px;font:700 15px/1.2 var(--d);text-transform:uppercase;letter-spacing:.02em}.tdr+.tdr{border-top:1px solid var(--ln)}.tdr .grow{flex:1;min-width:0}.tdr .btn{flex:none;min-height:44px}
.sldr{margin-bottom:6px}.sldr+.sldr{border-top:1px solid var(--ln);padding-top:10px}.slh{display:flex;align-items:baseline;justify-content:space-between}.slh b{font:800 16px/1 var(--d);text-transform:uppercase;color:var(--gold)}
.sldr input[type=range]{width:100%;height:44px;margin:2px 0 0;accent-color:var(--gold);background:transparent}.sldr p{margin:0 0 8px}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=CCSS;document.head.appendChild(st)}
