/* ---------- roster control and schedule builder: views and actions ----------
   Player card: a Manage block (depth: start him / up / down, position change, suspend, release).
   Team > Manage roster (rseg 'man'): compact list by position, multi-select, "Suggest cuts", one confirmation for all.
   Release confirmation: rmConfirm() (UI.cut = {ids}), drawn over whatever screen asked for it.
   Schedule builder: Coach Central > Schedule > Edit schedule (UI.hk 'sbld', preseason) and the offseason step
   'Next season's schedule'. UI.sbw = the week open in the builder, UI.sbh = 1 home / 0 away for the next pick,
   UI.sbc = conference filter, UI.sbU = one level of undo (screen state, not saved). */
const rmB=(a,v,t,o)=>`<button class="btn sm rmb ${(o&&o.c)||''}" data-a="${a}" data-v="${esc(String(v))}" ${o&&o.dis?'disabled':''}${o&&o.lbl?` aria-label="${esc(o.lbl)}"`:''}>${t}</button>`;
function rmCard(x){if(S.live)return '';const inj=x.inj>0,L=depth(x.p).map(p=>p.i),i=L.indexOf(x.i),n=START[x.p]||1,off=S.ph==='off';
  const dep=inj?`<p class="sm mu" style="margin:6px 0">Injured players drop off the depth chart until healthy.</p>`:`<div class="rmrow"><span class="grow sm">${i<0?'Off the chart':`#${i+1} at ${x.p}`}${i>=0&&i<n?' · <b class="W">starting</b>':''}</span>
    ${rmB('rmdep',x.i+':top',i===0?'At the top':'Start him',{dis:i<=0,c:i>0&&i>=n?'pri':''})}${rmB('rmdep',x.i+':up','▲',{dis:i<=0,lbl:'Move up the depth chart'})}${rmB('rmdep',x.i+':down','▼',{dis:i<0||i>=L.length-1,lbl:'Move down the depth chart'})}</div>`;
  const tos=PMV[x.p]||[],moved=x.pmv===S.yr;
  const pos=tos.length?`<div class="lab rml">Position</div><div class="rmrow">${moved?`<span class="sm mu grow">Moved from ${esc(x.pfr||'')} this year. One change a year.</span>`:tos.map(t=>rmB('rmpos',x.i+':'+t,'To '+t,{dis:!!posMoveWhy(x,t)})).join('')}</div>${moved?'':`<p class="sm mu" style="margin:4px 0 0">He drops 3 overall while he learns the spot.</p>`}`:'';
  const sus=off?'':`<div class="lab rml">Discipline</div><div class="rmrow">${susOn(x)?`<span class="sm grow">Suspended for this week’s game.</span>${rmB('rmsus',x.i,'Lift')}`:`<span class="sm mu grow">${uGame()?'Sits this week’s game unless you run out of bodies.':'No game this week.'}</span>${rmB('rmsus',x.i,'Suspend',{dis:!uGame()})}`}</div>`;
  return `<div class="pcs rmc"><div class="lab">Manage</div>${dep}${pos}${sus}<button class="btn wide rmcut" data-a="rmcut" data-v="${x.i}">${ico('x',18)} Release from team</button></div>`}
/* ----- release confirmation ----- */
function rmConfirm(){const c=UI.cut;if(!c||!S||S.live)return '';const f=cutInfo(c.ids);if(!f.L.length){UI.cut=null;return ''}const N=f.L.length,one=N===1;
  const who=f.L.slice(0,8).map(p=>`<div class="li">${obx(p)}<div class="grow"><div class="t">${esc(p.f+' '+p.l)}</div><div class="s"><b class="pp">${p.p}</b> ${yrl(p)}${f.st.includes(p)?' · Starter':''}</div></div></div>`).join('')+(N>8?`<div class="li mu">+${N-8} more</div>`:'');
  const fx=[];const gain=f.spA-f.spB;
  fx.push(gain>0?`Frees ${gain} scholarship${gain>1?'s':''}: room for <b>${f.spA}</b> signees in this class (was ${f.spB}).`:f.sr===N&&S.ph!=='off'?`${one?'He is a senior, so this':'They are seniors, so this'} frees no room in this recruiting class.`:`Class space stays at ${f.spB}${f.spB>=25?' (the most a class can hold)':''}.`);
  if(f.off||f.def)fx.push(`Cutting a starter mid-season shakes the locker room: <b class="L">−1 ${[f.off?'offense':'',f.def?'defense':''].filter(Boolean).join(' and ')}</b> for this week’s game.`);
  if(f.st.length||f.L.some(p=>p.o>=75))fx.push('It will make the news around the league.');
  fx.push(`${one?'He leaves':'They leave'} the program for good. Another school may pick ${one?'him':'them'} up in the portal.`);
  return `<div class="shade rmsh" data-a="rmno"></div><div class="psheet rmcf" role="dialog" aria-label="Release players"><div class="grab"></div>
  <div class="rmt">Release ${one?esc(f.L[0].f+' '+f.L[0].l):N+' players'}?</div><div class="list">${who}</div>
  ${f.why?`<div class="card rmblk"><b class="L">Can’t do that.</b> ${esc(f.why)}</div>`:`<ul class="why rmfx">${fx.map(x=>`<li>${x}</li>`).join('')}</ul>`}
  <div class="rmact"><button class="btn" data-a="rmno">Keep ${one?'him':'them'}</button><button class="btn rmdng" data-a="rmyes" ${f.why?'disabled':''}>Release${one?'':' '+N}</button></div></div>`}
/* ----- Team > Manage roster ----- */
const RMG=[['ALL','All'],['QB','QB'],['RB','RB'],['REC','WR/TE'],['OL','OL'],['DL','DL'],['LB','LB'],['DB','DB'],['SP','K/P']];
// cut-down suggestions: backups at positions with extras first, then walk-ons, lowest rated first; never past the limits
function rmSuggest(){const out=[],cnt={};for(const p of S.ros)cnt[p.p]=(cnt[p.p]||0)+1;
  const st=new Set(POS.flatMap(q=>starters(q).map(x=>x.i))),sc=p=>(cnt[p.p]>NEED[p.p]?0:1000)+(p.wo?0:500)+p.o+p.pt;
  const L=S.ros.filter(p=>!st.has(p.i)&&(S.ph==='off'||p.y<4)).sort((a,b)=>sc(a)-sc(b));
  for(const p of L){if(out.length>=5)break;if(cnt[p.p]<=NEED[p.p]&&!p.wo)continue;if(cutBlock(out.concat(p.i)))continue;out.push(p.i);cnt[p.p]--}return out}
function rmView(){ensureAll();const f=UI.rmF||'ALL',sel=new Set(UI.rmSel||[]),pos=PGRP[f]||POS,st=new Set(POS.flatMap(q=>starters(q).map(x=>x.i)));
  const sp=Math.max(0,spotsLeft()),off=S.ph==='off';
  const head=`<div class="card rmhd"><div class="stats3"><div><b>${S.ros.length}</b><span>Players</span></div><div><b class="${sp?'W':''}">${sp}</b><span>Open spots</span></div><div><b>${off?ROSTER_MAX:ROS_MIN}</b><span>${off?'Roster cap':'Minimum'}</span></div></div>
    <p class="mu sm" style="margin:10px 0 0">${off?'Cut-down day: trim the roster before the new season. Every release opens a spot for this recruiting class.':'Releases work during the season too. Each one frees a scholarship for the class you are recruiting.'} Tap players to select them.</p></div>`;
  const grp=q=>{const L=S.ros.filter(p=>p.p===q).sort((a,b)=>b.o-a.o),m=posMin(q);if(!L.length)return '';
    return `<div class="rmph"><b>${q}</b><span class="${L.length<=m?'L':L.length<NEED[q]?'Gd':'mu'}">${L.length} · need ${NEED[q]} · min ${m}</span></div><div class="list">${L.map(p=>{const on=sel.has(p.i);
      return `<button class="li rmli ${on?'on':''}" data-a="rmsel" data-v="${p.i}" aria-pressed="${on}"><span class="rmck">${on?ico('check',16):''}</span>${obx(p)}<div class="grow"><div class="t">${esc(p.f+' '+p.l)}</div><div class="s">${yrl(p)} · pot ${p.pt}${st.has(p.i)?' · <b>Starter</b>':''}${p.wo?' · Walk-on':''} ${stChips(p)}</div></div></button>`}).join('')}</div>`};
  const bar=`<div class="rmbar"><span class="grow"><b>${sel.size}</b> selected</span>${sel.size?rmB('rmclr',0,'Clear'):rmB('rmsug',0,'Suggest cuts')}<button class="btn sm pri rmb" data-a="rmmany" ${sel.size?'':'disabled'}>Release${sel.size?' '+sel.size:''}</button></div>`;
  return `${head}<div class="chips" style="margin-top:12px">${RMG.map(([k,n])=>`<button class="chip ${f===k?'on':''}" data-a="rmf" data-v="${k}">${n}</button>`).join('')}</div>${pos.map(grp).join('')}${bar}`}

/* ----- schedule builder ----- */
function sbEntry(){if(!S||UI.sid!=null&&UI.sid!==S.u)return '';
  if(S.ph==='off'){if(!sbOffOk())return '';return `<div class="card sbent"><div class="grow"><div class="lab">${S.yr+1} season</div><b>Build next season’s schedule</b><span class="mu sm">Pick your non-conference opponents in the offseason steps.</span></div><button class="btn sm pri rmb" data-a="sbgo">Open</button></div>`}
  if(!sbOpen())return S.ph==='reg'?`<p class="mu sm sbnote">${ico('lock',14)} The schedule locks once the season’s first games are played. Build next year’s in the offseason.</p>`:'';
  return `<div class="card sbent"><div class="grow"><div class="lab">Preseason</div><b>Edit your schedule</b><span class="mu sm">Choose non-conference opponents, dates and home or away before Week 0 kicks off.</span></div><button class="btn sm pri rmb" data-a="sbgo">Edit</button></div>`}
const sbRate=id=>Math.round((T(id).off+T(id).def)/2);
function sbRow(W,w,from){const U=S.u,g=sbOf(W,w,U),wl=W.length>12?w:w+1,open=sbWeekOk(W,w,from);
  if(!g){const can=open&&w<W.length-1;return `<${can?'button':'div'} class="li sbr sbo ${UI.sbw===w?'me':''}" ${can?`data-a="sbwk" data-v="${w}"`:''}><div class="wk"><span class="lab">Wk</span><b>${wl}</b></div><div class="grow"><div class="t mu">Open date</div><div class="s">${can?'Move a game here':'Bye'}</div></div>${can?ico('chev',18):''}</${can?'button':'div'}>`}
  const op=oth(g,U),ed=open&&sbEditable(g),sk=sbStake(op),home=g.h===U;
  const sub=g.rv?esc(T(g.h).tr||'Rivalry'):g.c?'Conference':`${sk.k} · rating ${sbRate(op)}`;
  return `<${ed?'button':'div'} class="li sbr ${UI.sbw===w?'me':''} ${ed?'':'sbl'}" ${ed?`data-a="sbwk" data-v="${w}"`:''}><div class="wk"><span class="lab">Wk</span><b>${wl}</b></div>${badge(op,34)}<div class="grow"><div class="t">${home?'vs':'@'} ${rkTag(op)}${tn(op)}</div><div class="s">${sub}</div></div>${ed?`<span class="tag ${sk.c?'sbk'+sk.c:''}">${esc(sk.k)}</span>${ico('chev',18)}`:`<span class="sblk" aria-label="Locked">${ico('lock',16)}</span>`}</${ed?'button':'div'}>`}
function sbSum(W){const U=S.u,G=W.flatMap(wk=>wk.filter(hasU)),nc=G.filter(g=>!g.c),h=G.filter(g=>g.h===U).length,ops=G.map(g=>oth(g,U)),avg=ops.length?Math.round(ops.reduce((s,o)=>s+sbRate(o),0)/ops.length):0;
  return `<div class="card stats3 sbsum"><div><b>${G.length}</b><span>Games</span></div><div><b>${h}-${G.length-h}</b><span>Home-away</span></div><div><b>${avg}</b><span>Opp. rating</span></div></div>`}
function sbView(){const W=sbW();if(!W)return `<div class="card empty"><p class="mu" style="margin:0">The schedule can’t be changed right now.</p></div>`;
  const from=sbFrom(),w=UI.sbw;if(w!=null&&w>=0&&w<W.length)return sbWeek(W,w,from);
  const ok=sbOpen();
  return `${sbSum(W)}<p class="mu sm sbp" style="margin:10px 2px">${ok?`Tap a non-conference game or an open date. Conference and rivalry games ${ico('lock',13)} are set by the league.`:'Locked: the season is under way.'}</p>
  ${UI.sbU&&ok?`<button class="btn sm gh wide rmb" style="margin-bottom:8px" data-a="sbundo">${ico('arrowL',16)} Undo last change</button>`:''}<div class="list">${W.map((_,i)=>sbRow(W,i,ok?from:99)).join('')}</div>`}
function sbOppRows(W,w,from,uh){const U=S.u,cf=UI.sbc==null?-1:+UI.sbc,ok=[],no=[];
  for(const t of S.T){const x=t.id;if(x===U||sameCf(x,U)||(cf>=0&&t.cf!==cf))continue;const g=sbOf(W,w,U),cur=g&&oth(g,U)===x;if(cur)continue;
    let C=UI._sbc;if(!C||C.W!==W||C.w!==w||C.uh!==uh||C.f!==from)C=UI._sbc={W,w,uh,f:from,m:new Map()};let r=C.m.get(x);if(!r){r=schPlace(W,{wS:w,wT:w,x,uh},from);C.m.set(x,r)}(r.err?no:ok).push({x,r})}
  ok.sort((a,b)=>sbRate(b.x)-sbRate(a.x));
  const row=({x,r})=>{const sk=sbStake(x),busy=sbOf(W,w,x),n=r.notes||[];const how=r.err?esc(r.err):busy?`Swaps out of their ${esc(T(oth(busy,x)).ab)} game`:n.length?'Free that week · trades a date':'Free that week';
    return `<button class="li sbop ${r.err?'dim':''}" ${r.err?'disabled':`data-a="sbpick" data-v="${x}"`}>${badge(x,34)}<div class="grow"><div class="t">${rkTag(x)}${tn(x)}</div><div class="s">${esc(cfs(T(x).cf))} · ${recStr(x)} · ${how}</div></div><div class="sbst"><span class="tag ${sk.c?'sbk'+sk.c:''}">${esc(sk.k)}</span><span class="sbm"><i style="width:${cl((sbRate(x)-50)/45*100,6,100)}%"></i></span></div></button>`};
  return `<div class="list">${ok.map(row).join('')||'<div class="li mu">Nobody fits this week</div>'}</div>${no.length?`<details class="how sbno"><summary>Not available (${no.length})</summary><div class="list">${no.map(row).join('')}</div></details>`:''}`}
function sbWeek(W,w,from){const U=S.u,g=sbOf(W,w,U),wl=(W.length>12)?w:w+1,uh=UI.sbh??(g?(g.h===U?1:0):1),cs=allCfs().filter(c=>c!==T(U).cf||c===CF_IND);
  const back=S.ph==='off'?`<button class="btn sm gh rmb" data-a="sbclose">${ico('arrowL',16)} All weeks</button>`:'';
  if(!g){const mine=[];W.forEach((wk,i)=>{const x=wk.find(hasU);if(x&&sbEditable(x)&&sbWeekOk(W,i,from)){const r=schPlace(W,{wS:i,wT:w,x:oth(x,U),uh:x.h===U},from);mine.push({i,x,r})}});
    return `${back}<div class="card sbwh"><div class="lab">Week ${wl}</div><div class="sbwn">Open date</div><p class="mu sm" style="margin:0">Move one of your non-conference games here. Then you can change the opponent.</p></div>
    <div class="list" style="margin-top:10px">${mine.map(({i,x,r})=>{const op=oth(x,U);return `<button class="li sbop ${r.err?'dim':''}" ${r.err?'disabled':`data-a="sbmove" data-v="${i}"`}>${badge(op,34)}<div class="grow"><div class="t">${x.h===U?'vs':'@'} ${tn(op)}</div><div class="s">Now week ${W.length>12?i:i+1} · ${r.err?esc(r.err):'Move here'}</div></div></button>`}).join('')||'<div class="li mu">No games can move</div>'}</div>`}
  const op=oth(g,U),sk=sbStake(op);
  return `${back}<div class="card sbwh" style="--fb:${esc(T(op).c1)}"><div class="sbwt">${badge(op,52)}<div class="grow"><div class="lab">Week ${wl} · non-conference</div><div class="sbwn">${g.h===U?'vs':'@'} ${tn(op)}</div><div class="mu sm">${esc(sk.s)} · ${recStr(op)}</div></div></div>
    <div class="seg sbha" style="margin:12px 0 0"><button class="${g.h===U?'on':''}" data-a="sbflip" data-v="${g.h===U?'':1}">Home</button><button class="${g.h!==U?'on':''}" data-a="sbflip" data-v="${g.h!==U?'':1}">Away</button></div></div>
  <h2>Pick an opponent</h2><p class="mu sm" style="margin:-4px 2px 8px">New games are ${uh?'at home':'on the road'}. Strongest first.</p>
  <div class="chips">${[-1,...cs].map(c=>`<button class="chip ${(UI.sbc==null?-1:+UI.sbc)===c?'on':''}" data-a="sbcf" data-v="${c}">${c<0?'All':esc(cfs(c))}</button>`).join('')}</div>
  ${sbOppRows(W,w,from,!!uh)}`}
offStep({k:'nsched',n:'Next season’s schedule',at:90,when:()=>sbOffOk(),v:(o,nx)=>{const W=sbW();
  if(!W)return `<h1>${S.yr+1} schedule</h1><div class="card"><p style="margin:0 0 10px">Your conference schedule and rivalry game are set by the league. The non-conference games are yours to pick: who, which week, home or away.</p><button class="btn pri wide" data-a="sbgen">${ico('season',18)} Set my non-conference games</button><p class="mu sm" style="margin:10px 0 0">Skip it and the league fills them in at kickoff.</p></div>${nx()}`;
  return `<h1 style="margin-bottom:8px">${S.yr+1} schedule</h1>${sbView()}${UI.sbw==null?nx():''}`}});
function sbDo(r,msg,keep){if(!r||r.err){toast(r&&r.err?r.err:'That change does not fit');return true}const W0=sbW();if(!sbApply(r)){toast('That change does not fit');return true}
  UI.sbU=W0;if(!keep)UI.sbw=null;UI.anim=1;save();render();const n=(r.notes||[]).length;toast(msg+(n?` · ${n} other game${n>1?'s':''} reshuffled`:''));const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0;return true}

/* ----- actions ----- */
function rmAct(a,v){if(!S||S.live)return false;
  if(a==='rmcut'){UI.cut={ids:[+v]};UI.open=null;render();return true}
  if(a==='rmmany'){if((UI.rmSel||[]).length){UI.cut={ids:UI.rmSel.slice()};render()}return true}
  if(a==='rmno'){UI.cut=null;render();return true}
  if(a==='rmyes'){const c=UI.cut;UI.cut=null;if(!c){render();return true}const r=cutPlayers(c.ids);if(r.err){toast(r.err);render();return true}
    UI.rmSel=(UI.rmSel||[]).filter(i=>!c.ids.includes(i));save();render();const n=r.inf.L.length;toast(n===1?`${r.inf.L[0].f} ${r.inf.L[0].l} released`:`${n} players released`);return true}
  if(a==='rmsel'){const s=new Set(UI.rmSel||[]),i=+v;s.has(i)?s.delete(i):s.add(i);UI.rmSel=[...s];render();return true}
  if(a==='rmclr'){UI.rmSel=[];render();return true}
  if(a==='rmsug'){UI.rmSel=rmSuggest();render();toast(UI.rmSel.length?`${UI.rmSel.length} suggested: lowest rated backups where you have extras`:'No obvious cuts');return true}
  if(a==='rmf'){UI.rmF=v;render();return true}
  if(a==='rmdep'){const [id,h]=String(v).split(':');if(depthMove(+id,h)){save();render();toast(h==='top'?'Moved to the top of the depth chart':'Depth chart updated')}return true}
  if(a==='rmpos'){const [id,to]=String(v).split(':'),p=S.ros.find(x=>x.i===+id);if(!p)return true;const why=posMoveWhy(p,to);if(why){toast(why);return true}
    if(movePos(p.i,to)){save();render();toast(`${p.f} ${p.l} moves to ${to}`)}else toast('He can’t move right now');return true}
  if(a==='rmsus'){const p=S.ros.find(x=>x.i===+v);if(p&&suspend(p.i)){calcUR();save();render();toast(susOn(p)?`${p.f} ${p.l} sits this week`:'Suspension lifted')}return true}
  // schedule builder
  if(a==='sbgo'){if(S.ph==='off'){if(!sbOffOk())return true;const L=offSteps(),i=L.findIndex(s=>s.k==='nsched');if(i>=0){S.off.step=i;UI.tab='home';UI.pg=null;UI.sbw=null;UI.anim=1;save();render();mnScroll0()}return true}
    if(!sbOpen()){toast('The schedule is locked for this season');return true}UI.tab='home';UI.pg='home';UI.hk='sbld';UI.sbw=null;UI.sbU=null;UI.anim=1;render();mnScroll0();return true}
  if(a==='sbgen'){if(sbOffOk()){sbEnsure();UI.sbU=null;save();render()}return true}
  if(!sbOpen()||!sbW()){if(/^sb/.test(a)){render();return true}return false}
  const W=sbW(),from=sbFrom();
  if(a==='sbwk'){UI.sbw=+v;UI.sbc=null;const g=sbOf(W,+v,S.u);UI.sbh=g?(g.h===S.u?1:0):1;UI.anim=1;render();mnScroll0();return true}
  if(a==='sbclose'){UI.sbw=null;UI.anim=1;render();return true}
  if(a==='sbcf'){UI.sbc=+v<0?null:+v;render();return true}
  if(a==='sbflip'){if(!v)return true;const w=UI.sbw;UI.sbh=UI.sbh?0:1;return sbDo(schFlip(W,w,from),'Home and away switched',1)}
  if(a==='sbpick'){const w=UI.sbw,x=+v;return sbDo(schPlace(W,{wS:w,wT:w,x,uh:!!UI.sbh},from),`Week ${W.length>12?w:w+1}: ${T(x).n}`)}
  if(a==='sbmove'){const wS=+v,wT=UI.sbw,g=sbOf(W,wS,S.u);if(!g)return true;return sbDo(schPlace(W,{wS,wT,x:oth(g,S.u),uh:g.h===S.u},from),`Moved to week ${W.length>12?wT:wT+1}`)}
  if(a==='sbundo'){const B=UI.sbU;if(B&&schValid(B,W,from)){if(S.ph==='off')S.nsch.W=B;else S.sch=B;UI.sbU=null;save();render();toast('Change undone')}return true}
  return false}
Object.assign(IC,{lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',check:IC.check||'<path d="m5 12 5 5 9-10"/>',x:IC.x||'<path d="M6 6l12 12M18 6 6 18"/>',pen:IC.pen||'<path d="M4 20h4L19 9l-4-4L4 16z"/>'});
const RMCSS=`
.rmc .rmrow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}
.rmc .rml{margin-top:12px}
.btn.rmb{min-height:44px;min-width:44px}
.rmcut{margin-top:14px;color:var(--loss);border-color:color-mix(in srgb,var(--loss) 45%,var(--ln2));background:color-mix(in srgb,var(--loss) 10%,var(--pn3))}
.rmt{margin:4px 0 10px;font:800 24px/1.05 var(--d);text-transform:uppercase}
.sbwn{margin:4px 0;font:800 24px/1.05 var(--d);text-transform:uppercase}
.sbp svg{display:inline-block;vertical-align:-2px}
.rmfx{margin:12px 0 4px;padding-left:18px;font-size:14.5px;line-height:1.35}.rmfx li{margin:6px 0}
.rmblk{margin-top:12px;font-size:14.5px}
.rmact{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.rmact .btn{min-height:50px}
.btn.rmdng{background:linear-gradient(180deg,#c8372c,#8f1d16);border-color:#e0574b;color:#fff}
.rmhd .stats3{margin:0}
.rmph{display:flex;justify-content:space-between;align-items:baseline;margin:14px 2px 6px}.rmph b{font:800 18px/1 var(--d);text-transform:uppercase}.rmph span{font:700 13px/1 var(--d);text-transform:uppercase;letter-spacing:.05em}.rmph .mu{color:var(--mu)}
.rmli{gap:10px}.rmli.on{background:color-mix(in srgb,var(--loss) 14%,var(--pn))}
.rmck{flex:none;width:26px;height:26px;border-radius:8px;border:2px solid var(--ln2);display:grid;place-items:center;color:#fff}.rmli.on .rmck{background:var(--loss);border-color:var(--loss)}
.rmbar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;gap:8px;margin:12px -4px 0;padding:8px 10px;border-radius:14px;background:rgba(12,18,16,.96);border:1px solid var(--ln2);box-shadow:0 -8px 20px rgba(0,0,0,.5)}
.rmbar .grow{font:700 15px/1 var(--d);text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}.rmbar b{color:var(--ink);font-size:20px}
.sbent{display:flex;align-items:center;gap:12px;margin-bottom:12px;border-color:color-mix(in srgb,var(--gold) 40%,var(--ln))}.sbent .grow{display:flex;flex-direction:column;gap:3px;min-width:0}.sbent b{font:800 19px/1.05 var(--d);text-transform:uppercase}
.sbnote{display:flex;align-items:center;gap:6px;margin:0 2px 10px}
.sbsum{margin:0}
.sbr .wk{flex:none;width:34px;text-align:center}.sbr .wk b{display:block;font:800 20px/1 var(--d)}
.sbr.sbl{opacity:.72}.sblk{color:var(--mu2);display:grid;place-items:center;width:28px}
.sbr.sbo .t{font-size:16px;letter-spacing:.06em}
.tag.sbky{background:color-mix(in srgb,var(--gold) 22%,var(--pn3));color:#ffe8a8;border-color:color-mix(in srgb,var(--gold) 45%,transparent)}
.tag.sbko{background:color-mix(in srgb,var(--loss) 16%,var(--pn3));color:#ffd1cb}
.tag.sbkg{background:color-mix(in srgb,var(--win) 16%,var(--pn3));color:#c9ffdd}
.tag.sbkm{color:var(--mu)}
.sbop.dim{opacity:.5}.sbop .s{white-space:normal}
.sbst{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.sbm{display:block;width:54px;height:5px;border-radius:3px;background:var(--pn3);overflow:hidden}.sbm i{display:block;height:100%;background:var(--gold)}
.sbwh{background:linear-gradient(115deg,color-mix(in srgb,var(--fb,var(--tc)) 45%,#000),var(--pn) 70%)}
.sbwt{display:flex;align-items:center;gap:12px}
.sbha button{min-height:44px}
.sbno{margin-top:12px}.sbno summary{min-height:44px;display:flex;align-items:center}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=RMCSS;document.head.appendChild(st)}
