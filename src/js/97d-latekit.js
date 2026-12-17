/* ---------- halftime adjustments, around-the-league scores, late-game kit (backlog #10, #11) ----------
   Live game fields (defaulted in gdFill, 94-gameday.js, so a live game from an old save keeps working):
     g.to  {teamId:n}  timeouts left this half (3 each, reset at halftime in tick)
     g.tc  1 = a timeout was just called: the next snap only costs the time the play takes
     g.ck  1 = the clock is running after the last snap (a timeout only helps then)
     g.lk  {k:'pat'|'kick',o} the user's team just scored and picks kick or two, deep or onside
     g.adj halftime adjustment key (HTA), second half and overtime only
     g.ard other games of the round, simmed when the user's game starts and revealed by quarter
     g.burn 1 = the next user run is a "bleed the clock" run (stays in bounds, protects the ball)
   Engine hooks (30-engine.js): lkTD (touchdown: try then kickoff), lkKick (kickoff after any score),
   lkClock (timeouts and clock runs), lkAfter (is the clock running), lkCpuTO (CPU timeouts, from autoOff /
   autoDef), lkResolve (settle a pending decision). The CPU decides from a plain chart in the games you watch
   (S.live, CPU sideline and your simmed snaps alike). Quiet sims (the rest of the league, "Sim game") keep the
   old kick-every-PAT, kick-deep, no-timeout game, so headless season results do not move at all; a try uses
   the same single roll the extra point always used. */

/* ===== 1. late-game kit: engine side ===== */
const lkLive=(g,o)=>!g.quiet&&!g.ns&&!!S&&o===S.u&&hasU(g)&&!g.over;
const lkM=(g,o)=>g.s[o]-g.s[oth(g,o)];
// The chart: go for two when it turns the margin into something better (fourth quarter), always from the second OT on.
function lkTwo(g,o){if(g.quiet)return false;if(g.ot)return g.ot>=2;return g.q===4&&[-10,-5,-2,1,5].includes(lkM(g,o))}
const lkP2=(g,o)=>cl(.467+((T(o).off-T(oth(g,o)).def)/10+(o===g.h?.15:-.15))*.025,.36,.54);
const lkOnP=(g,o)=>cl(.12+(tK(o)-72)/300,.08,.16);
function lkOnWant(g,o){const m=lkM(g,o);return !g.quiet&&!g.ot&&g.q===4&&g.t>0&&m<0&&m>=-16&&(g.t<=120||(g.t<=180&&m<=-4))}
const lkAskPat=(g,o)=>lkLive(g,o)&&(g.ot===1||(!g.ot&&g.q===4&&Math.abs(lkM(g,o))<=16));
const lkAskKick=(g,o)=>lkLive(g,o)&&!g.ot&&g.q===4&&g.t>0&&lkM(g,o)<0;
// After a touchdown (the 6 is already on the board). Returns text for the play line.
function lkTD(g,o,d){if(lkAskPat(g,o)){g.lk={k:'pat',o};return ''}return lkPat(g,o,d,lkTwo(g,o))}
function lkPat(g,o,d,two,say){const ok=R()<(two?lkP2(g,o):.97);let t;
  if(two){if(ok)g.s[o]+=2;t=ok?' The two-point try is GOOD.':' The two-point try fails.'}
  else{if(ok)g.s[o]++;t=ok?(say?' The extra point is good.':''):' The extra point is no good.'}
  return t+lkKick(g,o,d)}
// Kickoff after a score by o.
function lkKick(g,o,d){if(g.ot){give(g,d,75);return ''}
  if(lkAskKick(g,o)){g.lk={k:'kick',o};return ''}
  if(lkOnWant(g,o))return lkOnside(g,o,d);
  give(g,d,75);return ''}
function lkOnside(g,o,d){const A=esc(T(o).ab),D=esc(T(d).ab);
  if(R()<lkOnP(g,o)){give(g,o,54);return ` ${A} try the onside kick... and RECOVER it at their 46!`}
  give(g,d,46);return ` ${A} try the onside kick. ${D} fall on it at the ${A} 46.`}
