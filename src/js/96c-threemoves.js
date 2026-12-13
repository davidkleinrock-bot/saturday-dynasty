/* ---------- "Three moves" recruiting card on the hub (backlog #4) ----------
   Reads the recruiting state and ranks this week's best single actions: book a visit for a home game, protect a
   wavering commit, go after a flip, pitch the motivation you grade best on, offer a need, scout a possible gem.
   Each runs through the normal recruiting functions (doVisit, setContact, setSell, doOffer, doScout, boardAdd), costs
   the usual hours, and takes one tap. Hidden while assistants run recruiting. Nothing is stored. */
function tmMoves(){if(!S||!S.rw||S.rw.auto||S.ph==='off'||!recOpen())return[];const u=S.u,need=needMap(),vc=visitCtx(),L=[],hrs=S.hrs,hr=treg(T(u));
  const VC=[],PC=[],known=p=>p.mo.slice(0,knownMo(p)),best=p=>known(p).map(k=>[k,sg(k,p)]).sort((a,b)=>b[1]-a[1])[0];
  for(const p of S.pool){if(!p.b||!canWork(p))continue;const t=th(p),me=p.ui/t,rv=topRival(p),them=(rv.v||0)/t,rk=myRank(p),
    val=p.st*10+(need[p.p]>0?10:0)+(p.fav?8:0)-(posFull(p)&&p.cm!==u?100:0)-(dbOK(p)?0:30),who=pnm(p);
    if(val<0)continue;
    if(p.vw!==S.rw.w&&!visitErr(p)&&hrs>=RCOST.visit)VC.push({p,s:val+28+(rk<=3?10:0)+(vc.m>1?8:0),rk});
    if(p.cm===u&&!p.sn&&rv.id!=null&&them>me*.85){const c=p.ac==='house'?null:p.ac==='fam'?'house':'fam';if(c&&hrs>=RACT[c].h-(p.ac?RACT[p.ac].h:0))L.push({k:'ct',a:c,p,s:val+32,c:RACT[c].h-(p.ac?RACT[p.ac].h:0),ti:c==='house'?'Send the house to keep him':'Call his family',why:`${tn(rv.id)} are circling: ${pct(rv.v,p)}% to your ${pct(p.ui,p)}%. Shore up the commitment.`})}
    if(p.cm!=null&&p.cm!==u&&!p.sn&&me>=them*.7){const b=best(p);if(b&&b[1]>=3&&p.sg>=1&&!(p.sl&&p.sl.t==='hard'&&p.sl.k===b[0])&&hrs>=RSELL.hard.h-(p.sl?RSELL[p.sl.t].h:0)&&planCost(p)-(p.sl?RSELL[p.sl.t].h:0)+RSELL.hard.h<=RCAP)L.push({k:'sl',a:'hard.'+b[0],p,s:val+24+me*10,c:RSELL.hard.h-(p.sl?RSELL[p.sl.t].h:0),ti:'Hard sell to flip him',why:`Verbal to ${tn(p.cm)}, but you are close (${pct(p.ui,p)}% vs ${pct(rv.v,p)}%). He wants ${esc(GN[b[0]].toLowerCase())}: you grade ${LG(b[1])}.`})}
    if(p.cm==null){const b=best(p);
      if(b&&b[1]>=4&&!p.sl){const hard=p.sg>=1&&b[1]>=5,ty=hard?'hard':'soft';if(hrs>=RSELL[ty].h&&planCost(p)+RSELL[ty].h<=RCAP)L.push({k:'sl',a:ty+'.'+b[0],p,s:val+14+(p.sg>=1?6:0)+me*12,c:RSELL[ty].h,ti:hard?'Hard sell your strength':'Pitch what he wants',why:`He cares about ${esc(GN[b[0]].toLowerCase())} and you grade ${LG(b[1])} there.${rv.id!=null?` ${tn(rv.id)} lead the chase.`:''}`})}
      else if(!b&&p.sc<1&&hrs>=RCOST.scout)L.push({k:'sc',p,s:val+4+(p.st>=4?6:0),c:RCOST.scout,ti:'Scout him',why:'You do not know what he cares about yet. One look tells you what to pitch.'});
      const pl=tmPlanFor(p,hrs);if(p.of&&pl)PC.push({p,s:val+10+me*16+(rk&&rk<=3?8:0),pl,rk});
      if(!p.of&&spotsLeft()>0&&offersOut()<maxOffers()&&!posFull(p)&&hrs>=RCOST.offer)L.push({k:'of',p,s:val+16,c:RCOST.offer,ti:'Offer a scholarship',why:need[p.p]>0?`You still need ${need[p.p]} ${p.p}${need[p.p]>1?'s':''}, and he is on your board without an offer.`:`On your board, no offer yet. ${p.st}★ talent at ${p.p}.`});
      if(p.sc<3&&p.sc>=1&&p.st>=4&&need[p.p]>0&&hrs>=RCOST.scout)L.push({k:'sc',p,s:val-2,c:RCOST.scout,ti:'Finish his scouting report',why:'A need position. A full report shows whether he is a gem or a bust.'})}}
  VC.sort((a,b)=>b.s-a.s);if(VC.length){const room=Math.min(VISMAX-visitors().length,Math.floor(hrs/RCOST.visit)),G=VC.slice(0,Math.max(1,room)),x=G[0],op=vc.gm?oth(vc.gm,u):null;
    L.push({k:'vis',p:x.p,s:x.s+(G.length-1)*6,c:G.length*RCOST.visit,ti:G.length>1?`Book ${G.length} official visits`:'Book his official visit',
      why:`${G.length>1?G.slice(1).map(y=>`${y.p.st}★ ${y.p.p} ${esc(y.p.l)}`).join(', ')+' come too. ':''}${op!=null?`Home game vs ${tn(op)}${vc.m>1?', big stakes':''}: a win swings them.`:'Bye-week visit: a safe, steady boost.'}`})}
  PC.sort((a,b)=>b.s-a.s);if(PC.length){let h=hrs;const G=[];for(const y of PC){const pl=tmPlanFor(y.p,h);if(!pl)continue;if(G.length&&h-pl.c<6)break;G.push(y);h-=pl.c;if(G.length>=6)break}
    if(G.length){const x=G[0];L.push({k:'pl',p:x.p,s:x.s+(G.length-1)*5,c:hrs-h,ti:G.length>1?`Press your ${G.length} best battles`:x.pl.ac==='house'?'Full-court press':'Step up the contact',
      why:`${G.map(y=>`${y.p.st}★ ${y.p.p} ${esc(y.p.l)}${y.rk?' ('+ordn(y.rk)+')':''}`).join(', ')}: ${RACT[x.pl.ac].n.toLowerCase()} and a pitch every week until they decide.`})}}
  // fresh names off the big board: the best uncommitted need-position recruits you have not added yet, three at a time
  const ad=tmAddList(need,hr,9),thin=S.pool.filter(p=>p.b&&p.cm==null&&!p.lo).length,isO=p=>!DW[p.p],o=ad.filter(isO).slice(0,3),d=ad.filter(p=>!isO(p)).slice(0,3),rest=ad.filter(p=>!o.includes(p)&&!d.includes(p)).slice(0,3);
  [[o,'offense'],[d,'defense'],[rest,'more']].filter(x=>x[0].length).forEach(([G,grp],j)=>{const c=G[0];if(hrs<RCOST.offer*G.length)return;const home=G.filter(p=>p.rg===hr).length;
    L.push({k:'add',a:G.map(p=>p.i).join('.'),p:c,s:c.st*10+12+(thin<20?30:0)-j*2,c:G.length*RCOST.offer,ti:G.length>1?`Add ${G.length} ${grp==='more'?'more':grp} targets`:'Add and offer',w:G.map(p=>`${p.st}★ ${p.p} ${esc(p.l)}`).join(' · '),
      why:`Uncommitted, at positions you still need${home?`, ${home===G.length?'all':home} from your home region`:''}. Each gets a scholarship offer.`})});
  // spare hours: spread them over your best open battles in one tap
  const fl=tmFillList();if(hrs>=14&&fl.length>=2){const x=fl[0];L.push({k:'fill',p:x,s:30+hrs*1.3,c:hrs,ti:`Spend your ${hrs} spare hours`,why:`Weekly plans for ${fl.slice(0,4).map(p=>`${p.st}★ ${p.p} ${esc(p.l)}`).join(', ')}${fl.length>4?' and more':''}. Unused hours do not carry over.`})}
  const bad=(UI.tmBad&&UI.tmBad.w===S.wkey)?UI.tmBad.k:[];L.sort((a,b)=>b.s-a.s);const out=[],seen=new Set();for(const m of L){if(seen.has(m.p.i)||bad.includes(tmKey(m)))continue;seen.add(m.p.i);out.push(m);if(out.length>=3)break}return out}
