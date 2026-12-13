/* ---------- awards views: bracket reveal, awards night, award watch, history sections ----------
   Shared files call in through: awAfterRender(app,tab,off) (render0), awHubCard() (homeView), awHistSeg() (History),
   honorsBlock(p) (player card), awAct(a,v) (act). Overlays never show over a live game or E's weekly show. */
const awMe=x=>x&&x.t===S.u;
const awRow=(x,o)=>{o=o||{};return `<div class="aw-row ${awMe(x)?'me':''} ${o.win?'win':''}" ${o.st||''}>${o.r?`<span class="aw-rn">${o.r}</span>`:''}${badge(x.t,o.sz||30)}<div class="aw-g"><b>${esc(x.n)}</b><span>${esc(x.p)}${x.y&&x.p!=='HC'?' · '+YR[cl(x.y,1,4)]:''} · ${tn(x.t)}</span>${x.ln?`<em>${esc(x.ln)}</em>`:''}</div>${o.tail||''}${awMe(x)?'<span class="tag t">Yours</span>':''}</div>`};

/* ----- bracket reveal ----- */
function brView(){const st=UI.brS|0,sd=S.seed,rc=recs(),N=12,shown=Math.min(st,N),u=S.u,my=seedOf(u),rk=selRank(),ch=new Set(S.cch||[]);
  const seedRow=i=>{const id=sd[i],on=N-shown<=i;if(!on)return `<div class="aw-sd hid"><span class="aw-rn">${i+1}</span><i class="aw-q">?</i></div>`;
    return `<div class="aw-sd ${id===u?'me':''} ${i<4?'bye':''} ${st<=N&&i===N-st?'nw':''}"><span class="aw-rn">${i+1}</span>${badge(id,26)}<b>${tn(id)}</b><span class="aw-rc">${recStr(id,rc)}</span>${ch.has(id)?'<span class="tag y">Champ</span>':''}${i<4?'<span class="tag g">Bye</span>':''}</div>`};
  let body,foot;
  if(st<=N){const cur=st?sd[N-st]:null;
    body=`<div class="aw-call">${st===0?'<b>Selection day</b><span>Twelve teams. Four byes. One title.</span>':cur===u?`<b>You're in!</b><span>${tn(u)} are the #${N-st+1} seed</span>`:`<b>#${N-st+1} seed</b><span>${tn(cur)}</span>`}</div><div class="aw-sds">${sd.map((_,i)=>seedRow(i)).join('')}</div>`;
    foot=`<button class="btn pri go" data-a="awbr">${st===0?'Reveal the field':st<N?'Next seed':'See the bracket'} ${ico('chev',20)}</button>`}
  else{const pair=(a,b,lab)=>`<div class="aw-m"><div class="aw-ml">${lab}</div>${[a,b].map(id=>id==null?'<div class="aw-mt tbd"><span class="aw-rn">–</span><b>Winner</b></div>':`<div class="aw-mt ${id===u?'me':''}"><span class="aw-rn">${seedOf(id)}</span>${badge(id,20)}<b>${esc(T(id).ab)}</b><span>${tn(id)}</span></div>`).join('')}</div>`;
    const r1=[[4,11],[5,10],[6,9],[7,8]].map(([x,y])=>pair(sd[x],sd[y],'First round · at #'+(x+1)));
    const qf=[0,1,2,3].map(i=>pair(sd[i],null,'Quarterfinal · #'+(i+1)+' vs #'+(8-i)+'/#'+(9+i)+' winner'));
    const out=S.T.map(t=>t.id).filter(id=>!sd.includes(id)).sort((a,b)=>rk[a]-rk[b])[0],ub=uBowl();
    const me=my?`<div class="aw-you in">${badge(u,40)}<div><b>#${my} seed</b><span>${my<=4?'A first-round bye. You host a quarterfinal.':my<=8?`You host #${17-my} ${tn(sd[16-my])} in the first round.`:`You visit #${17-my} ${tn(sd[16-my])} in the first round.`}</span></div></div>`
      :`<div class="aw-you">${badge(u,40)}<div><b>${out===u?'First team out':'Not in the field'}</b><span>${ub?`Bound for the ${esc(ub.n)} vs ${tn(oth(ub,u))}.`:'No bowl bid this year.'}</span></div></div>`;
    body=`${me}<div class="aw-out">${badge(out,22)}<span>First team out: <b>${tn(out)}</b> · #${rk[out]}</span></div><div class="lab aw-sl">First round</div><div class="aw-br">${r1.join('')}</div><div class="lab aw-sl">Quarterfinals</div><div class="aw-br">${qf.join('')}</div>`;
    foot=`<button class="btn pri go" data-a="awbrx">Continue ${ico('chev',20)}</button>`}
  return `<div class="aw-ov" data-a="${st<=N?'awbr':'awnone'}" role="dialog" aria-label="Playoff bracket reveal"><div class="aw-bg"></div><div class="aw-top"><span class="aw-live">${S.yr} Playoff selection</span>${st<=N?'<button class="aw-x" data-a="awbrs">Skip</button>':''}<h2>${st<=N?'The field is set':'The bracket'}</h2></div><div class="aw-body">${body}</div><div class="aw-ft">${foot}</div></div>`}

