/* ---------- program depth views: development plans, fall camp battles, the portal window, job offers ----------
   Logic lives in 37-devplans.js, 38-camp.js, 72-portal.js and 73-jobs.js. This file draws them and handles their taps
   (pdAct, called from act()). Screen state only: UI.dvg (Development filter), UI.ptp (portal position filter),
   UI.jb (job offer sheet), UI.ptt (last talk result), UI.cbj (battle just decided by camp, for the reveal). */
TEAMP.dev='Development';HUBP.camp='Fall camp';
const pdNm=p=>esc(p.f+' '+p.l);
const pdOb=(o,sm)=>`<span class="ob${sm?' pd-obs':''}" style="--o:${tier(o)}">${o}</span>`;

/* ----- development ----- */
function dvChips(p){const a=dvProj(p);if(a.length<2)return '<span class="dv-pc now"><i>SR</i><b>'+p.o+'</b></span><span class="mu sm" style="align-self:center">Final season</span>';
  return a.map((x,i)=>`${i?'<em>›</em>':''}<span class="dv-pc ${i?'':'now'}" style="--o:${tier(x.o)}"><i>${i?YR[x.y]:'Now'}</i><b>${x.o}</b></span>`).join('')}
function dvCard(x){const f=dvFo(x),O=dvOpts(x),a=dvProj(x),last=a[a.length-1];
  return `<div class="pcs dvc"><div class="lab">Development plan</div>
  <div class="dv-fo">${O.map(k=>`<button class="${f===k?'on':''}" data-a="dvfo" data-v="${x.i}:${k}">${esc(dvName(k,x.p))}</button>`).join('')}</div>
  <p class="mu sm" style="margin:8px 0 10px">${esc(DVF[f].h)}</p>
  <div class="dv-pj">${dvChips(x)}</div>
  <p class="mu sm" style="margin:8px 0 0">${x.y>=4?'He is in his last year.':`Projected overall at the start of each season, from his potential (${last.pt}), ${TRAITS[x.dt||0].toLowerCase()} development and this plan.`}</p></div>`}
const DVG=[['ST','Starters'],['YNG','Young'],['QB','QB'],['RB','RB'],['REC','WR/TE'],['OL','OL'],['DL','DL'],['LB','LB'],['DB','DB'],['SP','K/P']];
function dvView(){ensureAll();const g=UI.dvg||'ST',st=new Set(POS.flatMap(q=>starters(q).map(x=>x.i))),set=S.ros.filter(p=>dvFo(p)!=='bal').length;
  let L=g==='ST'?POS.flatMap(q=>starters(q)):g==='YNG'?S.ros.filter(p=>p.y<=2).sort((a,b)=>b.pt-a.pt).slice(0,24):(PGRP[g]||[]).flatMap(q=>depth(q,1));
  const SC=dvSucc(),SL={ready:['Ready','g'],close:['Close','y'],gap:['Gap','b']};
  const succ=SC.length?`<div class="list">${SC.map(s=>{const [l,c]=SL[s.st];return `<button class="li pr" data-a="pl" data-v="${(s.nx||s.out).i}">${pdOb(s.out.o)}<div class="grow" style="min-width:0"><div class="t"><b class="pp">${s.pos}</b> ${pdNm(s.out)}</div><div class="s">${s.why} · ${s.nx?`then ${yrl(s.nx)} ${esc(s.nx.l)} (${s.po})`:'nobody behind him'}</div></div><span class="tag ${c}">${l}</span></button>`}).join('')}</div>
    <p class="mu sm" style="margin:8px 2px 0">The number is the next man’s projected overall next year. Ready: within 2 of the starter he replaces. Gap: recruit or use the portal.</p>`
    :'<div class="card empty"><p class="mu" style="margin:0">No starter is due to leave after this season.</p></div>';
  const rows=L.map(p=>{const a=dvProj(p),f=dvFo(p);return `<button class="li pr" data-a="pl" data-v="${p.i}">${obx(p)}<div class="grow" style="min-width:0"><div class="t">${pdNm(p)}</div><div class="s"><b class="pp">${p.p}</b> ${yrl(p)}${st.has(p.i)&&g!=='ST'?' · Starter':''} · <span class="${f==='bal'?'':'dv-on'}">${esc(dvName(f,p.p))}</span></div></div><span class="dv-mini">${a.length>1?a.slice(1).map(x=>`<b style="color:${tier(x.o)}">${x.o}</b>`).join('<i>›</i>'):'<i>Sr</i>'}</span>${potb(p)}</button>`}).join('');
  return `<div class="card"><div class="lab">Development plans</div><p class="mu sm" style="margin:6px 0 10px">Give a player a focus and it tilts how he grows. Balanced changes nothing, so you can leave anyone alone. ${set} of ${S.ros.length} have a focus.</p>
  <div class="acts pd-acts"><button class="btn" data-a="dvauto">Let the staff choose</button><button class="btn gh" data-a="dvclr" ${set?'':'disabled'}>Reset all</button></div></div>
  <h2>Succession</h2>${succ}
  <h2>Plans and projections</h2><div class="chips">${DVG.map(([k,n])=>`<button class="chip ${g===k?'on':''}" data-a="dvg" data-v="${k}">${n}</button>`).join('')}</div>
  <div class="thd"><span style="width:44px">Ovr</span><span class="grow">Player · focus</span><span>By year</span><span style="width:40px;text-align:center">Pot</span></div>
  <div class="list">${rows||'<div class="li mu">Nobody here</div>'}</div><p class="mu sm" style="margin-top:10px;text-align:center">Tap a player to set his plan. Numbers are his projected overall at the start of each coming season.</p>`}
