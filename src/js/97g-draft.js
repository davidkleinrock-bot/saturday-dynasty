/* ---------- pro draft night (offseason) ----------
   endSeason (70-offseason.js) asks drLeaves(p) about each high-rated junior instead of the old coin flip: the ones who
   declare stay on the roster until draft night, where the user can make one pitch per player to stay (a chance from
   his playing time and the program's prestige). Leaving the step (or starting the draft) sends the rest to the pros.
   The draft: the user's graduates and early entrants against invented prospects from every other school, 7 rounds of
   32 picks by 32 invented pro clubs. A short show reveals a pick card per user player, one tap each, skippable.
   Pro pipeline: drafted players per school over the last four drafts. It feeds the 'pro' grade for every school
   (12-grades.js gradeMods) and a small recruiting pitch bonus for the user (coachBonus wrap), and a Recruiting hub line.
   State (onUpgrade): S.dr {h:[{y,c:{schoolId:n},r1:{schoolId:n}}] last four drafts,
     cur: this offseason {y, dec:[{i,n,p,o,ch,st}] (st 0 declared, 1 stays, 2 pitch failed, 3 gone), done,
       P:[[overall,round,pick,club,name,pos,ovr,early]] the user's picks, R1:[[club,schoolId,name,pos,ovr]] round one,
       n, r1, ud undrafted, top:[[schoolId,n]]}}.  S._drd is a scratch list inside endSeason only. */
const DR_CLUBS=['Harbor City Anchors','Granite Falls Quarrymen','Red Mesa Drovers','Port Lucas Pilots','Iron Hollow Smiths','Cedar Bluff Lumberjacks','Silver Lake Herons','Kingsbridge Sentinels',
  'Bay Meridian Tide','Northgate Wardens','Sable Point Foxes','Lone Prairie Bison','Copper Ridge Miners','Westhaven Gales','Cape Arden Skippers','Ember Valley Firebirds',
  'High Plains Stampede','Riverbend Barons','Fort Calder Lancers','Lakeshore Squall','Stonegate Monarchs','Old Harbor Schooners','Blue Summit Peaks','Crescent Bay Gulls',
  'Pine Barrens Owls','Thunder Basin Storm','Vale City Vipers','Southport Admirals','Mill River Hammers','Glass Mountain Condors','Elk Run Outriders','Dunmore Highlanders'];
const DR_PV={QB:2,RB:-1,WR:1,TE:-1,OL:0,DL:1,LB:0,CB:1,S:-1,K:-9,P:-10},DR_N=32,DR_RD=7;
onUpgrade(S=>{S.dr??={h:[],cur:null};S.dr.h??=[];if(S.dr.cur===undefined)S.dr.cur=null});

/* ----- declarations ----- */
// endSeason: does this junior want to go? He stays on the roster until draft night either way.
function drLeaves(p){if(!S.dr)return p.o>=82&&R()<.5;const pr=p.y!==3?0:typeof earlyGo==='function'?(p.o>=86?cl(.12+(p.o-86)*.06,0,.55):0):p.o>=82?Math.min(.85,.35+(p.o-82)*.05):p.o>=80?.15:0; // the league-shape odds (17-parity.js); draft night then gives one pitch to stay
  if(pr&&R()<pr)(S._drd||(S._drd=[])).push(p.i);return false}
// the pitch to stay: a starter who plays a lot and a big-time program both help; a sure first-rounder is hard to keep
function drStayP(p){const h=p.hist&&p.hist[p.hist.length-1],gs=h?h.gs||0:p.gs||0,pt=cl(gs/12,0,1),pr=typeof teamPrestige==='function'?teamPrestige(S.u):3;
  return +cl(.18+.22*pt+(pr-3)*.07-(p.o-84)*.015,.08,.7).toFixed(2)}
const drProj=o=>o>=90?'Round 1':o>=86?'Rounds 1-2':o>=82?'Rounds 2-4':'Rounds 4-7';
on('endSeason',o=>{if(!S.dr)return;const ids=S._drd||[];delete S._drd;
  const dec=ids.map(i=>S.ros.find(p=>p.i===i)).filter(Boolean).map(p=>({i:p.i,n:p.f+' '+p.l,p:p.p,o:p.o,ch:drStayP(p),st:0}));
  S.dr.cur={y:S.yr,dec,done:0};if(!dec.length)drRun(o)});