/* ----- awards night ----- */
function nightView(){const res=S.aw.res,L=res.l.filter(x=>x.f.length),n=L.length,st=UI.anS|0,last=2*n+1;
  let body,lab='Awards night',title=`${S.yr} Awards`,next='Next';
  if(st===0){body=`<div class="aw-call big"><b>Awards night</b><span>The best in the country, honoured before the bowls kick off.</span></div><div class="aw-list">${L.map(x=>`<div class="aw-ai"><i>${ico('legacy',18)}</i><b>${esc(awardName(x.k))}</b><span>${esc((AWD.find(a=>a.k===x.k)||{}).h||'')}</span></div>`).join('')}</div>`;next='Start the show'}
  else if(st<last){const i=(st-1)>>1,x=L[i],win=(st-1)%2===1,a=AWD.find(z=>z.k===x.k)||{},fs=x.f;lab=`Award ${i+1} of ${n}`;
    body=`<div class="aw-call"><b>${esc(a.n)}</b><span>${esc(a.h||'')}</span></div><div class="lab aw-sl">${win?'And the winner is':'The finalists'}</div>
      <div class="aw-fin">${(win?[fs[0]]:fs).map((f,j)=>awRow(f,{sz:win?52:36,win,st:`style="--dl:${(j*.25).toFixed(2)}s"`})).join('')}</div>${win&&awMe(fs[0])?`<div class="aw-cheer">${tn(S.u)} bring home the ${esc(a.n)}!</div>`:''}
      ${win&&fs.length>1?`<div class="lab aw-sl">Also finalists</div><div class="aw-fin aw-dim">${fs.slice(1).map(f=>awRow(f,{sz:28})).join('')}</div>`:''}`;
    next=win?(i+1<n?'Next award':'See all winners'):'Open the envelope'}
  else{title='Winners';body=`<div class="aw-fin">${L.map(x=>`<div class="aw-wl"><div class="lab">${esc(awardName(x.k))}</div>${awRow(x.f[0],{sz:30})}</div>`).join('')}</div>`;next='Done'}
  return `<div class="aw-ov night" data-a="${st<last?'awan':'awnone'}" role="dialog" aria-label="Awards night"><div class="aw-bg"></div><div class="aw-top"><span class="aw-live">${esc(lab)}</span>${st<last?'<button class="aw-x" data-a="awans">Skip</button>':''}<h2>${esc(title)}</h2></div><div class="aw-body">${body}</div><div class="aw-ft"><button class="btn pri go" data-a="${st<last?'awan':'awanx'}">${next} ${ico('chev',20)}</button></div></div>`}

/* ----- award watch ----- */
function watchList(){const L=(S.aw&&S.aw.wl)||[];return L.map(x=>awRow(x,{r:x.r,tail:x.mv===99?'<i class="aw-mv new">New</i>':x.mv>0?`<i class="aw-mv u">▲${x.mv}</i>`:x.mv<0?`<i class="aw-mv d">▼${-x.mv}</i>`:'<i class="aw-mv">–</i>'})).join('')}
function watchView(){const res=S.aw.res&&S.aw.res.y===S.yr&&(S.aw.res.seen||!isPost())?S.aw.res:null,C=res?null:awCands();
  const lead=k=>{const f=AWS[k],b=ranked(C,f,1)[0];return b?`<div class="aw-wl"><div class="lab">${esc(awardName(k))}</div>${awRow(snap(b),{sz:28})}</div>`:''};
  const body=res?`<div class="lab aw-sl">${S.yr} winners</div><div class="aw-fin">${res.l.filter(x=>x.f.length).map(x=>`<div class="aw-wl"><div class="lab">${esc(awardName(x.k))}</div>${awRow(x.f[0],{sz:28})}</div>`).join('')}</div><button class="btn wide" style="margin-top:12px" data-a="awre">Replay awards night</button>`
    :`<div class="lab aw-sl">${esc(awardName('top'))} race · top 5</div><div class="aw-fin">${watchList()||'<p class="mu">The race starts after Week 1.</p>'}</div><div class="lab aw-sl">Position races · leaders</div><div class="aw-fin">${['qb','rb','wr','def','line','fr'].map(lead).join('')}</div>`;
  return `<div class="shade aw-shade" data-a="awv"></div><div class="psheet aw-sheet" role="dialog" aria-label="Award watch"><div class="grab"></div><div class="lab">Award watch</div><h2 style="margin-top:6px">${res?'Awards':'The '+esc(awardName('top'))+' race'}</h2>${body}<button class="btn wide" style="margin-top:12px" data-a="awv">Close</button></div>`}