function dvTeamRow(){const set=S.ros.filter(p=>dvFo(p)!=='bal').length,gap=dvSucc().filter(s=>s.st==='gap').length;
  return {v:'team:dev',ic:'bolt',n:'Development',s:`${set?set+' player plans':'Player plans and projections'} · ${gap?gap+' succession gap'+(gap>1?'s':''):'succession'}`,tag:gap||'',tt:'y'}}

/* ----- fall camp ----- */
function cbHubRow(){const n=cbOpen().length;if(!n)return null;return {v:'home:camp',ic:'whistle',n:'Fall camp',s:`${n} battle${n>1?'s':''} to settle before the opener`,tag:n,tt:'y',hot:1}}
function cbHubFeat(){const L=cbOpen();if(!L.length)return null;const x=L[0],A=cbP(x.a),B=cbP(x.b);
  return {k:`${ico('whistle',14)} Fall camp`,t:`${x.pos} battle: ${esc(A.l)} or ${esc(B.l)}`,s:`${L.length} job${L.length>1?'s are':' is'} too close to call. Name a starter or let camp decide.`,vis:mnBig(L.length,'Gd'),a:'mnrow',v:'home:camp',bg:'#8a6a12',cls:'gold'}}
function cbSide(p,tag){return `<div class="cb-p"><div class="cb-ph">${obx(p)}${potb(p)}</div><div class="cb-n">${esc(p.f)}<br><b>${esc(p.l)}</b></div><div class="mu sm">${yrl(p)} ${trChip(p)}</div>${tag||''}</div>`}
function cbCardV(x,ix){const A=cbP(x.a),B=cbP(x.b);if(!A||!B)return '';const n=START[x.pos];
  const head=`<div class="cb-h"><span class="lab">${x.pos} · ${n>1?'last starting spot':'starter'}</span>${x.st===0?'<span class="tag y">Open</span>':x.st===3?'<span class="tag">Not settled</span>':'<span class="tag g">Settled</span>'}</div>`;
  if(x.st===0)return `<div class="card cb-c">${head}<div class="cb-vs">${cbSide(A,'<span class="tag">Starter now</span>')}<i>vs</i>${cbSide(B,'<span class="tag">Challenger</span>')}</div>
    <div class="cb-b"><button class="btn" data-a="cbpick" data-v="${ix}:${A.i}">Start ${esc(A.l)}</button><button class="btn" data-a="cbpick" data-v="${ix}:${B.i}">Start ${esc(B.l)}</button></div>
    <button class="btn pri wide" data-a="cbcamp" data-v="${ix}">Let camp decide</button></div>`;
  if(x.st===3)return `<div class="card cb-c dim">${head}<p class="mu sm" style="margin:8px 0 0">${pdNm(A)} and ${pdNm(B)} never had it settled. The depth chart decides week to week.</p></div>`;
  const W=cbP(x.w),L=cbP(x.l);if(!W||!L)return '';const jr=UI.cbj===ix;
  return `<div class="card cb-c ${jr?'cb-rv':''}">${head}${x.nt?`<ul class="cb-nt">${x.nt.map((t,i)=>`<li style="animation-delay:${.15+i*.7}s">${esc(t)}</li>`).join('')}</ul>`:''}
    <div class="cb-w" style="animation-delay:${x.nt?1.6:.1}s">${pdOb(W.o)}<div class="grow"><div class="lab Gd">${x.st===2?'Camp winner':'Your starter'}</div><b>${pdNm(W)}</b>${x.up?'<span class="res W">+1 OVR in camp</span>':''}</div></div>
    <p class="sm cb-l" style="animation-delay:${x.nt?2:.2}s">${x.pr?`${pdNm(L)} has your promise: the job is his next year.`:x.g?`<span class="Gd">${pdNm(L)} is unhappy about it.</span> His risk of leaving is up.`:`${pdNm(L)} took it well and stays ready.`}</p>
    ${x.g&&!x.pr&&L.y<4?`<button class="btn wide" data-a="cbprom" data-v="${ix}">Promise ${esc(L.l)} next year’s job</button><p class="mu sm" style="margin:6px 0 0">${promLeft()} promise${promLeft()===1?'':'s'} left this year. Break it and he is likely gone.</p>`:''}</div>`}