function drPitch(i){const c=S.dr&&S.dr.cur,d=c&&!c.done&&c.dec.find(x=>x.i===i);if(!d||d.st)return null;d.st=R()<d.ch?1:2;
  news(d.st===1?`${esc(d.n)} turns down the pro draft and returns to ${tn(S.u)} for his senior year.`:`${esc(d.n)} thanks ${tn(S.u)} and declares for the pro draft.`);return d.st}
// Everyone who did not agree to stay leaves now; walk-ons fill any hole that opens.
function drFinal(o){const c=S.dr&&S.dr.cur;if(!c||c.done)return;for(const d of c.dec){if(d.st===1)continue;d.st=3;const k=S.ros.findIndex(p=>p.i===d.i);
    if(k>=0){const p=S.ros[k];S.ros.splice(k,1);if(o&&o.deps)o.deps.push({n:p.f+' '+p.l,p:p.p,o:p.o,why:'Left early for the pros'});if(S.dc)for(const q in S.dc)if(Array.isArray(S.dc[q]))S.dc[q]=S.dc[q].filter(x=>x!==p.i)}}
  for(const pos of POS){let n=S.ros.filter(x=>x.p===pos).length;while(n<NEED[pos]){const w=newPlayer(pos,ri(44,50)+T(S.u).pr*.12,1);w.st=1;w.wo=1;S.ros.push(w);n++}}
  calcUR();if(o){o.ovrA=ovr(S.u);if(o.tr)o.tr.ovrA=o.ovrA}drRun(o)}

/* ----- the draft ----- */
function drRun(o){const c=S.dr.cur,u=S.u,L=[];if(!c||c.done)return;
  for(const d of (o&&o.deps)||[])if(d.why==='Graduated'||d.why==='Left early for the pros')L.push({s:u,n:d.n,p:d.p,o:d.o,e:d.why!=='Graduated'?1:0});
  const posL=POS.flatMap(p=>Array(p==='K'||p==='P'?1:NEED[p]).fill(p));
  for(const t of S.T){if(t.id===u)continue;const X=(t.off+t.def)/2,add=(o,e)=>L.push({s:t.id,n:pick(FN)+' '+pick(LN),p:pick(posL),o:Math.round(cl(o,40,99)),e});
    for(let k=0;k<6;k++)add(X+2+rf(-5,5),0);for(let k=0;k<6;k++)add(X-10+rf(-6,5),0);if(X>=76&&R()<(X-74)/12)add(X+5+rf(-2,5),1)}
  for(const x of L)x.sc=x.o+DR_PV[x.p]+rf(-3,3);L.sort((a,b)=>b.sc-a.sc);
  const ord=shuf([...Array(DR_N).keys()]),cnt={},r1={},P=[],R1=[],N=DR_N*DR_RD;
  for(let k=0;k<Math.min(N,L.length);k++){const x=L[k],rd=Math.floor(k/DR_N)+1,pk=k%DR_N+1,club=ord[pk-1];cnt[x.s]=(cnt[x.s]||0)+1;if(rd===1){r1[x.s]=(r1[x.s]||0)+1;R1.push([club,x.s,x.n,x.p,x.o])}
    if(x.s===u)P.push([k+1,rd,pk,club,x.n,x.p,x.o,x.e])}
  const mine=L.filter(x=>x.s===u).length;
  Object.assign(c,{done:1,P,R1,n:cnt[u]||0,r1:r1[u]||0,ud:mine-(cnt[u]||0),top:Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>[+id,n])});
  S.dr.h=[{y:c.y,c:cnt,r1},...S.dr.h.filter(h=>h.y!==c.y)].slice(0,4);
  news(c.n?`${tn(u)} had ${c.n} player${c.n>1?'s':''} drafted${c.r1?`, ${c.r1} in round 1`:''}.`:`No ${tn(u)} players were taken in the pro draft.`)}
