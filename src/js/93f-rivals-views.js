/* ---------- League > Rivals: every rivalry of your school, rising heat, the league's hottest (state and rules: 63-rivals.js) ---------- */
/* ----- the Rivals page (League > Rivals) ----- */
const rxRec=(id,o)=>{const r=rivalryRec(id,o);if(!r)return{me:0,them:0,r:null};return{me:id===r.a?r.wa:r.wb,them:id===r.a?r.wb:r.wa,r}};
function rxNext(id,o){if(S.ph!=='reg')return null;for(let w=S.wk;w<S.sch.length;w++){const g=S.sch[w].find(x=>(x.h===id&&x.a===o)||(x.h===o&&x.a===id));if(g&&g.hs==null)return{w,g}}return null}
function rxMeter(v,lab){const c=v>=70?'#ff5a4f':v>=45?'#ff9f40':'#ffd65a';return `<div class="rx-m" aria-label="Intensity ${v} of 100, ${esc(lab)}"><i style="width:${cl(v,4,100)}%;background:${c}"></i></div>`}
function rxCard(id,x){const op=x.id,R0=rxRec(id,op),s=rvStreak(R0.r),L5=R0.r?R0.r.m.slice(0,5):[],nx=rxNext(id,op),hold=s.id,y0=rwY0(),mine=rwLog(id,op).filter(m=>m.y>=y0),mw=mine.filter(m=>m.w===id).length;
  const sub=x.pri?'Primary rival · rivalry week':x.dyn?`Emerged ${S.rx.dyn[x.k]?S.rx.dyn[x.k].y:''}`:x.an?'Annual game':'When the schedule allows';
  return `<div class="card rx-c" style="--r1:${esc(T(op).c1)}"><div class="rx-h">${badge(op,44)}<div class="grow"><b class="rx-n">${tn(op)}</b><span class="rx-s">${esc(sub)}</span></div><span class="rx-tg t${x.dyn&&x.i<45?0:rxTier(x.i)}">${esc(x.lab)}</span></div>
  <div class="rx-tr">${ico('legacy',15)}<span>${esc(x.tr)}</span>${hold!=null?`<em>${hold===id?'In your case':'Held by '+esc(T(hold).ab)}</em>`:''}</div>
  <div class="rx-ml"><span class="lab">Intensity</span>${rxMeter(x.i,x.lab)}<b>${x.i}</b></div>
  <div class="rx-g"><div><b>${R0.me}-${R0.them}</b><small>All-time</small></div><div><b class="${s.id===id?'W':s.id!=null?'L':''}">${s.n?(s.id===id?'W':'L')+s.n:'—'}</b><small>Streak</small></div>
  <div><span class="rx-l5">${L5.length?L5.slice().reverse().map(m=>`<i class="${m.w===id?'W':'L'}" title="${m.y}: ${m.ws}-${m.ls}">${m.w===id?'W':'L'}</i>`).join(''):'<small>None yet</small>'}</span><small>Last 5</small></div></div>
  <div class="rx-ft"><span>${!nx&&L5[0]&&L5[0].y===S.yr?`Played this season: ${L5[0].w===id?'won':'lost'} ${L5[0].ws}-${L5[0].ls}`:nx?`${wkLab(nx.w)} · ${nx.g.h===id?'home':isNeu(nx.g)?'neutral site':'at '+esc(T(op).ab)}`:S.ph==='reg'?'Not on this year\u2019s schedule':'Next season\u2019s schedule decides'}</span><span>${mine.length?`Since ${y0}: ${mw}-${mine.length-mw}`:''}</span></div></div>`}
function rxView(){if(!S||!S.rx)return '';const u=S.u,L=rxList(u),X=S.rx,held=L.filter(x=>{const r=rivalryRec(u,x.id);return r&&rvHolder(r)===u}).length;
  const heat=Object.entries(X.heat).map(([k,v])=>[+k,v]).filter(([k,v])=>S.T[k]&&v>=2&&!rxIs(u,k)).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const C=rxCache(),top=[...C.P.values()].filter(x=>x.a!==u&&x.b!==u&&rxIs(x.a,x.b)).map(x=>({x,v:rxInt(x.a,x.b)})).sort((a,b)=>b.v-a.v).slice(0,10);
  const hot=heat.length?`<h2>Rising heat</h2><div class="card"><p class="mu sm" style="margin:0 0 8px">Close games, upsets, title games and recruiting battles build heat. At ${RX_DYN} a school becomes a rival${Object.values(X.dyn).some(d=>d.a===u||d.b===u)?' (once your current new rivalry cools)':''}.</p>${heat.map(([k,v])=>`<div class="rx-ht">${badge(k,26)}<span class="grow"><b>${tn(k)}</b><small>${esc(X.hw[k]||'')}</small></span><div class="rx-m sm"><i style="width:${cl(v/RX_DYN*100,4,100)}%;background:#ffd65a"></i></div><b>${v}</b></div>`).join('')}</div>`:'';
  const lg=top.length?`<h2>Hottest rivalries in the league</h2><div class="list">${top.map(({x,v})=>{const r=rivalryRec(x.a,x.b),hd=rvHolder(r);return `<div class="li rx-li"><span class="rx-pb">${badge(x.a,24)}${badge(x.b,24)}</span><div class="grow"><div class="t">${esc(rxTr(x.a,x.b))}</div><div class="s">${esc(T(x.a).ab)} ${r?r.wa:0}-${r?r.wb:0} ${esc(T(x.b).ab)} · ${esc(rxLabel(x.a,x.b))} ${v}</div></div>${hd!=null?badge(hd,24):''}</div>`}).join('')}</div>`:'';
  const log=X.log.length?`<details class="aw-det"><summary><span class="lab">Rivalry notes</span><span class="tag">${X.log.length}</span></summary><ul class="feed">${X.log.map(l=>`<li>${l.y}: ${l.tx}</li>`).join('')}</ul></details>`:'';
  return `<div class="card rx-top"><div class="grow"><span class="lab">Your rivals</span><b class="rx-big">${L.length} rivalr${L.length===1?'y':'ies'} · ${held} troph${held===1?'y':'ies'} held</b><small class="mu">Rival games bring a louder, fuller house, a focus edge that grows with intensity, booster money and recruits in their region watching.</small></div></div>
  ${L.map(x=>rxCard(u,x)).join('')||'<div class="card empty"><p class="mu" style="margin:0">No rivals yet. Heat builds with every close game.</p></div>'}${hot}${lg}${log}`}