function cbView(){const pre=cbPre(),C=pre?cbSync():S.camp;if(!C||C.y!==S.yr||!C.b.length)return `<div class="card empty"><p class="mu" style="margin:0">${pre?'No battles this camp. Every job has a clear starter.':'Fall camp is over. Battles come back next preseason.'}</p></div>`;
  const open=C.b.filter(x=>x.st===0).length;
  return `<p class="mu" style="margin:0 2px 12px">${pre?(open?'These jobs are within two points. Name the starter yourself, or let camp decide. A fair fight upsets the loser less.':'Every battle is settled. The depth chart is set for the opener.'):'How camp turned out this year.'}</p>${C.b.map(cbCardV).join('')}
  ${pre?`<button class="btn gh wide" data-a="mnrow" data-v="team:dep">Open the depth chart</button>`:''}`}

/* ----- transfer portal window (offseason step) ----- */
const ptlFrom=p=>p.fr!=null&&S.T[p.fr]?tn(p.fr):'';
const ptlOv=p=>{const r=rRange(p);return Math.round((r[0]+r[1])/2)};
function ptlTargetCard(p,P){const me=pct(p.ui,p),rv=topRival(p),rp=rv&&rv.id!=null?pct(rv.v,p):0,pit=P.pit[p.i],can=!P.done&&!pit&&P.used<PT_PIT,db=!dbOK(p);
  return `<div class="card pt-t"><div class="pt-h">${pdOb(ptlOv(p))}<div class="grow" style="min-width:0"><div class="t">${pdNm(p)}</div><div class="s"><b class="pp">${p.p}</b> ${YR[cl(p.y|0,1,4)]} · ${'★'.repeat(p.st)}${ptlFrom(p)?' · from '+ptlFrom(p):''}</div></div><button class="pt-x" data-a="ptdrop" data-v="${p.i}" aria-label="Drop ${pdNm(p)}">${ico('x',18)}</button></div>
  <div class="pt-w"><span class="lab">Wants</span>${ptlWant(p).map(k=>`<span class="tag ${pit===k?'t':''}">${esc(PT_PN[k]||GN[k]||k)}</span>`).join('')}${db?`<span class="tag b">Dealbreaker: ${esc(GN[p.db.k]||p.db.k)}</span>`:''}</div>
  <div class="pt-bar"><span>You</span><div class="meter ${me>=100?'':'y'}"><i style="width:${me}%"></i></div><b>${me}%</b></div>
  ${rv&&rv.id!=null?`<div class="pt-bar rv"><span>${esc(T(rv.id).ab)}</span><div class="meter r"><i style="width:${rp}%"></i></div><b>${rp}%</b></div>`:''}
  ${P.done?'<p class="mu sm" style="margin:8px 0 0">Still deciding. Keep working him from the recruiting board before signing day.</p>':`<div class="pt-p">${PT_WANT.map(k=>`<button class="${pit===k?'on':''}" data-a="ptpit" data-v="${p.i}:${k}" ${can?'':'disabled'}>${PT_PN[k]}<small>${gradeLetter(gN(S.u,k,p))}</small></button>`).join('')}</div>
  <p class="mu sm" style="margin:6px 0 0">${pit?`Pitched ${PT_PN[pit].toLowerCase()} this round.`:P.used>=PT_PIT?'No pitches left this round.':'Pick one pitch. The letter is your grade for it.'}</p>`}</div>`}