const drPipe=id=>(S.dr&&S.dr.h||[]).reduce((s,h)=>s+(h.c[id]||0),0);
const drAvg=()=>{const n=(S.dr&&S.dr.h||[]).length;return n?n*DR_N*DR_RD/S.T.length:0};
// Path to the pros: drafted players per year against the league average (every school), and the user's pitch bonus
(gradeMods.pro||(gradeMods.pro=[])).push(id=>{const n=S&&S.dr&&S.dr.h&&S.dr.h.length;if(!n)return 0;return cl((drPipe(id)-drAvg())/n*2.5,-6,8)});
const drBonus=()=>{const n=S&&S.dr&&S.dr.h&&S.dr.h.length;if(!n)return 0;return Math.round(cl((drPipe(S.u)-drAvg())/n*.006,0,.05)*100)/100};
const drCB0=coachBonus;
coachBonus=function(k){return drCB0(k)+(k==='recruitPitch'?drBonus():0)};
// Recruiting hub line
function drFeat(){const n=S.dr&&S.dr.h&&S.dr.h.length;if(!n)return null;const pp=drPipe(S.u),b=drBonus(),av=drAvg();
  return{k:`${ico('rank',14)} Pro pipeline`,t:`${pp} drafted in ${n===1?'the last draft':'the last '+n+' drafts'}`,s:`League average ${av.toFixed(1)} · Path to the pros ${gradeLetter(gradeNum(S.u,'pro'))}${b?` · +${Math.round(b*100)}% on every pitch`:''}`,vis:mnBig(pp,pp>av?'Gd':''),a:'mnrow',v:'recruit:how'}}

/* ----- the offseason step ----- */
const drClub=i=>esc(DR_CLUBS[i]||'Pro club');
function drDecView(c){const pr=teamPrestige(S.u);
  return `<div class="dr-hero"><span class="lab">Pro draft · ${c.y}</span><h1>Draft night</h1><p class="mu sm">${c.dec.length} junior${c.dec.length>1?'s have':' has'} declared. One pitch each: playing time and ${tn(S.u)}'s prestige (${pr} stars) are your case.</p></div>
  <div class="list">${c.dec.map(d=>`<div class="li dr-dec"><span class="ob" style="background:${tier(d.o)}">${d.o}</span><div class="grow"><div class="t">${esc(d.n)}</div><div class="s">${d.p} · JR · projected ${drProj(d.o)}</div></div>${d.st===1?'<span class="tag g">Staying</span>':d.st===2?'<span class="tag">Declared</span>':`<button class="btn sm pri" data-a="drpitch" data-v="${d.i}">Pitch · ${Math.round(d.ch*100)}%</button>`}</div>`).join('')}</div>
  <button class="btn pri go" style="margin-top:14px" data-a="drgo">${ico('play',20)} Start the draft</button><button class="btn gh go dr-skip" data-a="next">Skip the show ${ico('chev',18)}</button>`}
function drCard(c,j){const x=c.P[j],t=T(S.u);return `<div class="dr-card" style="--c1:${esc(t.c1)};--c2:${esc(t.c2)}"><div class="dr-k"><span>Round ${x[1]}</span><span>Pick ${x[2]}</span><span>#${x[0]} overall</span></div>
  <div class="dr-club">The ${drClub(x[3])} select</div><b class="dr-nm">${esc(x[4])}</b><div class="dr-ln">${x[5]} · ${tn(S.u)} · ${x[6]} overall${x[7]?' · left early':''}</div><div class="dr-b">${badge(S.u,54)}</div></div>`}
