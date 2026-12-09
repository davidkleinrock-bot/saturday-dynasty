/* ---------- program views: Legacy tab segments (Coach / School / Legacy), My School, hub card, picker, offseason recap ---------- */
const PG_FT=['Bare Bones','Hometown','Modern','Showpiece','Gridiron Palace'];
const pgArrow=(a,b)=>a>b?`<i class="dl up">▲</i>`:a<b?`<i class="dl dn">▼</i>`:'';
const pgGoalIc=st=>st>0?'<span class="pg-gi W">✓</span>':st<0?'<span class="pg-gi L">✕</span>':'<span class="pg-gi">•</span>';
function pgGoals(sm){pgEnsure();const ad=S.ad,fin=S.ph==='off';const L=(fin&&ad.res)||ad.g;return L.map(g=>{const [p,st0]=pgGoalSt(g,false),st=fin&&ad.res?g.st:st0;
  return `<div class="pg-goal">${pgGoalIc(st)}<div class="grow"><div class="t">${pgGoalTxt(g)}</div>${sm?'':`<div class="s">${g.f?'Expectation':'Stretch goal'}</div>`}</div><span class="pg-gp ${st>0?'W':st<0?'L':''}">${esc(p)}</span></div>`}).join('')}
function pgSecRow(){const s=Math.round(S.coach.sec),st=pgSecState(s);return `<div class="mrow"><span>Job security</span><div class="meter ${s<30?'r':s<45?'y':''}"><i style="width:${s}%"></i></div><b>${s}</b></div><div class="pg-ss"><span class="tag ${s<30?'b':s>=70?'g':''}">${st}</span>${S.coach.ten<1||(S.coach.ten<2&&S.ph==='off')?'<span class="mu sm">First-year coaches cannot be fired</span>':`<span class="mu sm">Fired below ${pgFireAt()}</span>`}</div>`}
function schoolView(){pgEnsure();const u=S.u,t=T(u),G=schoolGrades(u),st=teamPrestige(u),g=S.gtr||{},ix=(s,i)=>s&&s.length>i?s.charCodeAt(i)-97:null,ad=t.ad??1;
  const rows=G.map((x,i)=>{const w=ix(g.w,i),y=ix(g.y,i);return `<div class="pg-gr"><div class="grow"><div class="t">${x.n}</div><div class="s">${x.fx?'Fixed':y!=null&&y!==x.v?`Season: ${PG_L[y]} → ${x.l}`:'Steady this season'}</div></div>${w!=null?pgArrow(x.v,w):''}<b class="pg-l ${pgGc(x.v)}">${x.l}</b></div>`}).join('');
  const fl=t.fac,fc=coUpCost('fac'),fm=fl>=UPG.fac.max;
  const lad=PG_FT.map((n,i)=>`<div class="pg-ft ${i<fl?'on':''} ${i===fl-1?'cur':''}"><i></i><span>${n}</span></div>`).join('');
  const ups=['str','rec'].map(k=>{const x=UPG[k],l=upLvl(k),mx=l>=x.max,cs=coUpCost(k);return `<div class="up"><div class="t">${x.n}</div><div class="pips">${Array.from({length:x.max},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div><div class="s">${x.h}</div><button class="btn sm ${!mx&&S.pts>=cs?'pri':''}" data-a="up" data-v="${k}" ${mx||S.pts<cs?'disabled':''}>${mx?'Maxed':cs+' pts'}</button></div>`}).join('');
  const b=S.bud&&S.bud.y===S.yr-1?S.bud:null;
  return `<div class="card pg-hd" style="--c:${esc(t.c1)}">${badge(u,64)}<div class="grow"><div class="lab">${esc(cfN(t.cf))}</div><h3 style="font-size:24px;margin:4px 0 2px">${tn(u)}</h3><span class="stars" style="font-size:18px">${stars(st)}</span> <span class="mu sm">Team prestige</span></div></div>
  <div class="card"><div class="lab">Athletic director · ${PG_ADN[ad]}</div><p class="mu sm" style="margin:6px 0 8px">${PG_ADH[ad]}. Three goals for ${S.yr}; meeting them builds job security, missing expectations costs it.</p>${pgGoals()}${pgSecRow()}</div>
  <h2>School grades</h2><div class="list pg-grs">${rows}</div><p class="mu sm" style="margin-top:8px">Grades move with wins, ranked wins, titles, the playoff, facilities and your tenure. Arrows show this week's change. Recruits weigh them when they pick a school.</p>
  <h2>Budget <span class="tag y" style="margin-left:auto">${S.pts} pts</span></h2>
  <div class="card"><div class="lab">Athletic facilities · Tier ${fl}</div><div class="pg-fts">${lad}</div><button class="btn wide ${!fm&&S.pts>=fc?'pri':''}" data-a="up" data-v="fac" ${fm||S.pts<fc?'disabled':''}>${fm?'Top tier':`Build ${PG_FT[fl]} · ${fc} pts`}</button></div>
  <div class="upg pg-up2" style="margin-top:10px">${ups}</div>
  ${b?`<div class="card" style="margin-top:10px"><div class="lab">${b.y} season budget</div>${pgBudRows(b)}</div>`:''}
  <p class="mu sm" style="margin-top:8px">Program points come from wins during the season. Each offseason the budget refreshes: half of what is left carries over, plus a base from your prestige and bonuses for results.</p>`}
