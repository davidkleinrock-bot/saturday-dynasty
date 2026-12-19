/* ---------- assistant recruiting strategy ----------
   S.rw.as = {k, fl, pos, home}: the preset (ASTR key), a star floor (0 any, 3, 4), up to three position priorities and a
   home-region focus. autoRecruit (50-recruiting.js) reads it through asCfg/asAdj/asOk; Balanced with no tuning adds
   nothing, so it plays exactly like the assistants always did. Prospects you pin (the ★ favourite on his page) are never
   dropped or re-planned: the assistants leave their hours, visit and offer alone and work around them.
   S.rw.alog = {w,k,tx,n}: what the assistants did on their last pass, shown on the This week panel and in Last week.
   Prospect reads the assistants use are what your staff can see: the public rating range (rRange), stars, the
   portal year, the gem/bust read once he is fully scouted, and a potential read that sharpens with scouting. */
const ASTR={
  bal:{n:'Balanced',s:'Best available',h:'Stars, fit and needs weighed together. How assistants have always recruited.',w:'targets'},
  win:{n:'Win now',s:'Ready to play',h:'Highest current ratings. Ready-to-play juniors and seniors from the transfer portal too.',w:'ready-now targets'},
  up:{n:'Long-term upside',s:'Potential first',h:'High potential and development upside. Younger players and hidden gems, even at fewer stars.',w:'upside targets'},
  elite:{n:'Elite only',s:'4-5★ only',h:'Only 4 and 5 star prospects. A smaller board with deeper effort on each one.',w:'blue-chip targets'},
  need:{n:'Needs first',s:'Fill the holes',h:'Positions short on bodies, thin at the top, or losing starters to graduation come first.',w:'targets at need positions'}};
const ASK=Object.keys(ASTR),AS_FL=[[0,'Any'],[3,'3★+'],[4,'4★+']],AS_POSN=3;
const asState=()=>{const W=S.rw;return W.as||(W.as={k:'bal',fl:0,pos:[],home:0})};
// Upside read: a noisy look at his potential that is exact once he is scouted twice (no extra random draws).
const asPt=p=>p.sc>=2||p.en?p.pt:p.pt+((p.i*13)%9-4);
const asCur=p=>{const r=rRange(p);return (r[0]+r[1])/2};
// Need score per position: short on scholarship bodies, starters graduating, starters weaker than the team's.
function asNeeds(need){const off=offMode(),m={},all=[];for(const pos of POS){const L=S.ros.filter(x=>x.p===pos).sort((a,b)=>b.o-a.o),st=L.slice(0,START[pos]);m[pos]={st,grad:off?0:st.filter(x=>x.y>=4).length,avg:st.length?st.reduce((s,x)=>s+x.o,0)/st.length:40};if(pos!=='K'&&pos!=='P')all.push(...st)}
  const tav=all.length?all.reduce((s,x)=>s+x.o,0)/all.length:70,out={};
  for(const pos of POS){const k=m[pos],sp=pos==='K'||pos==='P';out[pos]=Math.max(0,need[pos])*1.4+(sp?0:k.grad/Math.max(1,START[pos])*2.2+Math.max(0,tav-k.avg)/4)}return out}
function asCfg(){const A=asState(),k=ASTR[A.k]?A.k:'bal';return{k,fl:+A.fl||0,pos:(A.pos||[]).slice(0,AS_POSN),home:!!A.home,bm:k==='elite'?14:BOARD_MAX,
  plain:k==='bal'&&!A.fl&&!(A.pos||[]).length&&!A.home}}
// Who may go on the board at all under this strategy (pins always may).
function asOk(p,A){if(p.fav)return true;if(A.fl&&p.st<A.fl)return false;if(A.k==='elite'&&p.st<4)return false;if(A.k==='up'&&((p.tp&&p.y>=3)||(asPt(p)<80&&p.st<4)))return false;return true}
// Extra value on top of the assistants' usual read (0 for plain Balanced).
function asAdj(p,A,nd,hr){if(A.plain)return 0;let v=0;const k=A.k;
  if(k==='win')v+=(asCur(p)-62)*3+(p.tp&&asCur(p)>=76?24+(p.y>=3?14:0):0)-p.st*4; // only portal players ready to start
  if(k==='up')v+=(asPt(p)-80)*3.2-p.st*3+(p.sc>=3?p.gb*14:0)+(p.tp?(p.y<=2?-8:-30):0);
  if(k==='elite')v+=p.st*6;
  if(k==='need')v+=(nd[p.p]||0)*11-(nd[p.p]>.5?0:10);
  if(A.pos.includes(p.p))v+=20;
  if(A.home&&p.rg===hr)v+=18;
  return v}