function ptlStepView(o,nx){const P=ptl();if(!P)return nx();const cap=portalCap(),tg=ptlTg(),need=needMap(),f=UI.ptp||'Need';
  const outs=P.out.map((e,ix)=>{const p=e.p,can=e.st===0&&!P.talk&&!P.done;
    const tag=e.st===1?'<span class="tag g">Staying</span>':e.st===3?`<span class="tag">To ${esc(T(e.tm).ab)}</span>`:e.st===4?'<span class="tag">No offers</span>':e.tf?'<span class="tag b">Said no</span>':can?`<button class="btn pt-tk" data-a="ptalk" data-v="${ix}">Talk · ${ptlTalkOdds(e)}%</button>`:'<span class="tag y">In portal</span>';
    return `<div class="li pr">${pdOb(p.o)}<div class="grow" style="min-width:0"><div class="t">${pdNm(p)}</div><div class="s"><b class="pp">${p.p}</b> ${YR[cl(p.y,1,4)]} next year</div><div class="s pt-why">${esc(e.why)}</div></div>${tag}</div>`}).join('');
  const outB=`<h2>Leaving your program</h2>${P.out.length?`<div class="list">${outs}</div><p class="mu sm" style="margin:8px 2px 0">${P.talk?'You have had your one talk this year.':P.done?'The window is closed.':'You can sit down with one of them. It does not always work, and you only get one talk a year.'}</p>`:'<div class="card empty"><p class="mu" style="margin:0">Nobody from your roster entered the portal.</p></div>'}`;
  const inB=P.in.length?`<h2>Signed</h2><div class="list">${P.in.map(x=>`<div class="li pr">${pdOb(x.o)}<div class="grow" style="min-width:0"><div class="t">${esc(x.n)}</div><div class="s"><b class="pp">${x.p}</b> ${YR[cl(x.y,1,4)]} · ${'★'.repeat(x.st)}${x.fr!=null&&S.T[x.fr]?' · from '+tn(x.fr):''}</div></div><span class="tag g">Joined</span></div>`).join('')}</div>`:'';
  const logB=P.log&&P.log.length?`<div class="card rep"><div class="lab" style="margin-bottom:6px">Round ${P.rd} news</div>${P.log.slice(0,8).map(l=>`<div class="rpl"><span class="lab ${l.k==='in'?'W':l.k==='x'?'L':''}">${l.k==='in'?'Signed':l.k==='x'?'Lost':l.k==='o'?'Gone':'Portal'}</span> ${esc(l.tx)}</div>`).join('')}</div>`:'';
  let board='';
  if(!cap)board='<h2>Incoming transfers</h2><div class="card empty"><p class="mu" style="margin:0">The transfer portal cap is set to Off in this league. Change it in Program, Settings.</p></div>';
  else{const pool=ptlPool().filter(p=>!P.tg.includes(p.i)),fl=f==='Need'?pool.filter(p=>need[p.p]>0):f==='All'?pool:pool.filter(p=>p.p===f);
    const top=fl.sort((a,b)=>b.st-a.st||b.o-a.o).slice(0,10),room=ptlCanSign()&&tg.length<PT_TG&&!P.done;
    board=`<h2>Your targets · ${tg.length}/${PT_TG}</h2>${tg.map(p=>ptlTargetCard(p,P)).join('')||`<div class="card empty"><p class="mu" style="margin:0">${P.done?'No targets left open.':'Add up to '+PT_TG+' transfers from the list below, then pitch them.'}</p></div>`}
    ${P.done?'':`<h2>In the portal · ${pool.length}</h2><div class="chips pd-ch">${['Need','All'].concat(POS).map(k=>`<button class="chip ${f===k?'on':''}" data-a="ptpos" data-v="${k}">${k==='Need'?'Needs':k}</button>`).join('')}</div>
    <div class="list">${top.map(p=>`<div class="li pr">${pdOb(ptlOv(p))}<div class="grow" style="min-width:0"><div class="t">${pdNm(p)}</div><div class="s"><b class="pp">${p.p}</b> ${YR[cl(p.y|0,1,4)]} · ${'★'.repeat(p.st)} · ${ptlWant(p).map(k=>esc(PT_PN[k]||GN[k]||k)).join(', ')}</div></div><button class="btn pt-tk" data-a="ptadd" data-v="${p.i}" ${room&&!posFull(p)?'':'disabled'}>${ico('plus',16)}Add</button></div>`).join('')||'<div class="li mu">Nobody here</div>'}</div>
    ${fl.length>10?`<p class="mu sm" style="margin:8px 2px 0;text-align:center">Showing the best 10 of ${fl.length}. The rest are on the recruiting board.</p>`:''}`}`}
  const left=PT_RDS-P.rd;
  return `<div class="champ nsd"><div class="lab Gd">Transfer portal</div><h1>${P.done?'Window closed':'Round '+(P.rd+1)+' of '+PT_RDS}</h1><p class="mu" style="margin:0">${P.done?`${P.in.length} in, ${P.out.filter(e=>e.st!==1).length} out.`:'Players move fast here. Pitch what each one wants, then advance the round.'}</p></div>
  <div class="card stats3" style="margin:10px 0"><div><b>${Math.max(0,spotsLeft())}</b><span>Spots left</span></div><div><b>${portalIn()}<small>/${cap>=99?'∞':cap}</small></b><span>Transfers in</span></div><div><b>${P.done?0:PT_PIT-P.used}</b><span>Pitches left</span></div></div>
  ${logB}${outB}${inB}${board}
  ${P.done?nx():`<button class="btn pri go" style="margin-top:14px" data-a="ptnext">${ico('ff',20)} ${left<=1?'Final round':'Next round'}</button><button class="btn gh wide" style="margin-top:8px" data-a="next">Skip the portal</button>`}`}