// Settle a pending decision: ch true = two / onside, false = kick / deep, null = the chart.
function lkResolve(g,ch){const L=g.lk;if(!L)return;const o=L.o,d=oth(g,o),s0={...g.s},qi=g.ot?4:g.q-1;g.lk=null;let t;
  if(L.k==='pat')t=lkPat(g,o,d,ch==null?lkTwo(g,o):!!ch,1);
  else if(ch==null?lkOnWant(g,o):ch)t=lkOnside(g,o,d);
  else{give(g,d,75);t=` ${esc(T(o).ab)} kick it deep.`}
  if(g.qs)for(const id of[g.h,g.a])if(g.s[id]!==s0[id])g.qs[id][qi]+=g.s[id]-s0[id];
  if(g.cmp&&hasU(g)){const two=/two-point try is GOOD/.test(t),miss=/try fails|no good/.test(t),rec=/RECOVER/.test(t);
    if(two||rec){flShift(g,o,rec?10:6);flShift(g,d,rec?-8:-4)}else if(miss){flShift(g,o,-4);flShift(g,d,3)}}
  g.ck=0;t=t.trim();lg(g,t);g.lastTx=t;
  if(!g.lk&&!g.ot&&!g.over&&g.t<=0)tick(g,0);
  if(g.over)finLog(g);
  return t}
// Clock: a called timeout caps the next snap; a bleed-the-clock run uses all of it.
function lkClock(g,sec){if(g.burn){g.burn=0;sec=Math.max(sec,40)}if(g.tc){g.tc=0;sec=Math.min(sec,7)}return sec}
function lkAfter(g,G,o,oc,tx){
  g.ck=!g.over&&!g.ot&&!g.lk&&g.q===G.q&&g.pos===o&&g.s[g.h]+g.s[g.a]===G.so+G.sd&&(!!PL[oc]||oc==='kn')&&!/incomplete/.test(tx)?1:0;
  if((!g.quiet||hasU(g))&&/sacked/.test(tx)){const b=g.bx[o];b.sk=(b.sk||0)+1}}
// CPU timeouts (called from autoOff / autoDef before the call): a trailing defense stops the clock late,
// a trailing offense saves time in its two-minute drill. The user's own sideline is never spent for him in a game he is calling.
function lkCpuTO(g,id){if(g.quiet||!g.to||!g.ck||g.tc||g.ot||g.over||!(g.to[id]>0))return;if(S&&id===S.u&&!g.quiet&&!g.ns)return;
  const m=g.s[oth(g,id)]-g.s[id];if(m<=0||m>16)return;
  const call=id!==g.pos?g.q===4&&g.t<=240:(g.q===4&&g.t<=120)||(g.q===2&&g.t<=60&&g.ytg<=50);
  if(call){g.to[id]--;g.tc=1;g.ck=0;lg(g,`Timeout, ${esc(T(id).ab)}. ${g.to[id]} left this half.`)}}
// Can three-and-out kneels end it? (each kneel ~42 s unless they stop the clock)
function lkKneelEnds(g){const u=S.u,n=5-g.down,t=Math.min(n,(g.to&&g.to[oth(g,u)])||0);return g.t<=(n-t)*42+t*3}

/* ===== 2. halftime adjustments ===== */
// side o: applies on the user's snaps; side d: on the opponent's snaps. fx edits the snap modifiers G (gdPre/flPre).
const HTA={
  run:{n:'Commit to the run',s:'o',p:'Runs hit harder',m:'Passing a step slower',fx:(G,oc,P)=>{if(P.t==='r')G.e+=.55;else G.c-=.03}},
  air:{n:'Spread them out',s:'o',p:'Throws come open',m:'Runs lose their push',fx:(G,oc,P)=>{if(P.t==='p'){G.c+=.035;if(oc==='pd')G.e+=.3}else G.e-=.45}},
  prot:{n:'Protect the QB',s:'o',p:'Fewer sacks and picks',m:'Deep shots and play action suffer',fx:(G,oc,P)=>{if(P.t==='p'){G.sk*=.45;G.i-=.006;if(oc==='pd')G.e-=.7;else if(oc==='pa')G.e-=.3}}},
  sec:{n:'Ball security',s:'o',p:'Far fewer fumbles and picks',m:'Every play a little tamer',fx:G=>{G.fum*=.5;G.i-=.006;G.e-=.25}},
  box:{n:'Load the box',s:'d',p:'Their runs go nowhere',m:'Their passes come easier',fx:(G,oc,P)=>{if(P.t==='r')G.e-=.6;else G.c+=.03}},
  brk:{n:'Bracket their top receiver',s:'d',p:'Their passing dries up',m:'Their runs find room',fx:(G,oc,P)=>{if(P.t==='p'){G.c-=.045;if(oc==='pd')G.e-=.4}else G.e+=.4}},
  heat:{n:'Bring the heat',s:'d',p:'More sacks and hurried picks',m:'Quick throws beat the blitz',fx:(G,oc,P)=>{if(P.t==='p'){G.sk*=1.6;G.i+=.004;if(oc!=='pd')G.e+=.35}}}};
