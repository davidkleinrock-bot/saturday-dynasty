/* ---------- rivalry week (gameday-legacy) ----------
   The rival game is the week: a hype card on the hub and in the entrance (trophy at stake, the all-time series, the
   last meeting, the streak), a louder and bigger crowd (37-facilities.js gdNoise wrapper, bstAttend), a small focus
   boost for your side (GLE in 37-facilities.js, RW_EDGE rating points), and stakes that last: the trophy sits in your
   trophy room while you hold it, and recruits in the rival's region rate your Game-day crowd grade higher while it is
   yours (RW_REC) and lower while it is theirs (RW_LOSS).
   Rivals are read only through T(id).riv and T(id).tr, and the series through S.rv (55-awards.js).
   State: S.rvh {key:[{y,w,ws,ls}]} every meeting this save has played (S.rv keeps only the last 10), oldest first.
          S.rwk {y0} first season of this save (earlier S.rv meetings are the school's history before you came).
   Public API: rwInfo(a,b), rwSync(), rwLog(a,b), rwHub(gm), rwIntro(g), rwHeld(id), RW_REC, RW_LOSS. */
const RW_REC=6,RW_LOSS=5;
const rwY0=()=>(S.rwk&&S.rwk.y0)||S.yr;
function rwSync(){if(!S||!S.rv)return;S.rvh??={};const y0=rwY0();
  for(const k in S.rv){const r=S.rv[k],L=S.rvh[k]||(S.rvh[k]=[]),seen={};for(const x of L){const q=x.y+':'+x.w+':'+x.ws+':'+x.ls;seen[q]=(seen[q]||0)+1}
    const add=[];for(const m of r.m){if(m.y<y0)continue;const q=m.y+':'+m.w+':'+m.ws+':'+m.ls;if(seen[q]){seen[q]--;continue}add.push({y:m.y,w:m.w,ws:m.ws,ls:m.ls})}
    if(add.length){L.push(...add.reverse());L.sort((a,b)=>a.y-b.y)}}}
const rwLog=(a,b)=>(S.rvh&&S.rvh[rvKey(a,b)])||[];
// Everything the hype card needs about a rivalry, from a's side.
function rwInfo(a,b){const r=rivalryRec(a,b);if(!r)return null;const me=a===r.a?r.wa:r.wb,them=a===r.a?r.wb:r.wa,s=rvStreak(r),last=r.m[0]||null;
  let since=null;if(s.id!=null){const L=[...rwLog(a,b)].reverse();let y=null;for(const m of L){if(m.w!==s.id)break;y=m.y}if(y==null&&r.m.length)for(const m of r.m){if(m.w!==s.id)break;y=m.y}since=y}
  const tr=typeof rxTr==='function'?rxTr(a,b):T(a).riv===b?T(a).tr:T(b).riv===a?T(b).tr:null;
  return{a,b,tr:tr||'Rivalry trophy',me,them,n:me+them,last,hold:s.id,sn:s.n,since,log:rwLog(a,b),mine:s.id===a}}
// Trophies a school holds right now: [{tr,op,since,sn}]
function rwHeld(id){const out=[];for(const op of rwRivs(id)){const i=rwInfo(id,op);if(i&&i.hold===id)out.push({tr:i.tr,op,since:i.since,sn:i.sn,i})}return out}
const rwRivs=id=>typeof rxList==='function'?rxList(id).map(x=>x.id):T(id).riv!=null&&S.T[T(id).riv]?[T(id).riv]:[];
const rwGame=gm=>!!gm&&(gm.rv||(S.T[gm.h]&&(T(gm.h).riv===gm.a||(typeof rxIs==='function'&&rxIs(gm.h,gm.a)))));
const rwReg=id=>{const t=T(id);return REG[treg(t)]||''};
function rwLines(u,op){const i=rwInfo(u,op);if(!i)return null;const ab=id=>esc(T(id).ab),L=[];
  L.push(i.me===i.them?`Series tied ${i.me}-${i.them}`:`${i.me>i.them?tn(u):tn(op)} lead the series ${Math.max(i.me,i.them)}-${Math.min(i.me,i.them)}`);
  if(i.last)L.push(`Last meeting, ${i.last.y}: ${ab(i.last.w)} ${i.last.ws}-${i.last.ls}`);
  if(i.hold!=null)L.push(i.sn>=2?`${tn(i.hold)} have won ${i.sn} straight${i.since?' since '+i.since:''}`:`${tn(i.hold)} took it last time`);
  return{i,L}}
