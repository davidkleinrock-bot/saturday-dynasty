/* ---------- sim ahead with smart stops (backlog #2), plus the season-2 glue ----------
   From the hub: "Sim ahead" opens a sheet. Pick a target (any of your coming games, the first committee ranking,
   the end of the regular season, the bowls and playoff, the title game), choose whether your own games are simmed or
   stop the run, and which events stop it early. The run sims round after round in one go (no weekly show in between)
   and ends on ONE combined recap: every result, the poll movement, storylines, records and the headlines.
   State: S.sa = {mode:0 sim my games | 1 stop at my games, off:{stopKey:1} stops turned off, seen:{pid:1} recruits
   already flagged}. UI.saOpen (sheet), UI.sar (recap of the last run).
   Shared files call in through: saBtn() (ctaBar), s2Hub(rc) (homeView), s2AfterRender(app,tab,off) (render0),
   s2Act(a,v) (act), s2ShowSteps(sh,add) / s2ShowBody(k,sh) (weekly show in 97-feel.js), rbHistCard() (History). */
const SASTOP=[['inj','Starter injured'],['rec','Recruiting decisions'],['job','Job, AD and staff news'],['rk','Top 25 in or out'],['riv','Rivalry week']];
onUpgrade(s=>{s.sa??={};s.sa.mode??=0;s.sa.off??={};s.sa.seen??={}});
const saOn=k=>!(S.sa&&S.sa.off[k]);
const saMine=()=>{const L=[];if(S.ph!=='reg')return L;for(let i=S.wk;i<S.sch.length;i++){const g=S.sch[i].find(hasU);if(g)L.push({g,i})}return L};
// targets: {k,lab,sub,arg}
function saTargets(){const T0=[],reg=S.ph==='reg';
  if(reg){const L=saMine().filter(x=>x.i>S.wk);for(const x of L.slice(0,12)){const op=oth(x.g,S.u);T0.push({k:'g',arg:x.i,lab:`${wkLab(x.i)} · ${x.g.h===S.u?'vs':'@'} ${rkTag(op)}${tn(op)}`,sub:x.g.rv?'Rivalry game':S.rk[op]<=25?'Ranked opponent':x.g.c?'Conference game':'Non-conference',hot:x.g.rv||S.rk[op]<=25})}
    if(wkNo(S.wk)<10)T0.push({k:'cr',lab:'First committee ranking',sub:'Stops after Week 9, when the Playoff Committee speaks'});
    T0.push({k:'reg',lab:'End of the regular season',sub:'Stops before title week'})}
  if(reg||S.ph==='ccg')T0.push({k:'bowl',lab:'Bowls and the playoff',sub:'Through title week, stops when the field is set'});
  if(S.ph!=='p4'&&S.ph!=='po3'&&S.ph!=='off')T0.push({k:'title',lab:'The national title game',sub:'Stops before the final'});
  return T0}
function saArrived(t,steps){if(S.ph==='off')return 'The season is over';
  if(t.k==='g')return S.ph!=='reg'||S.wk>=t.arg?'You are here':'';
  if(t.k==='cr')return S.ph!=='reg'||wkNo(S.wk)>=10?'The committee has spoken':'';
  if(t.k==='reg')return S.ph!=='reg'?'The regular season is done':'';
  if(t.k==='bowl')return isPost()?'The bowls and playoff field are set':'';
  if(t.k==='title')return S.ph==='p4'||S.ph==='po3'?'Title game up next':'';return ''}
