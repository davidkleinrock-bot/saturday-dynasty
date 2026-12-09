/* ---------- player views: roster rows, player card, depth chart, practice, hub and game markers, offseason steps ---------- */
const PL_FLAME='<svg class="cpi hot" viewBox="0 0 24 24" width="14" height="14" aria-label="Hot"><path d="M12.5 2c.6 3.6 5 5.7 5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.7 2.2-4.8.1 2 .9 3.1 2 3.3C10.3 8.3 10.6 5 12.5 2z" fill="#ff8a3c"/><path d="M12 13c1.5 1.3 2.3 2.4 2.3 3.800a2.3 2.3 0 0 1-4.6 0c0-1.4.9-2.5 2.3-3.800z" fill="#ffd66b"/></svg>';
const PL_SNOW='<svg class="cpi cold" viewBox="0 0 24 24" width="14" height="14" aria-label="Cold"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.500M9.5 20.5 12 18l2.5 2.5" fill="none" stroke="#8fd3ff" stroke-width="2.2" stroke-linecap="round"/></svg>';
const plWd=x=>`<i class="wd" style="--w:${plWear(x)}%" title="Wear ${plWear(x)}"></i>`;
const plUg=x=>x.ug>0?`<span class="plug">▲${x.ug}</span>`:'';
const plDtTag=(x,all)=>{const d=plDt(x);return d||all?`<span class="tag ${PL_DTC[d]}">${PL_DT[d]}</span>`:''};
const plStatus=x=>x.inj>0?`<span class="tag b">Out ${plInjTxt(x)}</span>`:x.wo?'<span class="tag">Week off</span>':x.rs?'<span class="tag">Redshirt</span>':'';
function plRow(x,dep){const sl=sline(x),k=dep?plOrder(x.p).indexOf(x)+1:0;
  return `<button class="li pr${dep&&plIsSt(x)?' me':''}" data-a="pl" data-v="${x.i}"><span class="ob" style="--o:${tier(x.o)}">${x.o}</span><div class="grow"><div class="t">${esc(plNm(x))}${plUg(x)}</div><div class="s"><b class="pp">${x.p}${k||''}</b> ${plYr(x)}${sl?' · '+sl:''}</div></div>${plStatus(x)||plDtTag(x)}${plWd(x)}<span class="pg">${grade(x.pt)}</span></button>`}
