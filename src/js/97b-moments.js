/* ---------- big moments + sim to quarter / half (backlog #1) ----------
   S.opt.moments 1 = "Big Moments only": the game sims snaps on its own (the same auto callers simDrive uses)
   until one of these holds, then hands you the play call with a banner:
     4th quarter within 8 · the opponent in your red zone · your red-zone trip · the two-minute warning of
     either half · overtime.
   While a moment holds you call every snap. When it is over the play cards give way to one button that sims
   to the next moment. Sim to end of quarter / Sim to half sit in the tools row next to Sim drive.
   Snaps simmed here set g.ns, so play() emits nothing: the 3D layer only ever gets the snaps you are shown.
   UI only state: UI.mm {n,du,dop,g} what the last auto-sim covered. Saved state: S.opt.moments. */
onUpgrade(S=>{S.opt??={};S.opt.moments??=0});
const mmOn=()=>!!(S&&S.opt&&S.opt.moments);
// The trigger that holds right now, or null. Order = banner priority.
function mmTrig(g){if(!g||g.over||!hasU(g))return null;const u=S.u,op=oth(g,u),d=g.s[u]-g.s[op],sc=d>0?'up '+d:d<0?'down '+(-d):'tied',ab=esc(T(op).ab);
  {const L=lkMmTrig(g);if(L)return L} // a try or kickoff decision is waiting (97d-latekit.js)
  if(g.ot)return{k:'ot',t:'Overtime',s:(g.pos===u?'Your ball at the 25':ab+' ball at the 25')+' · '+sc};
  if(g.q===4&&Math.abs(d)<=8)return{k:'q4',t:'4th quarter, '+sc,s:clock(g.t)+' to play'};
  if((g.q===2||g.q===4)&&g.t<=120)return{k:'2m',t:'Two-minute warning',s:(g.q===2?'End of the half':'End of the game')+' · '+sc};
  if(g.ytg<=20&&g.pos===u)return{k:'rz',t:'Red zone trip',s:'Ball at the '+ab+' '+g.ytg+' · '+sc};
  if(g.ytg<=20)return{k:'rd',t:'They are in your red zone',s:ab+' ball at your '+g.ytg+' · '+sc};
  return null}
// Sim snaps until stop(g) or the final whistle. Auto callers, huddle tempo, no 'play' emits.
function mmSim(g,stop){const u=S.u,op=oth(g,u),s0={...g.s},q0=g.q,top=g.log[0];let n=0;g.ns=1;
  try{while(!g.over&&n<700&&!stop(g)){play(g,autoOff(g),autoDef(g),{tempo:0});n++}if(!g.over&&n>=700)simGame(g)}finally{delete g.ns}
  let k=0;for(const l of g.log){if(l===top)break;k++}
  UI.flash=null;UI.gain=null;UI.pop=null;UI.tickN=Math.max(1,Math.min(3,k));UI.drv=null;UI.drN=g.drN||0;UI.prevX=null;
  UI.half=q0<=2&&g.q>=3&&!g.over&&!g.ot?1:0;
  return{n,du:g.s[u]-s0[u],dop:g.s[op]-s0[op]}}
function mmAuto(g){const r=mmSim(g,x=>!!mmTrig(x));UI.mm={...r,g};return r}
function mmAct(a,v){
  if(a==='gdopt'&&v==='moments'){S.opt??={};S.opt.moments=S.opt.moments?0:1;save();render();toast(S.opt.moments?'Big Moments on: the game sims to the moments that matter':'Big Moments off: you call every snap');return true}
  if(a==='play'&&mmOn()&&!S.live&&!UI.mmIn){UI.mmIn=1;try{act('play')}finally{UI.mmIn=0}const g=S.live;if(g&&!g.over){mmAuto(g);save();render()}return true}
  if(!S.live)return false;const g=S.live;
  if(a==='mmgo'){if(g.over)return true;UI.intro=0;mmAuto(g);save();render();return true}
  if(a==='mmq'){if(g.over||g.ot)return true;UI.intro=0;UI.mm=null;const q=g.q;mmSim(g,x=>x.q!==q||x.ot>0);save();render();return true}
  if(a==='mmh'){if(g.over||g.ot||g.q>2)return true;UI.intro=0;UI.mm=null;mmSim(g,x=>x.q>=3||x.ot>0);save();render();return true}
  if(a==='gdhalf'&&mmOn()&&!g.over&&!mmTrig(g)){UI.half=0;UI.drv=null;mmAuto(g);save();render();return true} // second half: straight on to the next moment
  if(['oc','dc','auto','drive','fin'].includes(a))UI.mm=null;
  return false}