const saStarters=()=>{const s=new Set();if(typeof starters!=='function')return s;for(const p of POS)for(const x of starters(p).slice(0,START[p]||1))s.add(x.i);return s};
function saNewNews(old){const n=S.news;for(let k=0;k<n.length;k++){if(n[k]===old[0]&&(old.length<2||n[k+1]===old[1]))return n.slice(0,k)}return n.slice(0,12)}
// Something worth stopping for before this round is played?
function saPreStop(steps,t){const gm=uGame();if(!steps)return null;
  if(gm&&(S.ph!=='reg'))return{k:'game',ic:'play',tx:`${esc(gLabel(gm))} is next: ${vsAt(gm)} ${tagOf(oth(gm,S.u))}${tn(oth(gm,S.u))}.`,go:'home'};
  if(gm&&saOn('riv')&&gm.rv)return{k:'riv',ic:'legacy',tx:`Rivalry week. ${tn(oth(gm,S.u))} and the ${esc(T(S.u).tr||'trophy')} are next.`,go:'home'};
  if(gm&&S.sa.mode===1)return{k:'game',ic:'play',tx:`Game day: ${vsAt(gm)} ${tagOf(oth(gm,S.u))}${tn(oth(gm,S.u))}.`,go:'home'};
  if(saOn('rec')&&S.rw&&!S.rw.auto&&typeof visitErr==='function'){const vc=visitCtx();if(vc.ok&&!vc.bye){const p=S.pool.find(p=>p.b&&p.st>=4&&p.cm==null&&!S.sa.seen[p.i]&&!visitErr(p)&&p.vw!==S.rw.w&&myRank(p)<=3);
    if(p){S.sa.seen[p.i]=1;return{k:'rec',ic:'home2',tx:`Visit window: ${pnm(p)} would take an official visit for your home game. You are ${ordn(myRank(p))} on his list.`,go:'recruit',pid:p.i}}}}
  return null}
function saPostStop(pre){const u=S.u,out=[];
  if(saOn('inj'))for(const p of S.ros)if(pre.st.has(p.i)&&p.inj>=3&&!pre.inj.has(p.i)){out.push({k:'inj',ic:'x',tx:`${p.p} ${esc(p.f+' '+p.l)}, a starter, is out ${p.inj} weeks (${esc((p.ijn||'injury').toLowerCase())}).`,go:'team'});break}
  if(saOn('rec')){for(const p of S.pool)if(pre.cm.has(p.i)&&p.cm!==u){out.push({k:'rec',ic:'recruit',tx:p.cm!=null?`Flip: ${pnm(p)} left your class for ${tn(p.cm)}.`:`${pnm(p)} decommitted. He is back on the market.`,go:'recruit',pid:p.i});break}
    for(const p of S.pool)if(p.b&&p.st>=4&&pre.top3.has(p.i)&&p.cm!=null&&!pre.cm.has(p.i)){out.push({k:'rec',ic:'recruit',tx:p.cm===u?`Decision day: ${pnm(p)} commits to ${tn(u)}!`:`Decision day: ${pnm(p)} picks ${tn(p.cm)} over you.`,go:'recruit',pid:p.i});break}}
  if(saOn('job')){const ad=S.ad||{};if(ad.warn&&!pre.warn)out.push({k:'job',ic:'megaphone',tx:'Hot seat: your athletic director is unhappy with the direction of the program.',go:'legacy'});
    else if(ad.mid&&!pre.mid)out.push({k:'job',ic:'megaphone',tx:'Midseason check-in with your athletic director.',go:'legacy'});
    const E=pre.ev||[],jo=E.find(x=>x.k==='jobOffer'),hs=E.find(x=>x.k==='hotSeat'),sw=E.find(x=>x.k==='staffWatch');
    if(jo&&jo.e.kind==='interest'&&jo.e.id!=null)out.unshift({k:'job',ic:'megaphone',tx:`${tn(jo.e.id)} have reached out about you. Listen or pass from the hub.`,go:'home'});
    else if(jo&&jo.e.kind==='end'){const L=jo.e.ids||[];out.unshift({k:'job',ic:'megaphone',tx:jo.e.fired?'You have been let go. Schools with openings are calling.':`Job offer${L.length>1?'s':''}: ${L.slice(0,3).map(i=>tn(i)).join(', ')} want${L.length>1?'':'s'} to talk.`,go:'home'})}
    if(hs&&!out.some(o=>o.k==='job'&&/Hot seat/.test(o.tx)))out.push({k:'job',ic:'megaphone',tx:'Hot seat: your athletic director is unhappy with the direction of the program.',go:'legacy'});
    if(sw&&sw.e.c)out.push({k:'job',ic:'megaphone',tx:`Bigger schools are asking about your ${sw.e.sd==='oc'?'offensive':'defensive'} coordinator ${esc(sw.e.c.n)}.`,go:'home'});
    if(!E.length){const nw=pre.nn.find(n=>/job offer|wants to interview|is calling|offers? you|interested in (?:hiring|you)|reached out about/i.test(n));if(nw)out.push({k:'job',ic:'megaphone',tx:nw,go:'home'})}}
  if(saOn('rk')){const a=pre.rk<=25,b=(S.rk[u]||99)<=25;if(a!==b)out.push({k:'rk',ic:'rank',tx:b?`${tn(u)} are into the Top 25 at #${S.rk[u]}.`:`${tn(u)} drop out of the Top 25.`,go:'season'})}
  return out[0]||null}