// A long shot: the leader is close to a commitment and well ahead of you.
const asLong=p=>{const t=th(p),me=p.ui/t,rv=topRival(p).v/t;return rv>.8&&me<rv-.3};
function asNewLog(A){return{k:A.k,calls:0,hi:0,vis:0,off:0,add:0,gone:0,long:0,swap:0,pin:0,sc:0,push:0,pushW:0,camp:0,prom:0,sw:0}}
function asFinish(L,A){const W=S.rw,s=ASTR[A.k],x=[];
  if(L.calls)x.push(`${L.calls} call${L.calls>1?'s':''}${L.hi?` (${L.hi===L.calls?'all':L.hi} to 4★+ ${s.w})`:` to ${s.w}`}`);
  if(L.vis)x.push(`${L.vis} visit${L.vis>1?'s':''}`);if(L.off)x.push(`${L.off} offer${L.off>1?'s':''}`);if(L.sc)x.push(`${L.sc} scouting trip${L.sc>1?'s':''}`);if(L.camp)x.push(`${L.camp} specialist camp${L.camp>1?'s':''}`);if(L.prom)x.push(`${L.prom} dealbreaker promise${L.prom>1?'s':''}`);if(L.sw)x.push(`${L.sw} sway${L.sw>1?'s':''}`);if(L.push)x.push(`${L.push} late push${L.push>1?'es':''} (${L.pushW} landed)`);
  if(L.add)x.push(`added ${L.add}`);if(L.long)x.push(`dropped ${L.long} long shot${L.long>1?'s':''}`);if(L.swap)x.push(`swapped ${L.swap} for better fits`);if(L.gone)x.push(`cleared ${L.gone} gone elsewhere`);
  const tx=`Assistants (${s.n}): ${x.length?x.join(', '):'nothing new to do'}.${L.pin?` Left your ${L.pin} pinned prospect${L.pin>1?'s':''} alone.`:''}`;
  W.alog={w:W.w,k:A.k,tx,n:L};rsum('a',null,esc(tx));return tx}
onUpgrade(S=>{const W=S.rw;if(!W)return;W.as??={k:'bal',fl:0,pos:[],home:0};const A=W.as;if(!ASTR[A.k])A.k='bal';A.fl??=0;A.pos=Array.isArray(A.pos)?A.pos.filter(p=>POS.includes(p)).slice(0,AS_POSN):[];A.home??=0;W.alog??=null});

/* ----- view: Recruiting > Assistant strategy ----- */
function asTune(A){const x=[];if(A.fl)x.push(A.fl+'★+');if((A.pos||[]).length)x.push(A.pos.join(' '));if(A.home)x.push(REG[treg(T(S.u))]);return x.join(' · ')}
function asPanelRow(){const W=S.rw,A=asState(),s=ASTR[A.k]||ASTR.bal,tu=asTune(A),lg=W.alog;
  return `<button class="rwm rwa" data-a="mnrow" data-v="recruit:asst"><span class="lab Gd">Strategy</span><span class="grow"><b>${esc(s.n)}</b>${tu?` <small class="mu">${esc(tu)}</small>`:''}</span><b class="mu">${W.auto?'On':'Off'}</b>${ico('chev',16)}</button>${W.auto&&lg&&lg.tx?`<p class="mu sm rwal">${esc(lg.tx)}</p>`:''}`}