const tmFillList=()=>S.pool.filter(p=>p.b&&canWork(p)&&p.of&&(p.cm!==S.u||(topRival(p).v>p.ui*.8))&&!posFull(p)&&planCost(p)<8&&dbOK(p)).sort((a,b)=>(b.st*10*starGap(b)+45*Math.min(1,b.ui/th(b)))-(a.st*10*starGap(a)+45*Math.min(1,a.ui/th(a))));
function tmFill(){let n=0;for(const p of tmFillList()){if(S.hrs<4)break;if(p.sc<1&&!p.mo.slice(0,knownMo(p)).length&&S.hrs>=RCOST.scout+4)doScout(p);const x=tmPlanFor(p,S.hrs);if(x&&!setPlan(p,{ac:x.ac,sl:x.sl}))n++}return n}
const tmVisList=()=>S.pool.filter(p=>p.b&&canWork(p)&&p.vw!==S.rw.w&&!visitErr(p)).sort((a,b)=>b.st-a.st||myRank(a)-myRank(b));
const tmPlanList=()=>S.pool.filter(p=>p.b&&canWork(p)&&p.of&&p.cm==null&&!posFull(p)).sort((a,b)=>(b.st*10+b.ui/th(b)*16)-(a.st*10+a.ui/th(a)*16));
const tmDead=()=>S.pool.filter(p=>p.b&&(p.lo||(p.sn&&p.cm!==S.u)));
function tmAddList(need,hr,mx){const bn=boardN()-tmDead().length;if(bn>=BOARD_MAX||spotsLeft()<=0||offersOut()>=maxOffers())return[];const ps=teamPrestige(S.u),n=Math.min(mx||(bn<20?6:3),BOARD_MAX-bn,maxOffers()-offersOut()),seen={};
  return S.pool.filter(p=>!p.b&&!p.lo&&!p.sn&&p.cm==null&&!p.tp&&need[p.p]>0&&!posFull(p)&&p.st<=ps+1).map(p=>[p.st*10*starGap(p)+(fitOf(S.u,p)-60)*.3+(dbOK(p)?0:-25)+(p.rg===hr?5:0)-Math.max(0,p.st-ps-1)*14,p]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]).filter(p=>(seen[p.p]=(seen[p.p]||0)+1)<=Math.max(1,need[p.p])).slice(0,n)}