let plNoAnim=0;
function playerSheet(id){const x=S.ros.find(p=>p.i===id);if(!x)return '';const CK={pa:'att',pc:'comp',py:'pass yds',pt:'pass TD',pi:'INT thrown',ra:'carries',ry:'rush yds',rt:'rush TD',rc:'catches',cy:'rec yds',ct:'rec TD',sk:'sacks',di:'INT',ff:'forced fumbles'};
  const dep=plOrder(x.p).indexOf(x)+1,st=plIsSt(x),sl=sline(x),car=Object.entries(x.c).filter(([k])=>k!=='gp'),t=T(S.u),w=plWear(x),na=plNoAnim?' na':'',ssn=S.ph!=='off',gp=x.gp||0;plNoAnim=0;
  const canRs=ssn&&!x.rd&&gp<=4&&!(x.inj>0),canWo=ssn&&!(x.inj>0)&&!!uGame();
  return `<div class="shade${na}" data-a="pl" data-v="${x.i}"></div><div class="psheet${na}" role="dialog" aria-label="Player card"><div class="grab"></div><div class="pch" style="--o:${tier(x.o)}"><div class="pob"><b>${x.o}</b><span>OVR</span></div><div class="grow"><div class="lab">${x.p} · ${plYr(x)} · ${esc(t.ab)}</div><div class="pnm">${esc(x.f)}<br>${esc(x.l)}</div><div class="ptg">${st?'<span class="tag t">Starter</span>':`<span class="tag">Depth #${dep}</span>`}${plDtTag(x,1)}${plStatus(x)}</div></div></div>
  <div class="trio"><div><b>${grade(x.pt)}</b><span>Potential</span></div><div><b>${x.pt}</b><span>Ceiling</span></div><div><b class="stars" style="font-size:16px">${stars(x.st||1)}</b><span>Recruited</span></div></div>
  <div class="card plm"><div class="mrow"><span>Wear</span><div class="meter"><i style="width:${Math.max(3,w)}%;background:color-mix(in srgb,#ff4a3d ${w}%,#fff)"></i></div><b>${w}</b></div>
  <div class="mrow"><span>Growth</span><div class="meter"><i style="width:${x.o>=x.pt?100:x.xp|0}%;background:var(--win)"></i></div><b class="W">${x.ug>0?'+'+x.ug:x.o>=x.pt?'Max':''}</b></div>
  <p class="mu sm" style="margin:8px 0 0">${x.inj>0?`Injured: out ${x.inj>=20?'for the season':plInjTxt(x)}. `:''}${w>=60?'Heavy wear raises his injury risk. Ease off in practice or give him the week off. ':''}${PL_DT[plDt(x)]} development: ${['grows at a normal pace','grows a little faster','grows fast','grows fastest of all'][plDt(x)]}.${x.rd?' Redshirt year used.':ssn?` Played ${gp} game${gp===1?'':'s'}: ${gp<=4?(x.y===1?'keeps a redshirt at 4 or fewer.':'can redshirt at 4 or fewer.'):'no redshirt this year.'}`:''}</p></div>
  ${canRs||canWo?`<div style="display:grid;grid-template-columns:repeat(${canRs&&canWo?2:1},minmax(0,1fr));gap:8px;margin-top:10px">${canRs?`<button class="btn sm ${x.rs?'on':''}" data-a="prs" data-v="${x.i}">${x.rs?'Redshirting':'Redshirt'}</button>`:''}${canWo?`<button class="btn sm ${x.wo?'on':''}" data-a="pwo" data-v="${x.i}">${x.wo?'Week off: on':'Week off'}</button>`:''}</div>`:''}
  <div class="pcs" style="margin-top:12px"><div class="lab">This season</div><p>${sl||'No stats yet this season.'}</p><div class="lab">Career</div><p>${car.length?car.map(([k,v])=>`${v.toLocaleString()} ${CK[k]||k}`).join(', '):'First season with the team.'}</p></div>
  <button class="btn wide" data-a="pl" data-v="${x.i}">Close</button></div>`}
function plDepthView(){const f=POS.includes(UI.dpos)?UI.dpos:'QB',ord=plOrder(f),act=plActive(f).slice(0,START[f]),cust=!!(plSt().dc[f]||[]).length;
  return `<div class="chips">${POS.map(p=>`<button class="chip ${f===p?'on':''}" data-a="dpos" data-v="${p}">${p}${(plSt().dc[p]||[]).length?' •':''}</button>`).join('')}</div>
  <div class="thd"><span style="width:44px;text-align:center">Slot</span><span class="grow">${START[f]} start at ${f}</span><span>Wear</span><span style="width:44px;text-align:center">Ovr</span></div>
  <div class="list">${ord.map((x,k)=>`<button class="li pr${act.includes(x)?' me':''}${UI.dsel===x.i?' sel':''}" data-a="dsw" data-v="${x.i}"><span class="dslot">${f}${k+1}</span><div class="grow"><div class="t">${esc(plNm(x))}${plUg(x)}</div><div class="s">${plYr(x)} · ${act.includes(x)?'Starter':plOut(x)?'Unavailable':'Backup'}</div></div>${plStatus(x)||plDtTag(x)}${plWd(x)}<span class="ob" style="--o:${tier(x.o)}">${x.o}</span></button>`).join('')}</div>
  <p class="mu sm" style="margin:10px 0;text-align:center">${UI.dsel!=null&&ord.some(x=>x.i===UI.dsel)?'Now tap the player to swap him with.':'Tap a player, then tap another to swap them.'} Injured players are skipped and the next man steps in.</p>
  ${cust?`<button class="btn wide" data-a="dauto" data-v="${f}">Reset ${f} to best overall</button>`:''}`}
function plPracView(){if(S.ph==='off')return `<div class="card empty"><h3>No practice in the offseason</h3><p class="mu" style="margin:0">Players train on their own. Results show after the season ends, and practice plans return in week 1.</p></div>`;
  const st=plSt(),inj=S.ros.filter(x=>x.inj>0).sort((a,b)=>b.o-a.o),worn=S.ros.filter(x=>plWear(x)>=45&&!(x.inj>0)).sort((a,b)=>plWear(b)-plWear(a)).slice(0,6),off=S.ros.filter(x=>x.wo),same=st.pr.every(v=>v===st.pr[0])?st.pr[0]:-1;
  const opt=(gi,v,cur,sub)=>`<button class="opt ${cur===v?'on':''}" data-a="ppl" data-v="${gi}:${v}"><b>${PL_PLAN[v]}</b><span>${sub}</span></button>`;
  const grp=PL_GRP.map((g,gi)=>{const cur=st.pr[gi],pv=[0,1,2].map(v=>plPreview(gi,v)),c=pv[cur];
    return `<div class="card prg"><div class="prh"><h3>${g[0]}</h3><span class="mu sm">Starter wear ${c.wear}</span><i class="wd" style="--w:${c.wear}%"></i></div><div class="opts4 o3">${[0,1,2].map(v=>opt(gi,v,cur,pv[v].risk.toFixed(1)+'% risk')).join('')}</div>
    <div class="mu sm prp">${c.xp?'Growth +'+c.xp:'No growth'} · ${c.rec?'Wear -'+c.rec:'No recovery'}${c.hot?' · '+c.hot+'% hot start':''}${c.cold?' · '+c.cold+'% cold start':''}</div></div>`}).join('');
  const li=(x,tg)=>`<button class="li pr" data-a="pl" data-v="${x.i}"><span class="ob" style="--o:${tier(x.o)}">${x.o}</span><div class="grow"><div class="t">${esc(plNm(x))}</div><div class="s"><b class="pp">${x.p}</b> ${plYr(x)}</div></div>${tg}${plWd(x)}</button>`;
  return `<div class="card"><div class="lab">Practice plan · ${esc(phShort())}</div><p class="mu sm" style="margin:6px 0 10px">Full practice grows players fastest and can start them hot, but they do not recover and get hurt more. No practice heals wear and can start them cold. Risk is each starter's chance of injury in the next game.</p>
  <div class="opts4 o3">${[0,1,2].map(v=>`<button class="opt ${same===v?'on':''}" data-a="ppl" data-v="-1:${v}"><b>${PL_PLAN[v]}</b><span>All groups</span></button>`).join('')}</div></div>${grp}
  ${inj.length?`<h2>Injury report</h2><div class="list">${inj.map(x=>li(x,plStatus(x))).join('')}</div>`:''}
  ${off.length?`<h2>Week off</h2><div class="list">${off.map(x=>li(x,'')).join('')}</div>`:''}
  ${worn.length?`<h2>Most worn</h2><div class="list">${worn.map(x=>li(x,`<span class="mu sm">${plWear(x)}</span>`)).join('')}</div>`:''}
  <p class="mu sm" style="margin-top:10px;text-align:center">Tap a player to give him the week off or plan a redshirt.</p>`}
/* hub reminder */
addSlot('home.mid',()=>{if(S.ph==='off'||!uGame())return '';const st=plSt(),inj=S.ros.filter(x=>x.inj>0).length,sts=POS.flatMap(p=>starters(p)),worn=sts.filter(x=>plWear(x)>=60).sort((a,b)=>plWear(b)-plWear(a)),same=st.pr.every(v=>v===st.pr[0]);
  const bits=[inj?inj+' injured':'',worn.length?`${worn[0].p} ${esc(worn[0].l)} worn down${worn.length>1?' +'+(worn.length-1):''}`:'',!inj&&!worn.length?'Everyone is fresh':''].filter(Boolean).join(' · ');
  return `<button class="card plrem" data-a="tv" data-v="prac"><span class="ti">${ico('head',18)}</span><div class="grow"><div class="lab">Practice this week</div><b>${same?PL_PLAN[st.pr[0]]:'Mixed plan'}</b><div class="mu sm">${bits}</div></div>${worn.length?plWd(worn[0]):''}${ico('chev',16)}</button>`});
/* composure markers in the live game */
addSlot('game.mid',g=>{if(g.over||!hasU(g))return '';const c=plCp(g),r=roster(g,S.u),ic=v=>plHeat(v)>0?PL_FLAME:plHeat(v)<0?PL_SNOW:'',ln=n=>n.split(' ').slice(1).join(' ')||n;
  const chip=(lab,n,v,bar)=>`<span class="cpc ${plHeat(v)>0?'hot':plHeat(v)<0?'cold':''}"><span class="cpl">${lab}</span>${n?`<span class="cpn">${esc(n)}</span>`:''}${ic(v)}${bar?`<span class="cpb"><span style="left:${cl(50+v,4,96)}%"></span></span>`:''}</span>`;
  const out=[],seen={};if(r.QB.id)out.push(chip('QB',ln(r.QB.n),c[r.QB.id]||0,1));
  for(const [lab,x] of [['RB',r.RB[0]],['WR',r.WR[0]],['WR',r.WR[1]],['WR',r.WR[2]],['TE',r.TE],['RB',r.RB[1]]])if(x.id&&!seen[x.id]&&plHeat(c[x.id]||0)&&out.length<3){seen[x.id]=1;out.push(chip(lab,ln(x.n),c[x.id]))}
  if(plHeat(c.D||0)&&out.length<3)out.push(chip('DEF','',c.D));
  return out.length?`<div class="cps">${out.join('')}</div>`:''});
/* ---------- offseason steps ---------- */
function plLeaveView(o,nx){const lv=(o.lv||[]).filter(e=>!o.lvd&&plP(e.i)),why=e=>e.k===0?`Pro draft · round ${e.r}`:e.k===1?'Wants to play more':'Wants to win',deps=(o.deps||[]).slice().sort((a,b)=>b.o-a.o);
  return `<h1>${lv.length?lv.filter(e=>e.s!==1).length+' may leave':'Players leaving'}</h1>
  ${lv.length?`<div class="card"><div class="lab">Persuasion attempts</div><div style="display:flex;align-items:center;gap:12px;margin-top:6px"><span class="num" style="font-size:36px">${o.pa|0}</span><span class="mu sm">left this offseason. A better coaching reputation earns more. Stars are harder to keep.</span></div></div>
  <div class="list" style="margin-top:10px">${lv.map(e=>{const p=plP(e.i);return `<div class="li pr"><span class="ob" style="--o:${tier(p.o)}">${p.o}</span><div class="grow"><div class="t">${esc(plNm(p))}</div><div class="s"><b class="pp">${p.p}</b> ${why(e)}</div></div>${e.s===1?'<span class="tag g">Staying</span>':e.s===2?'<span class="tag b">Leaving</span>':`<button class="btn sm pv" data-a="plPers" data-v="${e.i}" ${o.pa>0?'':'disabled'}><b>Persuade</b><span>${e.c}% chance</span></button>`}</div>`}).join('')}</div>
  <p class="mu sm" style="margin:10px 0 0;text-align:center">Anyone you do not talk into staying is gone when you continue.</p>`:`<div class="card empty"><p class="mu" style="margin:0">${o.lvd&&(o.lv||[]).length?'Decisions are final.':'Nobody else is thinking about leaving early.'}</p></div>`}
  <h2>${deps.length} gone</h2><div class="list">${deps.map(d=>`<div class="li"><span class="ob" style="--o:${tier(d.o)}">${d.o}</span><div class="grow"><div class="t">${esc(d.n)}</div><div class="s">${d.p} · ${esc(d.why)}</div></div></div>`).join('')||'<div class="li">Nobody</div>'}</div>${nx('Signing day')}`}
function plTrainView(o,nx){ /* other modules (coach abilities) may add points after training: show the higher of the recorded and current overall */
  const rows=(o.tr||[]).map(t=>{const p=plP(t[0]);return{p,b:t[1],a:p?Math.max(t[2],p.o):t[2],f:t[3]}}).filter(x=>x.p).sort((x,y)=>(y.a-y.b)-(x.a-x.b)||y.a-x.a),ups=rows.filter(x=>x.f&1).length,tot=rows.reduce((s,x)=>s+x.a-x.b,0);
  const head=`<div class="card"><div class="gauges">${gauge(o.ovrB,'Before')}${gauge(o.ovrA,'Now')}${gauge(S.ur.off,'Offense')}</div></div>`;
  if(!o.tr)return `${head}<h2>Biggest jumps</h2><div class="list">${(o.prog||[]).map(p=>`<div class="li"><span class="ob" style="--o:${tier(p.a)}">${p.a}</span><div class="grow"><div class="t">${esc(p.n)}</div><div class="s">${p.p} · was ${p.b}</div></div><span class="res W">+${p.a-p.b}</span></div>`).join('')||'<div class="li">No one improved much</div>'}</div>${nx('Next')}`;
  return `${head}<div class="card stats3" style="margin:10px 0 12px"><div><b class="W">+${tot}</b><span>Total points</span></div><div><b>${rows.filter(x=>x.a>x.b).length}</b><span>Improved</span></div><div><b class="Gd">${ups}</b><span>Trait ups</span></div></div>
  <div class="list">${rows.map(x=>{const d=x.a-x.b,p=x.p;return `<div class="li pr"><span class="ob" style="--o:${tier(x.a)}">${x.a}</span><div class="grow"><div class="t">${esc(plNm(p))}</div><div class="s"><b class="pp">${p.p}</b> ${plYr(p)} · was ${x.b}${x.f&2?' · redshirted':''}</div></div>${x.f&1?`<span class="tag ${PL_DTC[plDt(p)]}">▲ ${PL_DT[plDt(p)]}</span>`:plDtTag(p)}<span class="res ${d>0?'W':d<0?'L':'n'} trn">${d>0?'+':''}${d}</span></div>`}).join('')||'<div class="li">No returning players</div>'}</div>${nx('Next')}`}
function plPosView(o,nx){const mv=plMoves(),left=PL_MVMAX-(o.pm|0),done=(o.mv||[]).map(m=>({p:plP(m[0]),fr:POS[m[1]],d:m[2]})).filter(x=>x.p);
  return `<h1>Position changes</h1><div class="card"><p class="mu sm" style="margin:0">Move a backup to where the depth chart is thin. He loses a few points learning the spot, and the change can raise or lower his ceiling. <b class="pp">${left} move${left===1?'':'s'} left.</b></p></div>
  ${done.length?`<h2>Moved</h2><div class="list">${done.map(x=>`<div class="li pr"><span class="ob" style="--o:${tier(x.p.o)}">${x.p.o}</span><div class="grow"><div class="t">${esc(plNm(x.p))}</div><div class="s"><b class="pp">${x.fr} to ${x.p.p}</b> · ceiling ${x.d===1?'rose':x.d===2?'fell':'held'} (${x.p.pt})</div></div><span class="tag ${x.d===1?'g':x.d===2?'b':''}">${x.d===1?'▲':x.d===2?'▼':'='}</span></div>`).join('')}</div>`:''}
  <h2>Candidates</h2><div class="list">${mv.map(m=>`<div class="li pr"><span class="ob" style="--o:${tier(m.p.o)}">${m.p.o}</span><div class="grow"><div class="t">${esc(plNm(m.p))}</div><div class="s"><b class="pp">${m.p.p} to ${m.to}</b> · ${m.o} ovr, ${m.to}${m.rk}</div></div><button class="btn sm" data-a="plMv" data-v="${m.p.i}" ${left>0?'':'disabled'}>Move</button></div>`).join('')||'<div class="li">No one is a natural fit to move this year</div>'}</div>${nx('Next')}`}
function plCutView(o,nx){const pend=o.lvd?0:(o.lv||[]).filter(e=>e.s!==1&&plP(e.i)).length,n=S.ros.length-pend,over=Math.max(0,n-PL_MAX),cut=over?plCuttable().slice(0,14):[];
  return `<h1>${over?'Cut '+over+' to reach the limit':'Roster is set'}</h1><div class="card stats3" style="margin:0 0 12px"><div><b>${n}</b><span>Players</span></div><div><b>${PL_MAX}</b><span>Roster limit</span></div><div><b class="${over?'L':'W'}">${over}</b><span>Over</span></div></div>
  ${over?`<div class="list">${cut.map(p=>`<div class="li pr"><span class="ob" style="--o:${tier(p.o)}">${p.o}</span><div class="grow"><div class="t">${esc(plNm(p))}</div><div class="s"><b class="pp">${p.p}</b> ${plYr(p)} · ${grade(p.pt)} potential</div></div>${plDtTag(p)}<button class="btn sm" data-a="plCt" data-v="${p.i}">Cut</button></div>`).join('')}</div><p class="mu sm" style="margin:10px 0 0;text-align:center">If you continue while over the limit, the staff cuts the lowest-rated players for you.</p>`:`<div class="card empty"><p class="mu" style="margin:0">You are at or under the ${PL_MAX}-man limit. Walk-ons fill any position that is short.</p></div>`}${nx('Next')}`}
OFFSEQ[OFFSEQ.findIndex(x=>x.k===1)]={n:'Players leaving',k:1,id:'leave',f:plLeaveView};
OFFSEQ[OFFSEQ.findIndex(x=>x.k===3)]={n:'Training results',k:3,id:'train',f:plTrainView};
OFFSEQ.splice(OFFSEQ.findIndex(x=>x.k===3)+1,0,{n:'Position changes',id:'pos',f:plPosView},{n:'Roster cuts',id:'cuts',f:plCutView});
/* ---------- actions ---------- */
const plRe=()=>{save();render()};
ACT.tv=v=>{UI.tab='team';UI.tv=v;UI.open=null;UI.dsel=null;UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0};
ACT.dpos=v=>{UI.dpos=v;UI.dsel=null;render()};
ACT.dsw=v=>{const id=+v,x=plP(id);if(!x)return;const a=UI.dsel!=null&&plP(UI.dsel);
  if(!a||a.p!==x.p){UI.dsel=id;render();return}if(a===x){UI.dsel=null;render();return}
  const ord=plOrder(x.p).map(p=>p.i),i=ord.indexOf(a.i),j=ord.indexOf(id);[ord[i],ord[j]]=[ord[j],ord[i]];plSt().dc[x.p]=ord;UI.dsel=null;calcUR();plRe()};
ACT.dauto=v=>{delete plSt().dc[v];UI.dsel=null;calcUR();plRe()};
ACT.ppl=v=>{const [g,p]=String(v).split(':').map(Number);plSetPlan(g,p);plRe()};
ACT.prs=v=>{const x=plP(v);if(!x||x.rd)return;x.rs=x.rs?0:1;plNoAnim=1;calcUR();plRe()};
ACT.pwo=v=>{const x=plP(v);if(!x||x.inj>0)return;x.wo=x.wo?0:1;plNoAnim=1;calcUR();plRe()};
ACT.plPers=v=>{const r=plPersuade(v),p=plP(v);plRe();if(r>=0&&p)toast(r?`${p.f} ${p.l} is staying`:`${p.f} ${p.l} has made up his mind`)};
ACT.plMv=v=>{const m=plMove(v);plRe();if(m)toast(`${m.p.l} moves to ${m.to}. Ceiling ${m.d>0?'rose':m.d<0?'fell':'held'}.`)};
ACT.plCt=v=>{if(plCut(v)){calcUR();S.off.ovrA=ovr(S.u)}plRe()};
/* Continue in the offseason: lock in who left once you pass that screen, trim to the limit when leaving the cut screen. */
ACT.next=()=>{const o=S.off;if(!o)return;const cur=OFFSEQ[o.step]||{},li=OFFSEQ.findIndex(x=>x.id==='leave');if(li>=0&&o.step>=li)plOffLeave();
  if(cur.id==='cuts'){const n=plTrim();if(n&&typeof document!=='undefined')toast(`Staff cut ${n} player${n>1?'s':''} to reach ${PL_MAX}`)}
  o.step=Math.min(o.step+1,OFFSEQ.length-1);UI.anim=1;save();render();const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0};
Object.assign(TEST,{playerSheet,plDepthView,plPracView,plLeaveView,plTrainView,plPosView,plCutView});