function htFx(g,o,d,oc,G){const u=S.u;if(g.burn&&o===u){G.fum*=.5;G.e-=.15}
  const A=g.adj&&HTA[g.adj],P=PL[oc];if(!A||!P||(g.q<3&&!g.ot))return;
  if(A.s==='o'?o===u:d===u)A.fx(G,oc,P)}
// Three choices from the first-half numbers: the best offensive fix, the best defensive fix, then the best of the rest.
function htOpts(g){const u=S.u,op=oth(g,u),bu=g.bx[u],bo=g.bx[op],ab=esc(T(op).ab),lead=lkM(g,u),r=roster(g,op),wr=r&&r.WR&&r.WR[0]?esc(r.WR[0].n):'their top receiver',sk=bu.sk||0;
  const sc={run:[bu.ry-bu.py*.6,`You have ${bu.ry} rushing yards. Lean on it.`],air:[bu.py*.6-bu.ry+10,`${bu.py} passing yards so far. Make them cover the whole field.`],
    prot:[sk*40+(bu.to?10:0),sk?`${sk} sack${sk>1?'s':''} taken in the first half.`:'Keep the pocket clean and the ball out of trouble.'],
    sec:[bu.to*45+(lead>0?lead*2:0),bu.to?`${bu.to} turnover${bu.to>1?'s':''} in the first half.`:lead>0?`Up ${lead}. Do not hand it back.`:'Make them earn every yard.'],
    box:[bo.ry-bo.py*.6,`${ab} ran for ${bo.ry} yards in the first half.`],brk:[bo.py*.6-bo.ry+10,`${wr} and the ${ab} passing game: ${bo.py} yards.`],
    heat:[(lead<0?-lead*3:0)+(bo.d3c||0)*8,`${ab} are ${bo.d3c||0} of ${bo.d3a||0} on third down.`]};
  const best=ks=>ks.slice().sort((a,b)=>sc[b][0]-sc[a][0])[0],o=best(['run','air','prot','sec']),d=best(['box','brk','heat']),rest=best(Object.keys(HTA).filter(k=>k!==o&&k!==d));
  return [o,d,rest].map(k=>({k,...HTA[k],why:sc[k][1],n:k==='brk'&&r&&r.WR&&r.WR[0]?'Bracket '+esc(r.WR[0].n):HTA[k].n}))}
function htPick(g){if(!hasU(g))return '';const opts=htOpts(g);if(g.adj&&!opts.some(x=>x.k===g.adj))opts[2]={k:g.adj,...HTA[g.adj],why:'Your pick.'};
  return `<div class="ht-pick"><div class="lab">${gdIco('stat',14)} Halftime adjustment · pick one</div><div class="ht-opts">${opts.map(x=>`<button class="ht-opt ${g.adj===x.k?'on':''}" data-a="htadj" data-v="${x.k}" aria-pressed="${g.adj===x.k?'true':'false'}"><span class="ty">${x.s==='o'?'Offense':'Defense'}</span>${g.adj===x.k?'<span class="cl">Picked</span>':''}<b>${x.n}</b><span class="why">${x.why}</span><span class="pm"><i class="p">+ ${x.p}</i><i class="m">− ${x.m}</i></span></button>`).join('')}</div></div>`}