function asView(){const W=S.rw,A=asState(),hr=treg(T(S.u)),lg=W.alog,open=recOpen();
  const card=k=>{const s=ASTR[k],on=A.k===k;return `<button class="asp ${on?'on':''}" data-a="rgy" data-v="${k}" aria-pressed="${on}"><span class="asr" aria-hidden="true"></span><span class="grow"><b>${esc(s.n)}</b><small>${esc(s.h)}</small></span><em>${esc(s.s)}</em></button>`};
  return `<div class="card"><p class="mu sm" style="margin:0 0 10px">How your assistants spend recruiting hours when they run the board${W.auto?'':' (turn them on below, or tap Auto-assign for a one-off pass)'}. Prospects you pin with ★ are left exactly as you set them.</p>
  <div class="asl" role="radiogroup" aria-label="Assistant strategy">${ASK.map(card).join('')}</div></div>
  <h2>Tuning</h2><div class="card">
  <div class="lab">Star floor</div><div class="seg" role="radiogroup" aria-label="Star floor">${AS_FL.map(([v,n])=>`<button class="${(+A.fl||0)===v?'on':''}" data-a="rgyf" data-v="${v}" aria-pressed="${(+A.fl||0)===v}">${n}</button>`).join('')}</div>
  <div class="lab" style="margin-top:14px">Position priorities <span class="mu">· up to ${AS_POSN}</span></div><div class="asps">${POS.map(p=>{const on=(A.pos||[]).includes(p);return `<button class="${on?'on':''}" data-a="rgyp" data-v="${p}" aria-pressed="${on}">${p}</button>`}).join('')}</div>
  <button class="tgl ${A.home?'on':''}" data-a="rgyh" role="switch" aria-checked="${A.home?'true':'false'}"><span><b>Home-region focus</b><small>Lean on prospects from the ${esc(REG[hr])}</small></span><i></i></button></div>
  <div class="acts"><button class="btn ${W.auto?'pri':''}" data-a="rasst" aria-pressed="${!!W.auto}">${ico('head',16)} Assistants ${W.auto?'on':'off'}</button>${open?`<button class="btn" data-a="rauto">${ico('bolt',16)} Run a pass now</button>`:''}</div>
  ${lg&&lg.tx?`<div class="card rsum"><div class="lab">Last pass</div><p style="margin:6px 0 0">${esc(lg.tx)}</p></div>`:''}`}
function asAct(a,v,ok){const A=asState();
  if(a==='rgy'){if(!ASTR[v])return true;A.k=v;return ok(`Assistants: ${ASTR[v].n}`)}
  if(a==='rgyf'){A.fl=[0,3,4].includes(+v)?+v:0;return ok()}
  if(a==='rgyp'){if(!POS.includes(v))return true;const L=A.pos||(A.pos=[]),i=L.indexOf(v);if(i>=0)L.splice(i,1);else{if(L.length>=AS_POSN){toast(`Pick up to ${AS_POSN} positions. Tap one to clear it.`);return true}L.push(v)}return ok()}
  if(a==='rgyh'){A.home=A.home?0:1;return ok()}
  return false}
const ASCSS=`.asl{display:grid;gap:8px}
.asp{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:9px 12px;border-radius:14px;text-align:left;background:linear-gradient(180deg,var(--pn2),var(--pn));border:1px solid var(--ln2);color:var(--ink)}
.asp:active{transform:scale(.99)}.asp b{display:block;font:800 19px/1 var(--d);text-transform:uppercase;letter-spacing:.02em}.asp small{display:block;margin-top:4px;font-size:13px;line-height:1.25;color:var(--mu)}
.asp em{flex:none;max-width:84px;font:800 12px/1.1 var(--d);font-style:normal;text-transform:uppercase;letter-spacing:.05em;color:var(--mu2);text-align:right}
.asr{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--ln2);background:var(--pn3)}
.asp.on{border-color:var(--tc2);background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 28%,var(--pn2)),var(--pn))}.asp.on .asr{border-color:var(--tc2);background:radial-gradient(circle,var(--tc2) 0 5px,var(--pn3) 6px)}.asp.on em{color:var(--gold)}
.asps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:8px 0 12px}
.asps button{min-height:44px;border-radius:10px;background:var(--pn2);border:1px solid var(--ln2);font:800 15px/1 var(--d);color:var(--mu)}
.asps button.on{background:var(--tc);border-color:var(--tc2);color:var(--tct)}
.rwa .grow b{font:800 15px/1 var(--d);text-transform:uppercase;color:var(--ink)}.rwa .grow small{font-size:12px}
.rwal{margin:6px 2px 0;font-size:12.5px;line-height:1.3}
.rwk .acts .btn{min-height:44px}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=ASCSS;document.head.appendChild(st)}