// League section: a Rivals segment after Standings
if(typeof LSEG!=='undefined'&&!LSEG.some(x=>x[0]==='rivals'))LSEG.splice(4,0,['rivals','Rivals']);
const rxLgBody0=lgBody;
lgBody=function(seg,rc){if(seg==='rivals')return rxView();return rxLgBody0(seg,rc)};
const rxLgHome0=lgHome;
lgHome=function(rc){let h=rxLgHome0(rc);try{const L=rxList(S.u),x=L[0];if(x){const r=rivalryRec(S.u,x.id),s=rvStreak(r);
  h=h.replace(/(<button class="mn-row[^"]*" data-a="mnrow" data-v="league:rivals">[\s\S]*?<small>)[\s\S]*?(<\/small>)/,`$1${L.length} rival${L.length>1?'s':''} · ${esc(T(x.id).ab)} ${s.n?(s.id===S.u?'W':'L')+s.n:''} · ${esc(x.lab)}$2`)}}catch(e){}return h};
const RXCSS=`.rx-top{display:flex;gap:10px;padding:14px}.rx-big{display:block;font:800 22px/1.1 var(--d);text-transform:uppercase;margin:2px 0 4px}
.rx-c{padding:12px 14px;margin-top:10px;background:linear-gradient(135deg,color-mix(in srgb,var(--r1,#444) 26%,var(--pn,#111)),var(--pn,#111) 60%)}
.rx-h{display:flex;align-items:center;gap:10px}.rx-n{display:block;font:800 20px/1.1 var(--d);text-transform:uppercase}.rx-s{font-size:12px;color:var(--mu)}
.rx-tg{font:800 12px/1 var(--d);letter-spacing:.06em;text-transform:uppercase;padding:6px 8px;border-radius:8px;background:#3a3320;color:#ffd65a}
.rx-tg.t2{background:#4a2c12;color:#ffb347}.rx-tg.t3{background:#5a1712;color:#ff8a80}.rx-tg.t0{background:#1d3a2c;color:#7ef0b0}
.rx-tr{display:flex;align-items:center;gap:6px;margin:8px 0 6px;font:700 15px/1.2 var(--d);text-transform:uppercase;color:#ffd65a}.rx-tr em{margin-left:auto;font:600 12px/1 var(--b,inherit);text-transform:none;color:var(--mu);font-style:normal}
.rx-ml{display:grid;grid-template-columns:64px 1fr 30px;gap:8px;align-items:center}.rx-ml b{text-align:right;font:800 16px/1 var(--d)}
.rx-m{height:10px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden}.rx-m.sm{width:70px;height:8px}.rx-m i{display:block;height:100%;border-radius:5px}
.rx-g{display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:6px;margin-top:10px}.rx-g>div{display:flex;flex-direction:column;align-items:flex-start;padding:7px 8px;border-radius:10px;background:rgba(0,0,0,.25)}
.rx-g b{font:800 20px/1 var(--d)}.rx-g b.W{color:var(--win,#5be38f)}.rx-g b.L{color:var(--loss,#ff6b6b)}.rx-g small{font-size:11px;color:var(--mu);margin-top:3px;text-transform:uppercase;letter-spacing:.04em}
.rx-l5{display:flex;gap:3px}.rx-l5 i{width:20px;height:20px;border-radius:5px;display:grid;place-items:center;font:800 11px/1 var(--d);font-style:normal;background:#2c3a33;color:#9ff0c0}.rx-l5 i.L{background:#3d2626;color:#ff9a9a}
.rx-ft{display:flex;justify-content:space-between;gap:8px;margin-top:8px;font-size:12px;color:var(--mu)}
.rx-ht{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--ln)}.rx-ht small{display:block;font-size:11px;color:var(--mu)}.rx-ht>b{font:800 16px/1 var(--d);min-width:28px;text-align:right}
.rx-pb{display:flex;gap:2px}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=RXCSS;document.head.appendChild(st)}