/* ===== 3. around the league ===== */
// Sim the rest of the round when the user's game kicks off; results are applied when it ends (userGameDone).
function htStart(g){try{if(!g||g.quiet||g.ard)return;const out=[];
  for(const gm of roundGames()){if(gm.hs!=null||hasU(gm))continue;const x=simGame(newGame(gm.h,gm.a,true)),b=id=>({py:x.bx[id].py,ry:x.bx[id].ry,to:x.bx[id].to});
    out.push({h:gm.h,a:gm.a,hs:x.s[gm.h],as:x.s[gm.a],ot:x.ot?1:0,qh:x.qs[gm.h].slice(0,4),qa:x.qs[gm.a].slice(0,4),bh:b(gm.h),ba:b(gm.a)})}
  g.ard=out}catch(e){g.ard=null}}
on('userGameDone',(gm0,g)=>{if(!g||!Array.isArray(g.ard))return;for(const r of g.ard){const gm=roundGames().find(x=>x.h===r.h&&x.a===r.a&&x.hs==null&&!hasU(x));if(!gm)continue;
  gm.hs=r.hs;gm.as=r.as;gm.ot=r.ot;emit('quickGame',gm,{s:{[r.h]:r.hs,[r.a]:r.as},bx:{[r.h]:r.bh,[r.a]:r.ba},ot:r.ot})}});
// How far the strip may reveal: quarters finished in the user's game. Never a final before the user's game is final.
function htSeen(g){if(g.over)return 5;if(g.ot)return 3;if(UI.half&&g.q===3)return 2;return Math.max(0,Math.min(3,g.q-1))}
function htRows(g){if(!Array.isArray(g.ard))return [];const n=htSeen(g),rk=id=>S.rk[id]||99;
  let rs=g.ard.filter(r=>rk(r.h)<=25||rk(r.a)<=25);if(rs.length<3)rs=g.ard.slice();
  return rs.sort((x,y)=>Math.min(rk(x.h),rk(x.a))-Math.min(rk(y.h),rk(y.a))).slice(0,8).map(r=>{const sum=a=>a.slice(0,n).reduce((s,v)=>s+v,0);
    return n>=5?{...r,sh:r.hs,sa:r.as,fin:1}:{...r,sh:sum(r.qh),sa:sum(r.qa),fin:0}})}
const HTQ=['Not started','End of 1st','Halftime','End of 3rd','',''];
function htStrip(g,pic){const rs=htRows(g);if(!rs.length)return '';const n=htSeen(g),rt=id=>(S.rk[id]||99)<=25?`<i>${S.rk[id]}</i>`:'';
  const tag=n>=5?'Final':HTQ[n],row=(id,s,w)=>`<div class="${w?'w':''}">${badge(id,18)}<span>${rt(id)}${esc(T(id).ab)}</span><b>${n?s:'–'}</b></div>`;
  const chips=rs.map(r=>`<div class="ht-sc">${row(r.a,r.sa,n&&r.sa>r.sh)}${row(r.h,r.sh,n&&r.sh>r.sa)}<em>${n>=5?(r.ot?'Final · OT':'Final'):tag}</em></div>`).join('');
  return `<div class="ht-strip"><div class="lab">Around the league <span>${tag}</span></div><div class="ht-scs">${chips}</div>${pic?htPicture(g,rs):''}</div>`}
// "Playoff picture if it ended now": the projected field, plus ranked teams in trouble right now.
function htPicture(g,rs){let line='';try{const p=gdPicture({ph:S.ph}),u=S.u;
  if(p&&p.field&&p.field.length){const i=p.field.indexOf(u),by=p.byes?p.field.slice(0,p.byes).map(id=>esc(T(id).ab)).join(', '):'';
    line=`${by?by+' hold the byes. ':''}${i>=0?`${tn(u)} would be the ${i+1} seed`:p.out&&p.out.includes(u)?`${tn(u)} are on the bubble`:`${tn(u)} are outside the field`}${lkM(g,u)<0?', and that is before this one goes final':''}.`}
  const n=htSeen(g),hurt=n?rs.filter(r=>{const lo=r.sh<r.sa?r.h:r.sa<r.sh?r.a:null;return lo!=null&&(S.rk[lo]||99)<=10}).map(r=>{const lo=r.sh<r.sa?r.h:r.a;return `#${S.rk[lo]} ${esc(T(lo).ab)}`}):[];
  if(hurt.length)line+=`${line?' ':''}Trailing ${n>=5?'at the end':'right now'}: ${hurt.slice(0,3).join(', ')}.`}catch(e){}
  return line?`<div class="ht-pic"><b>If it ended now</b><span>${line}</span></div>`:''}