/* ----- view helpers (called from gdGameView in 94-gameday-ui.js) ----- */
function mmBanner(g){if(!mmOn())return '';const t=mmTrig(g);if(!t)return '';const m=UI.mm&&UI.mm.g===g&&UI.mm.n?UI.mm:null,u=S.u,op=oth(g,u);
  return `<div class="mm-ban k-${t.k}" role="status"><span class="mm-ic">${ico('bolt',18)}</span><div class="mm-tx"><b>Big moment: ${esc(t.t)}</b><span>${esc(t.s)}${m?` · simmed ${m.n} play${m.n===1?'':'s'}${m.du||m.dop?` (${esc(T(u).ab)} +${m.du}, ${esc(T(op).ab)} +${m.dop})`:''}`:''}</span></div></div>`}
// Big Moments on and nothing big right now: one button instead of the play cards.
function mmGate(g){if(!mmOn()||g.over||mmTrig(g))return '';
  return `<div class="mm-card"><div class="lab">${ico('bolt',14)} Big Moments</div><b>Moment over</b><span>Next stop: the 4th quarter within 8, a red-zone trip either way, the two-minute warning or overtime.</span><button class="btn pri go" data-a="mmgo">${ico('ff',20)}Next big moment</button></div>`}
function mmTools(g){const q=!g.ot&&g.q!==2,h=!g.ot&&g.q<=2,n=(q?1:0)+(h?1:0);
  return `<div class="tools ${n===2?'t5':n===1?'t4':''}"><button class="btn" data-a="auto">${ico('head',18)}Coach's pick</button><button class="btn" data-a="drive">${ico('ff',18)}Sim drive</button><button class="btn" data-a="fin">${ico('end',18)}Sim to end</button>${q?`<button class="btn" data-a="mmq">${ico('ff',18)}Sim to end of Q${g.q}</button>`:''}${h?`<button class="btn" data-a="mmh">${ico('ff',18)}Sim to half</button>`:''}</div>`}
const MMCSS=`.tools.t5,.tools.t4{grid-template-columns:repeat(6,minmax(0,1fr))}.tools.t5 .btn,.tools.t4 .btn{grid-column:span 2}.tools.t5 .btn:nth-child(n+4){grid-column:span 3}.tools.t4 .btn:nth-child(4){grid-column:span 6}
.tools.t5 .btn:nth-child(n+4),.tools.t4 .btn:nth-child(4){flex-direction:row;min-height:46px;gap:6px}
.mm-ban{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--gold) 22%,var(--pn2)),var(--pn));border:1px solid color-mix(in srgb,var(--gold) 55%,var(--ln));animation:mmIn .35s var(--ease) both}
.mm-ban .mm-ic{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--gold);color:#1a1300}
.mm-ban .mm-tx{min-width:0}.mm-ban b{display:block;font:800 18px/1.05 var(--d);text-transform:uppercase;letter-spacing:.02em;color:var(--gold)}
.mm-ban span{display:block;margin-top:3px;font-size:13px;color:var(--mu)}
.mm-card{display:grid;gap:6px;padding:14px;border-radius:var(--r);background:linear-gradient(180deg,var(--pn2),var(--pn));border:1px solid var(--ln2)}
.mm-card .lab{display:flex;align-items:center;gap:6px;color:var(--gold)}.mm-card b{font:800 24px/1 var(--d);text-transform:uppercase}
.mm-card span{font-size:14px;color:var(--mu);line-height:1.3}.mm-card .btn{margin-top:6px;min-height:52px}
@keyframes mmIn{from{opacity:0;transform:translateY(-6px)}}
@media (prefers-reduced-motion:reduce){.mm-ban{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=MMCSS;document.head.appendChild(st)}