// the weekly plan worth paying for: the best contact tier the hours allow, plus a soft sell on his best known motive
function tmPlanFor(p,hrs){const cur=planCost(p),room=Math.min(RCAP,cur+hrs);if(cur>=8)return null;const b=p.mo.slice(0,knownMo(p)).map(k=>[k,sg(k,p)]).sort((a,c)=>c[1]-a[1])[0];
  for(const ac of ['house','fam','dm']){const sl=p.sl||(b&&b[1]>=3&&RACT[ac].h+RSELL.soft.h+(p.sw?RCOST.sway:0)<=room?{t:'soft',k:b[0]}:0),c=RACT[ac].h+(sl?RSELL[sl.t].h:0)+(p.sw?RCOST.sway:0);
    if(c<=room&&c>cur&&RACT[ac].h>(p.ac?RACT[p.ac].h:0))return{ac,sl,c:c-cur}}return null}
const tmKey=m=>m.k+':'+m.p.i+':'+(m.a||'');
function tmDo(v){const [k,id,a]=String(v).split(':'),p=S.pool.find(x=>x.i==id);if(!p)return{e:'That recruit is gone.'};let e='',ok='';
  switch(k){case'vis':{e=doVisit(p);let n=e?0:1;if(!e)for(const q of tmVisList()){if(q===p)continue;if(visitors().length>=VISMAX||S.hrs<RCOST.visit)break;if(!doVisit(q))n++}ok=n>1?`${n} official visits booked.`:`Visit booked: ${p.f} ${p.l} is coming to campus.`;break}
    case'ct':e=p.ac===a?'':setContact(p,a);ok=`${RACT[a].n}: ${p.f} ${p.l} hears from you every week now.`;break;
    case'sl':{const [t,mk]=a.split('.');e=p.sl&&p.sl.t===t&&p.sl.k===mk?'':setSell(p,t,mk);ok=`${RSELL[t].n} on ${GN[mk].toLowerCase()} for ${p.f} ${p.l}.`;break}
    case'sc':e=doScout(p);ok=p.sc>=3?(p.gb>0?`Full report: ${p.f} ${p.l} is a gem!`:p.gb<0?`Full report: ${p.f} ${p.l} is a bust risk.`:`Full report: ${p.f} ${p.l} is as advertised.`):`Scouting report on ${p.f} ${p.l} is in.`;break;
    case'of':e=doOffer(p);ok=`Scholarship offered to ${p.f} ${p.l}.`;break;
    case'add':{for(const q of tmDead())boardDrop(q);const L=String(a||p.i).split('.').map(i=>S.pool.find(x=>x.i==i)).filter(Boolean);let n=0;for(const q of L.slice(0,6)){const e1=boardAdd(q)||doOffer(q);if(e1){if(!n)e=e1;break}n++}ok=n>1?`${n} new targets on your board, all offered.`:`${p.f} ${p.l} is on your board with an offer.`;break}
    case'fill':{const n=tmFill();e=n?'':'No open battle needs more hours.';ok=`Weekly plans set for ${n} recruit${n>1?'s':''}.`;break}
    case'pl':{const pl=tmPlanFor(p,S.hrs);e=pl?setPlan(p,{ac:pl.ac,sl:pl.sl}):'His plan is already full.';let n=e?0:1;
      if(!e)for(const q of tmPlanList()){if(n>=6)break;if(q===p)continue;const x=tmPlanFor(q,S.hrs);if(x&&S.hrs-x.c<6)break;if(x&&!setPlan(q,{ac:x.ac,sl:x.sl}))n++}
      ok=n>1?`Weekly plans stepped up for ${n} recruits.`:`${RACT[pl?pl.ac:'fam'].n} for ${p.f} ${p.l}, every week.`;break}
    default:e='Unknown move.'}
  return e?{e}:{ok}}