/* ===== 4. the late-game row and the decision card (called from gdGameView) ===== */
function lkTOs(g){const u=S.u,op=oth(g,u),pip=n=>[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('');
  return `<span class="lk-tos"><span>${esc(T(u).ab)} ${pip(g.to[u]||0)}</span><span>${esc(T(op).ab)} ${pip(g.to[op]||0)}</span></span>`}
function lkRow(g){if(g.over||g.lk||g.ot||!g.to||!hasU(g))return '';const u=S.u,uo=g.pos===u,lead=lkM(g,u),late=(g.q===2||g.q===4)&&g.t<=240,shaken=g.cmp&&g.cmp[u]<=-40,b=[];
  if(g.tc)b.push(`<div class="lk-note">${gdIco('clock',16)}<span><b>Clock stopped</b>Timeout called. The next snap only uses the play.</span></div>`);
  else if((g.to[u]||0)>0&&g.ck&&(late||shaken))b.push(`<button class="btn lk-b" data-a="lkto">${gdIco('clock',18)}<span><b>Timeout</b><small>${shaken&&!late?'Settle them down':'Stop the clock'} · ${g.to[u]} left</small></span></button>`);
  if(uo&&g.q===4&&lead>0&&g.t<=180&&g.ytg<98)b.push(`<button class="btn lk-b" data-a="lkkn">${ico('end',18)}<span><b>Take a knee</b><small>${lkKneelEnds(g)?'Runs out the clock':'About 40 seconds'}</small></span></button>`);
  if(uo&&g.q===4&&lead>0&&g.t<=300)b.push(`<button class="btn lk-b" data-a="lkrun">${ico('ff',18)}<span><b>Bleed the clock</b><small>Safe run, stays in bounds</small></span></button>`);
  if(!b.length)return '';
  return `<div class="lk-row"><div class="lk-hd"><span class="lab">Late game</span>${lkTOs(g)}</div><div class="lk-bs n${b.length}">${b.join('')}</div></div>`}
function lkDecide(g){const L=g.lk;if(!L||L.o!==S.u)return '';const u=S.u,o=u,lead=lkM(g,u);
  const card=(a,v,ty,nm,h,col,likes)=>`<button class="call st lk-c ${likes?'sg':''}" style="--k:${col}" data-a="${a}" data-v="${v}"><span class="ty">${ty}</span>${likes?'<span class="cl">Coach likes</span>':''}<span class="lk-big">${v==='2'?'+2':v==='1'?'+1':v==='on'?'ON':'KO'}</span><b>${nm}</b><span class="h">${h}</span></button>`;
  if(L.k==='pat'){const two=lkTwo(g,o),sc=lead>0?'up '+lead:lead<0?'down '+(-lead):'tied';
    return `<div class="pbh"><span class="lab">Touchdown · ${sc} before the try</span><span class="lab" style="color:var(--mu)">${g.ot?'OT':'Q'+g.q} · ${g.ot?'':clock(g.t)}</span></div><div class="calls lk-d">${card('lkpat','1','Kick','Extra point','Almost automatic · 97%','#ffc940',!two)}${card('lkpat','2','Go for two','Two-point try',`From the 3 · about ${Math.round(lkP2(g,o)*100)}%`,'#ff9f5a',two)}</div>`}
  const on=lkOnWant(g,o);
  return `<div class="pbh"><span class="lab">Kickoff · down ${-lead}</span><span class="lab" style="color:var(--mu)">Q${g.q} · ${clock(g.t)}</span></div><div class="calls lk-d">${card('lkko','deep','Kickoff','Kick it deep','Pin them back, trust the defense','#ffc940',!on)}${card('lkko','on','Onside','Onside kick',`About ${Math.round(lkOnP(g,o)*100)}% · keep it at your 46`,'#ff6b6b',on)}</div>`}
function lkMmTrig(g){const L=g.lk;if(!L||L.o!==S.u)return null;const d=lkM(g,S.u),sc=d>0?'up '+d:d<0?'down '+(-d):'tied';
  return L.k==='pat'?{k:'lk',t:'Kick or go for two',s:'Touchdown · '+sc}:{k:'lk',t:'Onside or kick deep',s:'Down '+(-d)+' · '+clock(g.t)+' to play'}}

/* ===== 5. actions ===== */
function lkAct(a,v){if(!S||!S.live)return false;const g=S.live,u=S.u;
  if(a==='htadj'){if(!HTA[v]||g.over)return true;g.adj=g.adj===v?null:v;save();render();return true}
  const after=(pre,f)=>{UI.intro=0;let k=0;for(const l of g.log){if(l===pre.top)break;k++}UI.tickN=Math.max(1,Math.min(3,k));UI.gain=null;UI.flash=f;
    UI.pop=g.s[u]>pre.s[u]?u:g.s[oth(g,u)]>pre.s[oth(g,u)]?oth(g,u):null;
    if(g.log.slice(0,k).some(l=>/^Halftime\./.test(l.tx))&&!g.over)UI.half=1;UI.drv=null;save();render()};
  const pre=()=>({s:{...g.s},top:g.log[0]});
  if(a==='lkpat'||a==='lkko'){if(!g.lk||g.over)return true;const p=pre(),k=g.lk.k,t=lkResolve(g,a==='lkpat'?v==='2':v==='on')||'';
    const f=/two-point try is GOOD/.test(t)?{t:'Two points',c:'good'}:/try fails/.test(t)?{t:'No good',c:'bad'}:/extra point is no good/.test(t)?{t:'Missed PAT',c:'bad'}:/RECOVER/.test(t)?{t:'Recovered!',big:1,id:u,c:'good',sub:'Onside kick'}:/onside/.test(t)?{t:'Onside fails',c:'bad'}:k==='pat'?{t:'Extra point',c:'good'}:null;
    after(p,f);return true}
  if(g.lk&&['oc','dc','auto','drive','fin','mmgo','mmq','mmh'].includes(a)){const p=pre();lkResolve(g,null);if(a==='oc'||a==='dc'||a==='auto'){after(p,null);return true}return false}
  if(a==='lkto'){if(g.over||g.tc||!(g.to[u]>0))return true;g.to[u]--;g.tc=1;g.ck=0;if(g.cmp&&g.cmp[u]<0)g.cmp[u]=Math.round(g.cmp[u]*.6*10)/10;
    const p=pre();lg(g,`Timeout, ${esc(T(u).ab)}. ${g.to[u]} left this half.`);after(p,{t:'Timeout',c:''});return true}
  if(a==='lkkn'){act('oc','kn');return true}
  if(a==='lkrun'){g.burn=1;act('oc','ri');return true}
  if(a==='oc'||a==='dc')g.burn=0;
  return false}

/* ===== 6. state + style ===== */
onUpgrade(S=>{if(S.live&&S.live.bx&&S.live.s){const g=S.live;g.to??={[g.h]:3,[g.a]:3};g.lk??=null;g.ck??=0;g.adj??=null}});
const LKCSS=`.lk-row{margin:0 0 10px;padding:8px 10px 10px;border-radius:14px;background:linear-gradient(180deg,var(--pn2),var(--pn));border:1px solid var(--ln2)}
.lk-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.lk-hd .lab{color:var(--gold)}
.lk-tos{display:flex;gap:12px;font:700 12px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}.lk-tos span{display:flex;align-items:center;gap:3px}
.lk-tos i{width:8px;height:8px;border-radius:50%;border:1px solid var(--mu2)}.lk-tos i.on{background:var(--gold);border-color:var(--gold)}
.lk-bs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lk-bs.n1{grid-template-columns:1fr}.lk-bs.n3 .lk-b:first-child{grid-column:span 2}
.btn.lk-b{margin:0;min-height:52px;padding:6px 10px;justify-content:flex-start;gap:8px;text-align:left}.lk-b svg{flex:none;color:var(--gold)}
.lk-b span{display:flex;flex-direction:column;min-width:0}.lk-b b{font:800 16px/1 var(--d);text-transform:uppercase;letter-spacing:.02em}.lk-b small{font:500 12px/1.2 Barlow,sans-serif;color:var(--mu);margin-top:3px;text-transform:none;letter-spacing:0}
.lk-note{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 2px;color:var(--mu);font-size:13px}.lk-note svg{color:var(--gold);flex:none}.lk-note b{display:block;font:800 15px/1 var(--d);text-transform:uppercase;color:var(--ink);margin-bottom:2px}
.lk-d .call{min-height:132px}.lk-d .call .lk-big{display:block;margin:6px 0 8px;font:900 italic 40px/1 var(--d);color:var(--k);letter-spacing:.02em}
.ht-pick{margin-top:12px}.ht-pick>.lab{display:flex;align-items:center;gap:6px;margin-bottom:8px}.ht-pick>.lab svg{color:var(--gold)}.ht-opts{display:grid;gap:8px}
.ht-opt{position:relative;display:flex;flex-direction:column;align-items:stretch;min-height:44px;padding:24px 12px 10px;border-radius:14px;text-align:left;background:linear-gradient(170deg,var(--pn3),var(--pn) 80%);border:1px solid var(--ln2);color:var(--ink);transition:transform .12s,border-color .2s}
.ht-opt:active{transform:scale(.98)}.ht-opt.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset,0 6px 18px color-mix(in srgb,var(--gold) 18%,transparent)}
.ht-opt .ty{position:absolute;top:8px;left:12px;font:800 11px/1 var(--d);text-transform:uppercase;letter-spacing:.14em;color:var(--gold)}
.ht-opt .cl{position:absolute;top:6px;right:8px;padding:3px 7px;border-radius:6px;background:var(--gold);color:#1a1200;font:800 10px/1 var(--d);text-transform:uppercase;letter-spacing:.1em}
.ht-opt b{font:800 20px/1 var(--d);text-transform:uppercase;letter-spacing:.02em}.ht-opt .why,.ht-opt .pm{margin-left:0;padding-left:0;text-indent:0}.ht-opt .why{font-size:13px;color:var(--mu);margin-top:4px;line-height:1.25}
.ht-opt .pm{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px}.ht-opt .pm i{font:700 13px/1.2 var(--d);font-style:normal;text-transform:uppercase;letter-spacing:.04em}.ht-opt .pm .p{color:var(--win)}.ht-opt .pm .m{color:var(--loss)}
.ht-strip{margin-top:12px;padding:10px 12px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln)}
.ht-strip>.lab{display:flex;justify-content:space-between;margin-bottom:8px}.ht-strip>.lab span{color:var(--mu)}
.ht-scs{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity;padding-bottom:4px;-webkit-overflow-scrolling:touch}
.ht-sc{flex:none;width:118px;scroll-snap-align:start;padding:6px 8px;border-radius:10px;background:var(--pn2);border:1px solid var(--ln)}
.ht-sc div{display:flex;align-items:center;gap:5px;min-height:22px;color:var(--mu)}.ht-sc div.w{color:var(--ink)}.ht-sc span{flex:1;font:700 14px/1 var(--d);text-transform:uppercase}.ht-sc span i{font-style:normal;font-size:10px;color:var(--gold);margin-right:2px}
.ht-sc b{font:800 16px/1 var(--d)}.ht-sc em{display:block;margin-top:3px;font:700 10px/1 var(--d);font-style:normal;text-transform:uppercase;letter-spacing:.1em;color:var(--mu2)}
.ht-pic{margin-top:8px;font-size:13px;line-height:1.35;color:var(--mu)}.ht-pic b{display:block;font:800 13px/1 var(--d);text-transform:uppercase;letter-spacing:.1em;color:var(--gold);margin-bottom:3px}
.pbp .ht-strip{margin:0 0 10px;border:0;padding:0;background:none}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=LKCSS;document.head.appendChild(st)}