function awHubCard(){if(!S.aw||S.ph==='off')return '';const res=S.aw.res&&S.aw.res.y===S.yr&&S.aw.res.seen?S.aw.res:null,L=S.aw.wl||[];if(!res&&!L.length)return '';
  const w=res&&res.l[0].f[0];
  return `<button class="card aw-card" data-a="awv"><div class="aw-ch"><span class="lab">${ico('legacy',16)} ${res?S.yr+' '+esc(awardName('top')):esc(awardName('top'))+' watch'}</span><span class="aw-more">${ico('chev',16)}</span></div>
    ${res?awRow(w,{sz:34}):L.slice(0,3).map(x=>`<div class="aw-mini ${awMe(x)?'me':''}"><span class="aw-rn">${x.r}</span>${badge(x.t,22)}<b>${esc(x.n)}</b><span>${esc(x.p)} · ${esc(T(x.t).ab)}</span>${x.mv===99?'<i class="aw-mv new">New</i>':x.mv>0?`<i class="aw-mv u">▲${x.mv}</i>`:x.mv<0?`<i class="aw-mv d">▼${-x.mv}</i>`:''}</div>`).join('')}</button>`}

/* ----- overlays ----- */
function awAfterRender(app,tab,off){if(!S||S.live||UI.show||!app||!app.insertAdjacentHTML||!S.aw)return;let h='';
  try{if(tab==='home'&&!off&&bracketDue())h=brView();else if(tab==='home'&&!off&&(awardsDue()||UI.awRe)&&S.aw.res&&S.aw.res.y===S.yr)h=nightView();else if(UI.awv)h=watchView()}catch(e){if(typeof console!=='undefined')console.error(e);h=''}
  if(h)app.insertAdjacentHTML('beforeend',h)}
function awAct(a,v){if(!S||S.live||!S.aw)return false;const done=()=>{save();render();return true};
  if(a==='awbr'){UI.brS=(UI.brS|0)+1;render();return true}
  if(a==='awbrs'){UI.brS=13;render();return true}
  if(a==='awbrx'){S.aw.br=S.yr;UI.brS=0;UI.anim=1;return done()}
  if(a==='awan'){UI.anS=(UI.anS|0)+1;render();return true}
  if(a==='awans'){UI.anS=999;render();return true}
  if(a==='awanx'){if(S.aw.res)S.aw.res.seen=1;UI.anS=0;UI.awRe=0;UI.anim=1;return done()}
  if(a==='awre'){UI.awv=0;UI.awRe=1;UI.anS=0;UI.tab='home';render();return true}
  if(a==='awv'){UI.awv=UI.awv?0:1;render();return true}
  if(a==='awnone')return true;
  return false}