function tmCard(){if(!S.rw||S.ph==='off')return '';if(S.rw.auto)return '';const M=tmMoves();if(!M.length)return '';
  const tag={fill:'Hours',vis:'Visit',ct:'Contact',pl:'Contact',sl:'Pitch',sc:'Scout',of:'Offer',add:'New targets'};
  return `<div class="card tm-card"><div class="tm-h"><span class="lab">${ico('recruit',15)} Three moves this week</span><span class="tag">${S.hrs}h left</span></div>${M.map((m,i)=>`<div class="tm-m"><span class="tm-n">${i+1}</span><div class="grow"><div class="tm-t"><span class="tag ${m.k==='vis'||m.k==='ct'?'y':''}">${tag[m.k]}</span><b>${esc(m.ti)}</b></div><div class="tm-w">${m.w||`${'★'.repeat(m.p.st)} ${m.p.p} ${esc(m.p.f+' '+m.p.l)}`}</div><p>${m.why}</p></div><button class="btn sm pri tm-b" data-a="tm" data-v="${esc(tmKey(m))}" aria-label="Do it: ${esc(m.ti)}">Do it<small>${m.c}h</small></button></div>`).join('')}<button class="tm-all" data-a="tab" data-v="recruit">Full recruiting board ${ico('chev',14)}</button></div>`}
function tmAct(a,v){if(a!=='tm')return false;const r=tmDo(v);if(r.e){if(!UI.tmBad||UI.tmBad.w!==S.wkey)UI.tmBad={w:S.wkey,k:[]};UI.tmBad.k.push(String(v))}save();render();if(typeof toast==='function'&&typeof document!=='undefined')toast(r.e||r.ok);return true}
const TMCSS=`.tm-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.tm-h .lab{color:var(--gold)}
.tm-m{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-top:1px solid var(--ln)}.tm-m:first-of-type{border-top:0}
.tm-n{flex:none;width:22px;font:800 22px/1 var(--d);color:var(--gold);text-align:center;padding-top:2px}
.tm-t{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.tm-t b{flex:1 0 100%;font:800 16px/1.1 var(--d);text-transform:uppercase}.tm-w{margin-top:3px;font:700 13px/1.1 var(--d);text-transform:uppercase;color:var(--ink);opacity:.85}
.tm-m p{margin:4px 0 0;font-size:13px;line-height:1.35;color:var(--mu)}
.btn.tm-b{flex:none;min-width:64px;height:auto;min-height:52px;flex-direction:column;gap:2px;align-self:center}.tm-b small{font:700 11px/1 var(--d);opacity:.8}
.tm-all{display:flex;align-items:center;justify-content:center;gap:4px;width:100%;min-height:44px;margin-top:4px;border:0;background:none;color:var(--mu);font:700 13px/1 var(--d);text-transform:uppercase;letter-spacing:.06em}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=TMCSS;document.head.appendChild(st)}