const pgBudRows=b=>`<div class="pg-bud">${b.carry?`<div><span>Carried over</span><b>${b.carry}</b></div>`:''}${b.it.map(x=>`<div><span>${esc(x[0])}</span><b>+${x[1]}</b></div>`).join('')}<div class="tot"><span>New budget</span><b>${b.tot}</b></div></div>`;
/* The Legacy tab: Coach, School and the original legacy page. */
function careerView(rc){const sg=['coach','school','hist'].includes(UI.lseg)?UI.lseg:'coach',c=S.coach,dot=coPts()>0&&sg!=='coach'?'<i class="dot"></i>':'';
  const segs=`<div class="seg">${[['coach','Coach'],['school','School'],['hist','Legacy']].map(([k,n])=>`<button class="${sg===k?'on':''}" data-a="lseg" data-v="${k}" style="position:relative">${n}${k==='coach'?dot:''}</button>`).join('')}</div>`;
  return segs+(sg==='coach'?coachView():sg==='school'?schoolView():legacyView(rc))}
ACT.lseg=v=>{UI.lseg=v;UI.anim=1;render();const m=document.getElementById('main');if(m)m.scrollTop=0};
ACT.goc=v=>{UI.tab='legacy';UI.lseg=v;UI.anim=1;UI.open=null;render();const m=document.getElementById('main');if(m)m.scrollTop=0};
/* Hub card: director goals, job security, XP from the last game, grade changes, the carousel. */
addSlot('home.mid',()=>{if(S.ph==='off')return '';pgEnsure();coGD();const ad=T(S.u).ad??1,X=S.lastXP&&S.lastXP.k===S.wkey-1?S.lastXP:null,L=coLvOf(S.coach.xp||0),s=Math.round(S.coach.sec);
  const g=S.gtr,ch=g&&g.w!==g.c?schoolGrades(S.u).map((x,i)=>({x,w:g.w.charCodeAt(i)-97})).filter(o=>o.w!==o.x.v).slice(0,3):[];
  const gd=S.gdm&&S.gdm.it&&S.gdm.it.length&&uGame()?`<div class="pg-gd">${ico('bolt',14)}<span>Game-day edge: ${S.gdm.o?'+'+S.gdm.o.toFixed(1).replace('.0','')+' off':''}${S.gdm.o&&S.gdm.d?' · ':''}${S.gdm.d?'+'+S.gdm.d.toFixed(1).replace('.0','')+' def':''}</span></div>`:'';
  return `<button class="card pg-hub" data-a="goc" data-v="school"><div class="pg-hr"><div class="lab">Athletic director · ${PG_ADN[ad]}</div><span class="tag ${s<30?'b':s>=70?'g':''}">${pgSecState(s)} · ${s}</span></div>${pgGoals(1)}
  ${X?`<div class="pg-xp"><span class="tag y">+${X.t} XP</span><span class="mu sm grow">${X.it.map(x=>esc(x[0])).join(' · ')}</span>${X.up?'<span class="tag t">Level up</span>':''}</div>`:''}
  <div class="mrow" style="margin-top:6px"><span>Level ${L.l}</span><div class="meter y"><i style="width:${Math.round(L.in/L.need*100)}%"></i></div><b style="font-size:13px">${coPts()?coPts()+'pt':''}</b></div>
  ${ch.length?`<div class="pg-ch">${ch.map(o=>`<span>${esc(o.x.n)} ${PG_L[o.w]} → <b class="${o.x.v>o.w?'W':'L'}">${o.x.l}</b></span>`).join('')}</div>`:''}${gd}</button>
  ${crOn()&&S.car.open.length+S.car.int.length?`<button class="card pg-hub pg-car" data-a="goc" data-v="coach"><div class="pg-hr"><div class="lab">Coaching carousel</div><span class="tag y">${S.car.open.length} open</span></div><div class="mu sm" style="margin-top:6px">${S.car.int.length?`Interest shown in ${S.car.int.length}. ${S.car.off.length?S.car.off.length+' offer'+(S.car.off.length>1?'s':'')+' waiting.':''}`:'Jobs are opening. Tap to see who is hiring.'}</div></button>`:''}`});