if(typeof offStep==='function')offStep({k:'portal',n:'Transfer portal',at:25,when:()=>!!ptl(),v:ptlStepView});

/* ----- job offer sheet ----- */
const JB_FAC=['','D','C','B','A','A+'];
function jbSheet(){const id=UI.jb,o=S.off;if(id==null||!o||S.ph!=='off'||!S.T[id])return '';const P=jbPerks(id),t=T(id),me=T(S.u),here=(o.offers||[]).includes(id),my=S.up||{},bd=S.cc2&&S.cc2.bd,j=bd&&bd.j.find(x=>x.id===id);
  const row=(n,v,s)=>`<div class="li jb-r"><div class="grow"><div class="s" style="margin:0">${n}</div><div class="t">${v}</div></div>${s?`<span class="mu sm">${s}</span>`:''}</div>`;
  const lev=o.fired?'':`<div class="lab" style="margin:16px 0 6px">Or stay and use it as leverage</div>${jbLevOk()?`<p class="mu sm" style="margin:0 0 8px">Turn ${tn(id)} down and your AD answers with one raise. You can do this once every ${JB_LEV_YRS} years.</p><div class="jb-lv">${Object.keys(JB_LEV).filter(k=>JB_LEV[k].ok()).map(k=>`<button class="btn" data-a="jblev" data-v="${id}:${k}"><b>${JB_LEV[k].n}</b><small>${JB_LEV[k].h}</small></button>`).join('')}</div>`:`<p class="mu sm" style="margin:0">Your AD gave you a raise in ${S.jb.levY}. He will not do it again so soon.</p>`}`;
  return `<div class="shade" data-a="jbx"></div><div class="psheet jb-sh" role="dialog" aria-label="Job offer"><div class="grab"></div>
  <div class="jb-h" style="background:linear-gradient(120deg,color-mix(in srgb,${esc(t.c1)} 45%,var(--pn2)),var(--pn))">${badge(id,60)}<div class="grow"><div class="lab">${o.fired?'Interested in you':'Job offer'}</div><div class="jb-n">${tn(id)}</div><div class="mu sm">${esc(cfn(t.cf))} · <span class="stars">${'★'.repeat(P.st)}</span></div></div></div>
  ${here?'':'<p class="L" style="margin:10px 0 0">This job has been filled.</p>'}
  <div class="trio"><div><b>${P.pr}</b><span>Prestige</span></div><div><b>${JB_FAC[cl(P.fac,1,5)]}</b><span>Facilities</span></div><div><b>${P.bud}</b><span>Budget a year</span></div></div>
  <div class="list">${row('Team overall',P.ovr,`yours ${ovr(S.u)}`)}${row('Prestige',P.pr,`yours ${me.pr}`)}${row('Budget',P.bud,`yours ${schoolBudget(S.u)}`)}
  ${row('Recruiting staff','Level '+P.rec,`yours ${my.rec||0}`)}${row('Strength staff','Level '+P.str,`yours ${my.str||0}`)}
  ${row('Athletic director',esc(P.ad),esc(P.adh))}${row('Expected wins','About '+P.exp,j&&j.rec?'went '+j.rec:'')}${P.riv!=null?row('Rival',tn(P.riv),esc(P.tr||'')):''}</div>
  <p class="mu sm" style="margin:10px 0">Your record, level, abilities and coordinators come with you. You take over their roster and staff levels. Your players stay behind.</p>
  <button class="btn pri wide" data-a="job" data-v="${id}" ${here?'':'disabled'}>Take the job</button>
  ${here?lev:''}
  ${!o.fired&&here?`<button class="btn gh wide" style="margin-top:10px" data-a="jbno" data-v="${id}">Turn it down</button>`:''}
  <button class="btn wide" style="margin-top:8px" data-a="jbx">Close</button></div>`}