/* ----- history room, player card ----- */
function honorsBlock(p){const h=honorsOf(p);if(!h.length)return '';return `<div class="pcs"><div class="lab">Honours</div><div class="aw-hon">${h.slice().reverse().map(x=>`<span class="tag ${/All-/.test(x.t)?'':'y'}">${x.y} · ${esc(x.t)}</span>`).join('')}</div></div>`}
function rvCard(a,b,full){const r=rivalryRec(a,b);if(!r)return '';const tr=T(a).tr||'Rivalry',hd=rvHolder(r),s=rvStreak(r),me=a===r.a?r.wa:r.wb,th=a===r.a?r.wb:r.wa;
  return `<div class="card aw-rv"><div class="aw-rvh">${hd!=null?badge(hd,40):''}<div class="grow"><h3>${esc(tr)}</h3><div class="mu sm">${tn(a)} vs ${tn(b)}${hd!=null?' · held by '+esc(T(hd).ab):''}</div></div><div style="text-align:right"><div class="num">${me}-${th}</div><div class="lab">Series</div></div></div>
    ${s.n?`<div class="aw-st">${s.id===a?'Won':'Lost'} the last ${s.n>1?s.n:''} ${s.n>1?'meetings':'meeting'}</div>`:''}
    ${full?`<div class="aw-mts">${r.m.slice(0,5).map(m=>`<div class="aw-mtg ${m.w===a?'w':'l'}"><b>${m.y}</b>${badge(m.w,20)}<span>${esc(T(m.w).ab)} ${m.ws}-${m.ls}</span></div>`).join('')}</div>`:''}</div>`}