/* School picker: grades, prestige and the director before you sign. */
addSlot('setup.school',k=>{if(k==null||!TD0[k])return '';const P=pgPreview(k);
  return `<div class="pg-pk"><div class="pg-pkh"><div><span class="lab">Team prestige</span><span class="stars" style="font-size:17px;display:block;margin-top:4px">${stars(P.st)}</span></div><div style="text-align:right"><span class="lab">Athletic director</span><b class="pg-adt">${PG_ADN[P.ad]}</b></div></div><p class="mu sm" style="margin:2px 0 8px">${PG_ADH[P.ad]}.</p>
  <div class="pg-pkg">${P.g.map(x=>`<div><span>${x.n}</span><b class="${pgGc(x.v)}">${x.l}</b></div>`).join('')}</div></div>`});
addSlot('setup.coach',()=>{const a=CO_ARC[UI.arc]&&!CO_ARC[UI.arc].req?UI.arc:'mot';return `<div style="margin:0 0 12px"><div class="lab" style="margin-bottom:6px">Coach archetype</div><div class="co-arcs">${['rec','mot','tac'].map(k=>`<button class="co-arc ${a===k?'on':''}" data-a="sarc" data-v="${k}"><b>${CO_ARC[k].n}</b><span>${esc(CO_ARC[k].h)}</span></button>`).join('')}</div></div>`});
/* Offseason recap: the director's review, XP and the new budget. */
addSlot('off.recap',o=>{const a=o.ad;if(!a)return '';const x=o.xp;
  return `<div class="card" style="margin-top:10px"><div class="lab">Athletic director review · ${a.met} of ${a.res.length} goals</div>${a.res.map(g=>`<div class="pg-goal">${pgGoalIc(g.st)}<div class="grow"><div class="t">${pgGoalTxt(g)}</div><div class="s">${g.f?'Expectation':'Stretch goal'}</div></div><span class="pg-gp ${g.st>0?'W':'L'}">${esc(g.txt)}</span></div>`).join('')}
  <div class="mrow"><span>Job security</span><div class="meter ${a.secA<30?'r':''}"><i style="width:${a.secA}%"></i></div><b>${a.secA}</b></div><div class="mu sm" style="margin-top:2px">was ${a.secB} · ${a.state}${o.ten1?' · first-year coaches cannot be fired':''}</div></div>
  ${x?`<div class="card" style="margin-top:10px"><div class="lab">Coach XP · level ${x.lv}</div><div class="pg-bud">${x.it.map(i=>`<div><span>${esc(i[0])}</span><b>+${i[1]}</b></div>`).join('')}<div class="tot"><span>Season XP</span><b>+${x.t}</b></div></div>${(o.arcNew||[]).map(k=>`<div class="tag y" style="margin-top:8px">Unlocked: ${esc(CO_ARC[k].n)}</div>`).join('')}</div>`:''}
  ${S.bud&&S.bud.y===S.yr?`<div class="card" style="margin-top:10px"><div class="lab">Dynasty budget for ${S.yr+1}</div>${pgBudRows(S.bud)}</div>`:''}`});
Object.assign(TEST,{schoolView,careerView});