function pdSheet(tab,off){return off&&UI.jb!=null?jbSheet():''}

/* ----- actions ----- */
function pdAct(a,v){if(!S)return false;const done=m=>{save();render();if(m)toast(m);return true},sp=()=>String(v??'').split(':');
  if(a==='job'||a==='stay'||a==='tab'){UI.jb=null;return false}
  switch(a){
    case'dvfo':{const [id,k]=sp();if(!dvSet(+id,k))return true;return done()}
    case'dvauto':{const n=dvAuto();return done(n?`The staff set ${n} plan${n>1?'s':''}`:'Every plan already fits')}
    case'dvclr':for(const p of S.ros)delete p.fo;return done('All plans back to balanced');
    case'dvg':UI.dvg=v;render();return true;
    case'cbpick':{const [ix,id]=sp();if(!cbPick(+ix,+id))return true;UI.cbj=null;const p=cbP(+id);return done(p?`${p.l} is your starter`:'')}
    case'cbcamp':if(!cbCamp(+v))return true;UI.cbj=+v;done();UI.cbj=null;return true;
    case'cbprom':{const e=cbProm(+v);if(e){toast(e);return true}return done('Promise made')}
    case'ptalk':{const r=ptlTalk(+v);if(r.err){toast(r.err);return true}return done(r.ok?'He is staying':'He has made up his mind')}
    case'ptadd':{const e=ptlAdd(+v);if(e){toast(e);return true}return done()}
    case'ptdrop':ptlDrop(+v);return done();
    case'ptpit':{const [id,k]=sp(),e=ptlPitch(+id,k);if(e){toast(e);return true}const p=S.pool.find(x=>x.i===+id),h=p?ptlHit(p,k):0;return done(h?'That is what he wanted to hear':'He listened. It is not what he came for')}
    case'ptnext':{if(!ptlRound())return true;UI.anim=1;const P=S.ptl;done(P&&P.done?'The portal window is closed':'');const m=typeof document!=='undefined'&&document.getElementById&&document.getElementById('main');if(m)m.scrollTop=0;return true}
    case'ptpos':UI.ptp=v;render();return true;
    case'jbopen':UI.jb=+v;render();return true;
    case'jbx':UI.jb=null;render();return true;
    case'jbno':jbDecline(+v);UI.jb=null;return done('Offer turned down');
    case'jblev':{const [id,k]=sp(),e=jbLev(+id,k);if(e){toast(e);return true}UI.jb=null;return done('Your AD came through')}
  }
  return false}