function drRail(c,rd){return `<div class="dr-rail">${[1,2,3,4,5,6,7].map(r=>{const n=c.P.filter(x=>x[1]===r).length;return `<span class="${r===rd?'on':''} ${n?'has':''}"><b>R${r}</b><i>${n||'–'}</i></span>`}).join('')}</div>`}
function drTot(c){return `<div class="card dr-tot"><div class="lab">Pro draft · ${c.y}</div><div class="dr-tl">${tn(S.u)} had ${c.n} player${c.n===1?'':'s'} drafted${c.r1?`, ${c.r1} in round 1`:''}.</div>${c.ud?`<p class="mu sm" style="margin:4px 0 0">${c.ud} more went undrafted.</p>`:''}</div>`}
function drStepView(o,nx){const c=S.dr&&S.dr.cur;if(!c)return nx();if(!c.done)return drDecView(c);
  const j=UI.drv|0;if(c.P.length&&j<c.P.length)return `${drTot(c)}${drRail(c,c.P[j][1])}${drCard(c,j)}<div class="dr-acts"><button class="btn gh" data-a="drskip">Skip the show</button><button class="btn pri" data-a="drnext">${j+1<c.P.length?`Next pick · ${j+2} of ${c.P.length}`:'Draft results'} ${ico('chev',18)}</button></div>`;
  const rows=c.P.map(x=>`<div class="li me"><span class="rk">${x[1]}.${String(x[2]).padStart(2,'0')}</span><div class="grow"><div class="t">${esc(x[4])}</div><div class="s">${x[5]} · ${x[6]} ovr · ${drClub(x[3])}</div></div></div>`).join('');
  const top=c.R1.slice(0,5).map((x,k)=>`<div class="li ${x[1]===S.u?'me':''}"><span class="rk">${k+1}</span>${badge(x[1],26)}<div class="grow"><div class="t">${esc(x[2])}</div><div class="s">${x[3]} · ${tn(x[1])} · to ${drClub(x[0])}</div></div></div>`).join('');
  const most=c.top.map(([id,n])=>`<div class="li ${id===S.u?'me':''}">${badge(id,26)}<div class="grow t">${tn(id)}</div><span class="num">${n}</span></div>`).join('');
  return `${drTot(c)}${c.P.length?`<h2>Your picks</h2><div class="list">${rows}</div>`:''}<h2>Top of round 1</h2><div class="list">${top}</div><h2>Most players drafted</h2><div class="list">${most}</div>${nx()}`}
offStep({k:'draft',n:'Draft night',at:18,when:()=>!!(S.dr&&S.dr.cur&&S.dr.cur.y===S.yr),v:drStepView});
function drAct(a,v){if(!S||!S.dr)return false;const c=S.dr.cur;
  if(a==='next'&&S.ph==='off'&&c&&!c.done){const L=offSteps(),cur=L[cl(S.off.step|0,0,L.length-1)];if(cur&&cur.k==='draft'){drFinal(S.off);UI.drv=0}return false}
  if(a==='drpitch'){const st=drPitch(+v);save();render();if(st)toast(st===1?'He is coming back!':'He is going pro');return true}
  if(a==='drgo'){drFinal(S.off);UI.drv=0;UI.anim=1;save();render();return true}
  if(a==='drnext'){UI.drv=(UI.drv|0)+1;UI.anim=1;render();return true}
  if(a==='drskip'){UI.drv=999;render();return true}
  return false}
on('newSeason',()=>{try{const c=S.dr&&S.dr.cur;if(c&&!c.done)drFinal(null)}catch(e){}});
const DRCSS=`.dr-hero h1{margin:4px 0 6px}.dr-dec .btn{min-height:44px;white-space:nowrap}.dr-skip{margin-top:8px;min-height:48px}.dr-tot{margin:0 0 10px}.dr-tl{margin:6px 0 0;font:800 22px/1.1 var(--d);text-transform:uppercase}
.dr-rail{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:0 0 10px}.dr-rail span{display:flex;flex-direction:column;align-items:center;padding:6px 0;border-radius:8px;background:var(--pn2);border:1px solid var(--ln);font:700 12px/1.1 var(--d);color:var(--mu)}
.dr-rail span.has{color:var(--ink)}.dr-rail span.on{background:var(--tc);color:var(--tct);border-color:var(--tc2)}.dr-rail i{font-style:normal;font-size:16px}
.dr-card{position:relative;overflow:hidden;padding:16px 16px 18px;border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--c1) 75%,#000),#0a0f0d 90%);border:1px solid color-mix(in srgb,var(--c2) 40%,transparent);box-shadow:0 10px 30px rgba(0,0,0,.4);animation:drIn .45s var(--ease)}
.dr-k{display:flex;gap:10px;font:800 13px/1 var(--d);text-transform:uppercase;letter-spacing:.12em;color:var(--gold)}.dr-club{margin-top:14px;font:700 15px/1.2 var(--d);text-transform:uppercase;letter-spacing:.06em;color:var(--mu)}
.dr-nm{display:block;margin-top:4px;font:800 34px/1 var(--d);text-transform:uppercase;max-width:78%}.dr-ln{margin-top:6px;font-weight:600}.dr-b{position:absolute;right:14px;top:40px;opacity:.9}
.dr-acts{display:grid;grid-template-columns:1fr 1.6fr;gap:8px;margin-top:12px}.dr-acts .btn{min-height:48px}
@keyframes drIn{from{transform:translateY(14px) scale(.97);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.dr-card{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=DRCSS;document.head.appendChild(st)}