/* carousel / staff events seen during a sim-ahead step (71-carousel.js, 15-program.js, 16-staff.js) */
let SAEV=null;
on('jobOffer',e=>{if(SAEV)SAEV.push({k:'jobOffer',e:e||{}})});
on('hotSeat',e=>{if(SAEV&&e&&e.user)SAEV.push({k:'hotSeat',e})});
on('staffWatch',e=>{if(SAEV)SAEV.push({k:'staffWatch',e:e||{}})});
function saRun(t){const u=S.u,t0=(typeof performance!=='undefined'?performance:Date).now(),w0=S.wkey,rc0=recs()[u],R0={w:rc0.w,l:rc0.l,rk:S.rk[u]||99,lab:roundName(),rks:{...S.rk}},weeks=[],news=[];let steps=0,stop=null,guard=0;
  UI.saOpen=0;
  while(guard++<40){const ar=saArrived(t,steps);if(ar){stop={k:'done',ic:'ff',tx:ar};break}
    const ps=saPreStop(steps,t);if(ps){stop=ps;break}
    const pre={st:saStarters(),inj:new Set(S.ros.filter(p=>p.inj>0).map(p=>p.i)),cm:new Set(S.pool.filter(p=>p.cm===u).map(p=>p.i)),top3:new Set(S.pool.filter(p=>p.b&&p.cm==null&&p.sg>=2&&myRank(p)>0&&myRank(p)<=3).map(p=>p.i)),
      warn:!!(S.ad&&S.ad.warn),mid:!!(S.ad&&S.ad.mid),rk:S.rk[u]||99},old=S.news.slice(0,2),lab=roundName(),gm=uGame();
    S.lastRes=null;SAEV=[];try{if(gm){const g=newGame(gm.h,gm.a,true);simGame(g);finishUser(g)}else completeRound()}finally{pre.ev=SAEV;SAEV=null}
    UI.show=null;steps++;const nn=saNewNews(old);news.push(...nn);pre.nn=nn;
    const r=gm?S.lastRes:null;weeks.push({lab,r:r?{won:r.won,us:r.us,them:r.them,op:r.op,ot:r.ot,rk:r.rk}:null,rk:S.rk[u]||99});
    if(typeof slAhead==='function')try{slAhead()}catch(e){}
    stop=saPostStop(pre);if(stop)break}
  const rc1=recs()[u],ms=(typeof performance!=='undefined'?performance:Date).now()-t0;
  UI.sar={w0,R0,R1:{w:rc1.w,l:rc1.l,rk:S.rk[u]||99,lab:roundName()},weeks,news:[...new Set(news.reverse())].filter(n=>!/^(Win|Loss): /.test(n)&&!/^(School record|League record|Milestone): /.test(n)&&!(S.sl&&S.sl.a.some(a=>a.b.some(b=>b.tx===n)))).slice(0,10),stop,ms:Math.round(ms),steps};
  UI.show=null;return UI.sar}