if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.pd-obs{width:36px;height:36px;font-size:17px}
.pd-ch .chip{min-width:46px}
.dv-fo{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.dv-fo button{flex:1 1 30%;min-height:44px;padding:0 8px;border-radius:10px;border:1px solid var(--ln2);background:var(--pn);font:800 14px/1.05 var(--d);text-transform:uppercase;letter-spacing:.03em;color:var(--mu)}
.dv-fo button.on{background:var(--tc);color:var(--tct);border-color:transparent}
.dv-pj{display:flex;align-items:stretch;gap:6px;flex-wrap:wrap}.dv-pj em{align-self:center;font-style:normal;color:var(--mu)}
.dv-pc{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:54px;padding:7px 6px;border-radius:10px;border:1px solid color-mix(in srgb,var(--o,#8a9a92) 45%,transparent);background:color-mix(in srgb,var(--o,#8a9a92) 10%,transparent)}
.dv-pc i{font:700 10px/1 var(--d);font-style:normal;letter-spacing:.1em;text-transform:uppercase;color:var(--mu)}.dv-pc b{font:800 22px/1.1 var(--d);color:var(--o,var(--ink))}
.dv-pc.now{border-style:dashed}
.dv-mini{flex:none;display:flex;align-items:center;gap:3px;font:800 15px/1 var(--d);font-variant-numeric:tabular-nums}.dv-mini i{font-style:normal;color:var(--mu);font-size:11px}
.dv-on{color:var(--gold);font-weight:700}
.pd-acts{display:flex;gap:8px}.pd-acts .btn{flex:1;padding:0 8px;font-size:15px}
.cb-c{margin-bottom:12px}.cb-h{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cb-vs{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:10px 0}.cb-vs>i{font:800 14px/1 var(--d);font-style:normal;text-transform:uppercase;color:var(--mu)}
.cb-p{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:10px 6px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);min-width:0}
.cb-ph{display:flex;gap:6px;align-items:center}.cb-n{font:700 17px/1.05 var(--d);text-transform:uppercase;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.cb-b{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.cb-b .btn{padding:0 6px;font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cb-nt{margin:10px 0 0;padding:0 0 0 18px;font-size:15px}.cb-nt li{margin:4px 0}
.cb-w{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px;border-radius:12px;background:color-mix(in srgb,var(--gold) 12%,var(--pn));border:1px solid color-mix(in srgb,var(--gold) 40%,transparent)}
.cb-w b{display:block;font:800 20px/1.1 var(--d);text-transform:uppercase}.cb-w .res{font-size:13px}.cb-l{margin:10px 0}
.cb-rv .cb-nt li,.cb-rv .cb-w,.cb-rv .cb-l{animation:fade .5s both}
.pt-t{margin-bottom:10px}.pt-h{display:flex;align-items:center;gap:10px}.pt-h .t{font:700 18px/1.1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pt-h .s{font-size:13px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pt-x{flex:none;width:44px;height:44px;border-radius:10px;display:grid;place-items:center;color:var(--mu);border:1px solid var(--ln)}
.pt-w{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0}
.pt-bar{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;margin-top:5px;font:700 13px/1 var(--d);text-transform:uppercase}.pt-bar b{text-align:right;font-variant-numeric:tabular-nums}.pt-bar.rv{color:var(--mu)}
.pt-p{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
.pt-p button{min-height:46px;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 10px;border-radius:10px;border:1px solid var(--ln2);background:var(--pn3);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.02em;color:var(--ink)}
.pt-p button small{font:800 14px/1 var(--d);color:var(--gold)}.pt-p button.on{background:var(--tc);color:var(--tct);border-color:transparent}.pt-p button[disabled]:not(.on){opacity:.4}
.btn.pt-tk{flex:none;min-height:44px;padding:0 10px;font-size:14px}
.jb-h{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;margin-top:6px}
.jb-n{font:800 28px/1.05 var(--d);text-transform:uppercase;margin:2px 0}.li .s.pt-why{white-space:normal}
.jb-r{min-height:48px;padding:6px 12px}.jb-r .t{font-size:17px}
.jb-lv{display:grid;gap:8px}.jb-lv .btn{flex-direction:column;align-items:flex-start;gap:3px;padding:9px 12px;min-height:56px;text-align:left}.jb-lv .btn small{font:500 13px/1.2 Barlow,sans-serif;text-transform:none;letter-spacing:0;color:var(--mu)}
`;document.head.appendChild(st)}