// Hub: the game card on Coach Central when this week's game is the rival.
function rwHub(gm){try{if(!S||!gm||!rwGame(gm)||S.ph!=='reg')return '';const u=S.u,op=oth(gm,u),x=rwLines(u,op);if(!x)return '';const i=x.i,at=bstAttend(gm.h,gm),hold=i.hold===u;
  return `<div class="rw-card" style="--r1:${esc(T(op).c1)}"><div class="rw-k">${ico('legacy',16)}<span>Rivalry week</span></div><b class="rw-t">${esc(i.tr)} on the line</b>
  <div class="rw-ls">${x.L.map(l=>`<span>${l}</span>`).join('')}</div>
  <div class="rw-st"><span><b>${hold?'Keep it':'Take it back'}</b> and recruits in the ${esc(rwReg(op))} rate your crowd +${RW_REC}. Lose and it drops ${RW_LOSS}.</span><span><b>${at.sell?'Sellout':at.n.toLocaleString()}</b> ${at.sell?at.cap.toLocaleString()+' expected':'expected'} · rivalry focus +${RW_EDGE} on every snap</span></div></div>`}catch(e){return ''}}
// Entrance: the banner inside the pre-game card.
function rwIntro(g){try{const u=S.u,op=oth(g,u),x=rwLines(u,op);if(!x)return `<div class="aw-rvl">${esc(rivalryLine(u,op))}</div>`;
  return `<div class="rw-in"><b>${ico('legacy',15)} ${esc(x.i.tr)} at stake</b>${x.L.map(l=>`<span>${l}</span>`).join('')}</div>`}catch(e){return ''}}
// Program page feature card for a held trophy (90c-menus.js progHome)
function rwProgFeat(){try{const H=rwHeld(S.u);return H.map(h=>({k:'Trophy held',t:esc(h.tr),s:`Won from ${tn(h.op)}${h.sn>1?` · ${h.sn} straight`:''}${h.since?' · since '+h.since:''}. Recruits in the ${esc(rwReg(h.op))} notice.`,vis:`<span class="mn-ico">${ico('legacy',40)}</span>`,a:'mnrow',v:'legacy:trophy',bg:T(S.u).c1}))}catch(e){return []}}
// Recruiting: holding the trophy lifts your crowd grade for prospects from the rival's region; losing it costs you.
// every rival counts (the primary in full, the others at 60%), capped at the primary's size
(gradeMods.atm||(gradeMods.atm=[])).push((id,ctx)=>{if(!S||id!==S.u||!ctx||ctx.rg==null||!S.rv)return 0;const t=T(id);let v=0;
  for(const op of rwRivs(id)){if(ctx.rg!==treg(T(op)))continue;const r=rivalryRec(id,op);if(!r||!r.m.length)continue;const w=t.riv===op?1:.6;v+=rvHolder(r)===id?RW_REC*w:-RW_LOSS*w}
  return Math.round(cl(v,-RW_LOSS,RW_REC))});
on('roundDone',()=>{rwSync()});
on('userGameDone',(gm,g,won)=>{try{if(!rwGame(gm))return;const op=oth(gm,S.u),r=rivalryRec(S.u,op);if(!r||!r.m.length)return;
  const prev=r.m[0]&&r.m[0].y===S.yr?r.m[1]:r.m[0];if(prev&&prev.w!==(won?S.u:op))news(`The ${esc(typeof rxTr==='function'?rxTr(S.u,op):T(S.u).tr||'rivalry trophy')} changes hands: ${won?tn(S.u):tn(op)} take it ${won?'back ':''}from ${won?tn(op):tn(S.u)}.`)}catch(e){}});
onUpgrade(s=>{s.rwk??={};if(s.rwk.y0==null){let y=s.yr;for(const h of s.hist||[])if(h.y<y)y=h.y;s.rwk.y0=y}s.rvh??={};const was=S;S=s;try{rwSync()}finally{S=was}});
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.rw-card{margin:10px 0 0;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--r1,#444) 30%,var(--pn2,#16201d)),var(--pn2,#16201d));border:1px solid rgba(255,214,90,.35)}
.rw-k{display:flex;align-items:center;gap:6px;font:700 12px/1 var(--d);letter-spacing:.08em;text-transform:uppercase;color:#ffd65a}
.rw-t{display:block;font:800 22px/1.1 var(--d);text-transform:uppercase;margin:6px 0 8px}
.rw-ls,.rw-st{display:flex;flex-direction:column;gap:3px;font-size:14px}.rw-st{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12);color:var(--mu,#aab)}
.rw-st b,.rw-ls b{color:#fff}
.rw-in{display:flex;flex-direction:column;gap:2px;margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(255,214,90,.12);border:1px solid rgba(255,214,90,.35);font-size:13px;text-align:center}
.rw-in b{display:flex;justify-content:center;align-items:center;gap:6px;font:800 16px/1.2 var(--d);text-transform:uppercase;color:#ffd65a}`;document.head.appendChild(st)}