/* ----- views ----- */
function saBtn(){if(!S||S.ph==='off'||S.live)return '';if(!saTargets().length)return '';return `<button class="btn gh sa-b" data-a="sa" aria-label="Sim ahead">${ico('ff',18)}<span>Ahead</span></button>`}
function saSheet(){const T0=saTargets(),m=S.sa.mode;
  const row=(x,i)=>`<button class="sa-t ${x.hot?'hot':''}" data-a="sago" data-v="${i}"><div class="grow"><b>${x.lab}</b><span>${esc(x.sub)}</span></div>${ico('ff',18)}</button>`;
  const gs=T0.filter(x=>x.k==='g'),ot=T0.filter(x=>x.k!=='g');
  return `<div class="shade sa-shade" data-a="sax"></div><div class="psheet sa-sheet" role="dialog" aria-label="Sim ahead"><div class="grab"></div><div class="lab">Sim ahead</div><h2 style="margin-top:6px">Where to?</h2>
  <div class="seg sa-seg"><button class="${m===0?'on':''}" data-a="samode" data-v="0">Sim my games</button><button class="${m===1?'on':''}" data-a="samode" data-v="1">Stop at my games</button></div>
  <div class="sa-ts">${ot.map(x=>row(x,T0.indexOf(x))).join('')}</div>
  ${gs.length?`<div class="lab aw-sl">Up to a game of your choice</div><div class="sa-ts">${gs.map(x=>row(x,T0.indexOf(x))).join('')}</div>`:''}
  <div class="lab aw-sl">Stop early for</div><div class="sa-st">${SASTOP.map(([k,l])=>`<button class="tgl ${saOn(k)?'on':''}" data-a="sastop" data-v="${k}" role="switch" aria-checked="${saOn(k)}"><span><b>${l}</b></span><i></i></button>`).join('')}</div>
  <p class="mu sm">Your postseason games always stop the run. Weekly decisions are skipped while you sim.</p><button class="btn wide" data-a="sax">Cancel</button></div>`}
function saRecap(){const x=UI.sar,u=S.u,rcs=recs(),A=x.R0,B=x.R1;
  const rk=v=>v<=25?'#'+v:'NR',st=x.stop;
  const wk=x.weeks.map(w=>w.r?`<div class="sa-w"><span class="sa-wl">${esc(w.lab.replace('Playoff ',''))}</span><span class="res ${w.r.won?'W':'L'}">${w.r.won?'W':'L'}</span><b>${w.r.us}-${w.r.them}${w.r.ot?' OT':''}</b>${badge(w.r.op,22)}<span class="grow sa-op">${w.r.rk<=25?'#'+w.r.rk+' ':''}${tn(w.r.op)}</span><span class="sa-rk">${rk(w.rk)}</span></div>`
    :`<div class="sa-w bye"><span class="sa-wl">${esc(w.lab.replace('Playoff ',''))}</span><span class="grow mu">No game</span><span class="sa-rk">${rk(w.rk)}</span></div>`).join('');
  const P=typeof gdPoll==='function'?gdPoll():{rk:S.rk},top=S.T.map(t=>t.id).sort((a,b)=>(S.rk[a]||99)-(S.rk[b]||99)).slice(0,10);
  const mv=id=>{const p=A.rks[id]||99,r=S.rk[id];if(p===r)return '<i class="mvr">–</i>';if(p>25)return '<i class="mvr new">New</i>';return p>r?`<i class="mvr u">▲${p-r}</i>`:`<i class="mvr d">▼${r-p}</i>`};
  const beats=S.sl?S.sl.a.map(a=>{const L=a.b.filter(b=>b.w>=x.w0);return L.length?{...L[L.length-1],k:a.k,t:a.t,u:a.t===u,n:L.length}:null}).filter(Boolean).sort((a,b)=>(b.u-a.u)||b.w-a.w).slice(0,6):[];
  const recs2=typeof rbSince==='function'?rbSince(x.w0).filter(e=>e.lv==='l'||e.lv==='m'||e.t===u||e.bt===u).slice(0,8):[];
  return `<div class="aw-ov sa-ov" role="dialog" aria-label="While you were away"><div class="aw-bg"></div><div class="aw-top"><span class="aw-live">${esc(A.lab)} → ${esc(B.lab)}</span><button class="aw-x" data-a="sardone">Done</button><h2>While you were away</h2></div>
  <div class="aw-body">${st&&st.k!=='done'?`<div class="sa-stop k-${st.k}"><span class="sa-si">${ico(st.ic||'bolt',20)}</span><div class="grow"><div class="lab">Stopped for you</div><p>${st.tx}</p></div>${st.go&&st.go!=='home'?`<button class="btn sm" data-a="sargo" data-v="${st.go}">${({team:'Team',recruit:'Recruit',legacy:'Program',season:'Polls'})[st.go]||'Go'}</button>`:''}</div>`:st?`<div class="sa-stop k-done"><span class="sa-si">${ico('ff',20)}</span><div class="grow"><div class="lab">Arrived</div><p>${esc(st.tx)}.</p></div></div>`:''}
  <div class="card stats3 sa-sum"><div><b>${A.w}-${A.l} → ${B.w}-${B.l}</b><span>Record</span></div><div><b>${rk(A.rk)} → ${rk(B.rk)}</b><span>Top 25</span></div><div><b>${x.steps}</b><span>Round${x.steps===1?'':'s'}</span></div></div>
  ${wk?`<div class="lab aw-sl">Results</div><div class="sa-ws">${wk}</div>`:''}
  ${beats.length?`<div class="lab aw-sl">Storylines</div>${slList(beats.map(b=>({...b})))}`:''}
  ${recs2.length?`<div class="lab aw-sl">Records and milestones</div><div class="rb-log">${recs2.map(e=>`<div class="rb-e ${e.lv}"><b>${e.lv==='l'?'League':e.lv==='m'?'Coach':e.lv==='p'?'Player':'School'}</b><span>${e.tx}</span></div>`).join('')}</div>`:''}
  <div class="lab aw-sl">${esc(P.n||'Top 25')} · top 10</div><div class="sa-t10">${top.map((id,i)=>`<div class="sa-tr ${id===u?'me':''}"><span class="aw-rn">${i+1}</span>${badge(id,22)}<b>${tn(id)}</b><span class="mu">${recStr(id,rcs)}</span>${mv(id)}</div>`).join('')}</div>
  ${(S.rk[u]||99)>10?`<div class="sa-you">${badge(u,22)}<span>${tn(u)} ${(S.rk[u]||99)<=25?'sit #'+S.rk[u]:'are unranked'}${A.rk!==B.rk?` (${rk(A.rk)} when you left)`:''}</span></div>`:''}
  ${x.news.length?`<div class="lab aw-sl">Headlines</div><ul class="feed sa-feed">${x.news.map(n=>`<li>${n}</li>`).join('')}</ul>`:''}</div>
  <div class="aw-ft"><button class="btn pri go" data-a="sardone">Back to the hub ${ico('chev',20)}</button></div></div>`}