function awHistSeg(){if(!S.aw)return '';const u=S.u,tu=T(u),H=S.aw.h||[],dk=UI.dk||{};
  const mine=[];for(const p of S.ros||[])for(const h of honorsOf(p))mine.push({y:h.y,t:h.t,n:p.f+' '+p.l,p:p.p});
  for(const h of H)for(const a of h.aw||[])if(a.k==='coy'&&a.w&&a.w.t===u&&!mine.some(x=>x.y===h.y&&x.t===awardName('coy')))mine.push({y:h.y,t:awardName('coy'),n:a.w.n,p:'HC'});
  mine.sort((a,b)=>b.y-a.y);
  const crowns=H.filter(h=>h.aw&&h.aw[0]&&h.aw[0].w);const al=H.find(h=>h.al);
  const pairs=S.T.filter(t=>t.riv!=null&&t.id<t.riv&&t.id!==u&&t.riv!==u&&rivalryRec(t.id,t.riv));
  return `${typeof rbHistCard==='function'?rbHistCard():''}<h2>Awards</h2>${mine.length?`<div class="list">${mine.slice(0,12).map(x=>`<div class="li me"><span class="ti2">${ico('legacy',20)}</span><div class="grow"><div class="t">${esc(x.t)}</div><div class="s">${x.y} · ${esc(x.n)} · ${esc(x.p)}</div></div></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Your players and staff have no national honours yet. Awards are handed out before the bowls.</p></div>'}
  ${crowns.length?`<div class="lab aw-sl">${esc(awardName('top'))} winners</div><div class="list">${crowns.slice(0,10).map(h=>{const w=h.aw[0].w;return `<div class="li ${awMe(w)?'me':''}"><span class="rk" style="width:44px">${h.y}</span>${badge(w.t,28)}<div class="grow"><div class="t">${esc(w.n)}</div><div class="s">${esc(w.p)} · ${tn(w.t)}</div></div></div>`}).join('')}</div>`:''}
  ${al?`<details class="aw-det" data-k="awal" ${dk.awal?'open':''}><summary><span class="lab">${al.y} All-League first team</span><span class="tag">${al.al.filter(x=>x.u).length} yours</span></summary><div class="aw-fin">${al.al.map(x=>awRow(x,{sz:24})).join('')}</div></details>
  ${al.ac?`<details class="aw-det" data-k="awac" ${dk.awac?'open':''}><summary><span class="lab">${al.y} All-${esc(cfs(al.ac.cf))} first team</span><span class="tag">${al.ac.l.filter(x=>x.u).length} yours</span></summary><div class="aw-fin">${al.ac.l.map(x=>awRow(x,{sz:24})).join('')}</div></details>`:''}`:''}
  <h2>Rivalries</h2>${tu.riv!=null?rvCard(u,tu.riv,1):''}
  <details class="aw-det" data-k="awrv" ${dk.awrv?'open':''}><summary><span class="lab">Every rivalry in the league</span><span class="tag">${pairs.length}</span></summary><div class="list">${pairs.map(t=>{const r=rivalryRec(t.id,t.riv),hd=rvHolder(r),s=rvStreak(r);
    return `<div class="li"><div class="grow"><div class="t">${esc(t.tr||'Rivalry')}</div><div class="s">${esc(t.ab)} ${r.a===t.id?r.wa:r.wb}-${r.a===t.id?r.wb:r.wa} ${esc(T(t.riv).ab)}${s.n>1?' · '+esc(T(s.id).ab)+' won '+s.n+' straight':''}</div></div>${hd!=null?badge(hd,28):''}</div>`}).join('')}</div></details>`}

/* ----- offseason step: All-League teams ----- */
if(typeof offStep==='function')offStep({k:'allleague',n:'All-League teams',at:15,when:o=>!!(o&&o.al),v:(o,nx)=>{const h=(S.aw.h||[]).find(x=>x.y===S.yr)||{};const L=h.al||[],C=(h.ac&&h.ac.l)||[],m=L.filter(x=>x.u).length,mc=C.filter(x=>x.u).length;
  return `<div class="card stats3" style="margin:0 0 12px"><div><b class="Gd">${m}</b><span>All-League</span></div><div><b>${mc}</b><span>All-Conference</span></div><div><b>${L.length}</b><span>Spots</span></div></div><h2>All-League first team</h2><div class="aw-fin">${L.map(x=>awRow(x,{sz:24})).join('')}</div>${nx()}`}});

const AWCSS=`.aw-ov{position:absolute;inset:0;z-index:45;display:flex;flex-direction:column;color:var(--ink);animation:fade .25s both;cursor:pointer}
.aw-bg{position:absolute;inset:0;z-index:-1;background:radial-gradient(90% 45% at 50% 0,color-mix(in srgb,var(--tc) 45%,transparent),transparent 70%),radial-gradient(70% 50% at 50% 100%,rgba(255,201,64,.12),transparent 70%),#050807}
.aw-ov.night .aw-bg{background:radial-gradient(80% 40% at 50% 0,rgba(255,201,64,.28),transparent 70%),radial-gradient(60% 40% at 50% 100%,color-mix(in srgb,var(--tc) 35%,transparent),transparent 70%),#050706}
.aw-top{padding:calc(14px + env(safe-area-inset-top,0px)) 16px 6px;position:relative}.aw-top h2{margin:8px 0 0;font-size:30px}.aw-top h2::before{display:none}
.aw-live{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:12px;background:rgba(255,201,64,.18);color:var(--gold);font:800 12px/1 var(--d);text-transform:uppercase;letter-spacing:.14em}
.aw-x{position:absolute;right:12px;top:calc(8px + env(safe-area-inset-top,0px));min-width:64px;min-height:44px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:var(--ink);font:800 15px/1 var(--d);text-transform:uppercase;letter-spacing:.06em}
.aw-body{flex:1;overflow-y:auto;padding:6px 14px 10px;overscroll-behavior:contain}.aw-ft{padding:8px 14px calc(14px + env(safe-area-inset-bottom,0px))}
.aw-call{text-align:center;padding:10px 8px 12px;animation:awPop .45s var(--ease) both}.aw-call b{display:block;font:800 34px/1 var(--d);text-transform:uppercase;color:var(--gold)}.aw-call span{display:block;margin-top:6px;font:700 17px/1.2 var(--d);text-transform:uppercase;letter-spacing:.04em}
.aw-call.big b{font-size:44px}
.aw-sds{display:flex;flex-direction:column;gap:5px}
.aw-sd{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 10px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}
.aw-sd b{flex:1;min-width:0;font:800 17px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aw-rc{font:700 14px/1 var(--d);color:var(--mu)}
.aw-sd.hid{opacity:.4;border-style:dashed}.aw-q{font:800 20px/1 var(--d);font-style:normal;color:var(--mu)}
.aw-sd.bye{border-color:color-mix(in srgb,var(--gold) 45%,var(--ln));background:linear-gradient(90deg,rgba(255,201,64,.14),var(--pn))}
.aw-sd.me,.aw-row.me,.aw-mt.me,.aw-mini.me{background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 45%,var(--pn)),var(--pn));box-shadow:inset 3px 0 0 var(--tc2)}
.aw-sd.nw{animation:awPop .5s var(--ease) both}
.aw-rn{flex:none;width:26px;text-align:center;font:800 20px/1 var(--d);color:var(--gold)}
.aw-out{display:flex;align-items:center;gap:8px;margin:10px 0 4px;font:700 14px/1.2 var(--d);text-transform:uppercase;letter-spacing:.03em;color:var(--mu)}.aw-out b{color:var(--ink)}
.aw-you{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:var(--pn2);border:1px solid var(--ln2);animation:awPop .45s var(--ease) both}
.aw-you.in{background:linear-gradient(120deg,color-mix(in srgb,var(--tc) 50%,var(--pn2)),var(--pn));border-color:var(--tc2)}
.aw-you b{display:block;font:800 26px/1 var(--d);text-transform:uppercase}.aw-you span{display:block;margin-top:4px;font-size:14px;line-height:1.3}
.aw-sl{margin:14px 0 8px}
.aw-br{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.aw-m{padding:6px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}.aw-ml{font:700 10px/1.1 var(--d);text-transform:uppercase;letter-spacing:.06em;color:var(--mu);margin-bottom:4px}
.aw-mt{display:flex;align-items:center;gap:5px;min-height:30px;padding:2px 4px;border-radius:8px}.aw-mt .aw-rn{width:18px;font-size:15px}.aw-mt b{font:800 15px/1 var(--d)}.aw-mt span{flex:1;min-width:0;font-size:11px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aw-mt.tbd{opacity:.5}
.aw-fin{display:flex;flex-direction:column;gap:6px}
.aw-row{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 10px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);animation:awPop .45s var(--ease) both;animation-delay:var(--dl,0s)}
.aw-row.win{padding:14px 12px;border-color:var(--gold);background:radial-gradient(90% 120% at 0 0,rgba(255,201,64,.25),transparent 60%),var(--pn2);box-shadow:0 0 30px rgba(255,201,64,.18)}
.aw-g{flex:1;min-width:0}.aw-g b{display:block;font:800 18px/1.05 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aw-row.win .aw-g b{font-size:26px}
.aw-g span{display:block;margin-top:3px;font:700 12px/1.1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.aw-g em{display:block;margin-top:3px;font-style:normal;font-size:13px;color:var(--ink)}
.aw-cheer{margin-top:12px;text-align:center;font:800 20px/1.1 var(--d);text-transform:uppercase;color:var(--gold);animation:awPop .5s .3s var(--ease) both}
.aw-list{display:flex;flex-direction:column;gap:6px}.aw-ai{display:grid;grid-template-columns:30px 1fr;column-gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}
.aw-ai i{grid-row:span 2;color:var(--gold)}.aw-ai b{font:800 16px/1 var(--d);text-transform:uppercase}.aw-ai span{font-size:12px;color:var(--mu)}
.aw-dim{opacity:.6}.aw-wl>.lab{margin:0 0 4px 2px;color:var(--gold)}
.aw-mv{flex:none;font:800 13px/1 var(--d);font-style:normal;color:var(--mu);min-width:30px;text-align:right}.aw-mv.u{color:var(--win)}.aw-mv.d{color:var(--loss)}.aw-mv.new{color:var(--gold)}
.aw-card{display:block;width:100%;text-align:left}.aw-ch{display:flex;align-items:center;margin-bottom:8px}.aw-ch .lab{color:var(--gold)}.aw-more{margin-left:auto;color:var(--mu)}
.aw-mini{display:flex;align-items:center;gap:8px;min-height:36px;padding:2px 6px;border-radius:10px}.aw-mini b{font:800 16px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aw-mini>span:not(.aw-rn){flex:1;font:700 12px/1 var(--d);text-transform:uppercase;color:var(--mu);white-space:nowrap}
.aw-shade{z-index:44}.aw-sheet{z-index:45}
.aw-hon{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.aw-rv{margin-top:0}.aw-rvh{display:flex;align-items:center;gap:12px}.aw-rvh h3{margin:0}.aw-st{margin-top:8px;font:700 14px/1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--gold)}
.aw-mts{display:flex;flex-direction:column;gap:4px;margin-top:10px}.aw-mtg{display:flex;align-items:center;gap:8px;min-height:32px;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,.04);box-shadow:inset 3px 0 0 var(--loss)}.aw-mtg.w{box-shadow:inset 3px 0 0 var(--win)}
.aw-mtg b{width:44px;font:800 16px/1 var(--d)}.aw-mtg span{font:700 15px/1 var(--d);text-transform:uppercase}
.aw-det{margin-top:10px;border:1px solid var(--ln);border-radius:var(--r);background:var(--pn);overflow:hidden}.aw-det>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;padding:0 12px;cursor:pointer;list-style:none}
.aw-det>summary::-webkit-details-marker{display:none}.aw-det>summary .lab{margin:0}.aw-det>.aw-fin{padding:0 8px 8px}.aw-det>.list{border:0;border-radius:0}
.aw-rvl{text-align:center;font:800 15px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--gold)}
@keyframes awPop{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.aw-ov,.aw-row,.aw-call,.aw-sd.nw,.aw-you,.aw-cheer{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=AWCSS;document.head.appendChild(st)}