/* ----- glue for shared files ----- */
function s2Hub(rc){if(!S||S.ph==='off')return '';let h='';try{if(typeof slAhead==='function')slAhead()}catch(e){}
  try{h+=typeof tmCard==='function'?tmCard():''}catch(e){if(typeof console!=='undefined')console.error(e)}
  try{h+=slHubCard()}catch(e){if(typeof console!=='undefined')console.error(e)}return h}
function s2AfterRender(app,tab,off){if(!S||S.live||!app||!app.insertAdjacentHTML)return;let h='';
  try{if(UI.sar&&!UI.show)h=saRecap();else if(UI.saOpen&&!UI.show)h=saSheet();else if(UI.rbOpen)h=rbView()}catch(e){if(typeof console!=='undefined')console.error(e);UI.sar=null;UI.saOpen=0;h=''}
  if(h)app.insertAdjacentHTML('beforeend',h)}
function s2Act(a,v){if(!S)return false;if(rbAct(a,v))return true;if(typeof tmAct==='function'&&tmAct(a,v))return true;
  if(a==='sa'){if(S.live)return true;UI.saOpen=1;render();return true}
  if(a==='sax'){UI.saOpen=0;render();return true}
  if(a==='samode'){S.sa.mode=+v?1:0;save();render();return true}
  if(a==='sastop'){if(S.sa.off[v])delete S.sa.off[v];else S.sa.off[v]=1;save();render();return true}
  if(a==='sago'){const t=saTargets()[+v];if(!t)return true;saRun(t);UI.tab='home';UI.anim=1;save();render();const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0;return true}
  if(a==='sardone'){UI.sar=null;UI.anim=1;render();return true}
  if(a==='sargo'){UI.sar=null;UI.tab=v;UI.anim=1;if(v==='season'){UI.seg='t25'}render();return true}
  return false}
// weekly show: a storylines step and a record-book step, only when something happened this round
function s2ShowSteps(sh,add){try{if(slWeek().length){sh.sto=slWeek().slice().sort((a,b)=>(b.t===S.u)-(a.t===S.u)).slice(0,5);add.push('sto')}
  const rb=rbWeek();if(rb.length){const pr={l:0,s:1,m:2,p:3};sh.rbw=rb.slice().sort((a,c)=>(pr[a.lv]??4)-(pr[c.lv]??4)).slice(0,6);add.unshift('rbw')}}catch(e){}}
function s2ShowBody(k,sh){if(k==='sto')return{title:'Storylines',body:slList(sh.sto||[])};
  if(k==='rbw'){const L=sh.rbw||[],big=L[0];return{title:big.lv==='l'||big.lv==='s'?'Record broken':'Milestone',body:`<div class="sa-rb">${badge(big.t!=null&&S.T[big.t]?big.t:S.u,56)}<b>${big.lv==='l'?'League record':big.lv==='s'?'School record':big.lv==='m'?'Coach milestone':'Milestone'}</b><p>${big.tx}</p></div>${L.length>1?`<div class="rb-log">${L.slice(1).map(e=>`<div class="rb-e ${e.lv}"><b>${e.lv==='l'?'League':e.lv==='m'?'Coach':e.lv==='p'?'Player':'School'}</b><span>${e.tx}</span></div>`).join('')}</div>`:''}`}}
  return null}
const SACSS=`.sa-b{min-width:56px;padding:0 10px;flex-direction:column;gap:1px;font-size:11px}.sa-b span{font:800 11px/1 var(--d);letter-spacing:.06em}
.sa-shade{z-index:44}.sa-sheet{z-index:45}.sa-seg{margin:12px 0 4px}
.sa-ts{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.sa-t{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);color:var(--ink);text-align:left}
.sa-t.hot{border-color:color-mix(in srgb,var(--gold) 45%,var(--ln))}.sa-t b{display:block;font:800 17px/1.1 var(--d);text-transform:uppercase}.sa-t span{display:block;margin-top:3px;font-size:13px;color:var(--mu)}
.sa-st{display:flex;flex-direction:column;gap:6px}.sa-st .tgl{min-height:48px}
.sa-ov{z-index:46;cursor:default}
.sa-stop{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:linear-gradient(120deg,color-mix(in srgb,var(--tc) 40%,var(--pn2)),var(--pn));border:1px solid var(--tc2);animation:awPop .4s var(--ease) both}
.sa-stop p{margin:4px 0 0;font-size:15px;line-height:1.35}.sa-stop.k-done{background:var(--pn2);border-color:var(--ln2)}.sa-si{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.08);color:var(--gold)}
.sa-sum{margin:12px 0 0}.sa-sum b{font-size:19px}
.sa-ws{display:flex;flex-direction:column;gap:4px}.sa-w{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 10px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}
.sa-w.bye{opacity:.7}.sa-wl{flex:none;width:62px;font:700 12px/1.1 var(--d);text-transform:uppercase;color:var(--mu)}.sa-w b{flex:none;font:800 16px/1 var(--d);min-width:48px}
.sa-op{min-width:0;font:800 15px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sa-rk{flex:none;font:700 13px/1 var(--d);color:var(--gold);min-width:30px;text-align:right}
.sa-t10{display:flex;flex-direction:column;gap:3px}.sa-tr{display:flex;align-items:center;gap:8px;min-height:38px;padding:2px 8px;border-radius:10px}.sa-tr b{flex:1;min-width:0;font:800 16px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sa-tr.me{background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 45%,var(--pn)),var(--pn));box-shadow:inset 3px 0 0 var(--tc2)}.sa-tr .mvr{min-width:34px;text-align:right}
.sa-you{display:flex;align-items:center;gap:8px;margin-top:6px;font:700 14px/1.2 var(--d);text-transform:uppercase}
.sa-feed{margin:0;padding:0 2px}
.sa-rb .badge{display:block;margin:0 auto}.sa-t .grow,.sa-w .grow{flex:1;min-width:0}.sa-w .res{flex:none;width:30px;min-width:0;padding:0;text-align:center}.sa-rb{text-align:center;padding:10px 6px 14px;animation:awPop .5s var(--ease) both}.sa-rb b{display:block;margin-top:8px;font:800 28px/1 var(--d);text-transform:uppercase;color:var(--gold)}.sa-rb p{margin:8px 0 0;font-size:17px;line-height:1.35}
@media (prefers-reduced-motion:reduce){.sa-stop,.sa-rb{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=SACSS;document.head.appendChild(st)}
