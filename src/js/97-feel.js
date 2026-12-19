/* ---------- feel (round 2): composure, blowout management, one swipeable weekly recap ----------
   Engine hooks (called from 94-gameday.js / 30-engine.js / 90-views.js):
     flGT(g,id)        0..1 how far team id has called off the dogs (leading big, second string in)
     flPre(g,o,d,oc,G) per-snap modifiers: game management for every game, composure for the user's games
     flFs(g,o)         false-start multiplier from the offence's composure
     flPost(g,G,x)     composure swings after the snap; g.mom mirrors (home - away)/2 for the one meter
     flCall(g,w)       play-call weights when a team is sitting on a big lead
   g.cmp {teamId:-100..100} composure (0 neutral), g.gt {teamId:1} second string is in.
   Recap hooks (94-gameday-ui.js): flShowSteps, flShowBody, flXpStrip, flShowFoot; hub: flHubRecruit; settings: flSetOpts.
   Saved state: S.fl {xp0: coach XP at the last recap, gw:{wk,sid,v,d} this week's school-grade snapshot and moves}. */

/* ===== 1. game management: big second-half leads ===== */
function flGT(g,id){if(g.ot||g.over)return 0;const me=g.s[id],L=me-g.s[oth(g,id)];if(L<14)return 0;
  const thr=g.q===1?42:g.q===2?(g.t>450?35:31):g.q===3?(g.t>450?24:21):(g.t>450?17:14);let f=cl((L-thr)/10,0,1);
  if(me>=49&&L>=21)f=Math.max(f,me>=56?1:.6); // nobody keeps the starters in to hang 70
  return f}
function flCall(g,w){const f=flGT(g,g.pos);if(f>0){const c=[52,36,10,0,2];for(let i=0;i<5;i++)w[i]=w[i]*(1-f)+c[i]*f}return w}

/* ===== 2. composure ===== */
const flSteady=()=>cl(coachBonus('composure')*.14,0,.45); // Motivator and the composure abilities steady your team
function flFill(g){if(g.cmp)return g;g.cmp={[g.h]:0,[g.a]:0};
  // hot and cold starters set the mood before kickoff
  try{if(hasU(g)&&!g.bx[g.h].pl&&!g.bx[g.a].pl&&S.ros){let s=0;for(const p of['QB','RB','WR','OL','DL','LB','CB','S'])for(const x of starters(p))s+=x.hc||0;g.cmp[S.u]=cl(s*2,-12,12)}}catch(e){}
  return g}
function flShift(g,id,v){if(!g.cmp||!v)return;const ep=g.tier===2?1.35:1,cn=g.cn||0;
  if(v<0){if(id!==g.h&&cn>0)v*=1+.45*cn*ep;if(id===S.u)v*=1-flSteady()}else if(id===g.h&&cn>0)v*=1+.25*cn*ep;
  g.cmp[id]=Math.round(cl(g.cmp[id]+v,-100,100)*10)/10}
const flFs=(g,o)=>{if(!g.cmp||!hasU(g))return 1;const c=g.cmp[o]/100;return 1+Math.max(0,-c)*.8-Math.max(0,c)*.3};
function flPre(g,o,d,oc,G){const fo=flGT(g,o),fd=flGT(g,d);
  if(fo||fd||g.gt){const gt=g.gt||(g.gt={}),ld=fo?o:fd?d:null,f=fo||fd;
    if(ld!=null&&f>=.3&&!gt[ld]){gt[ld]=1;lg(g,`${T(ld).ab} send in the second string with the game in hand.`)}
    for(const id of[o,d])if(gt[id]&&!flGT(g,id)&&g.s[id]-g.s[oth(g,id)]<14){gt[id]=0;lg(g,`The ${T(id).ab} starters are back in.`)}
    if(fo){G.e-=2.3*fo;G.cs=Math.round(8*fo)}if(fd)G.e+=1.2*fd}
  if(!hasU(g))return;if(g.adj)htFx(g,o,d,oc,G); // halftime adjustment, second half only (97d-latekit.js)
  if(g.gp)gpFx(g,o,d,oc,G); // this week's gameplan (97e-gameplan.js)
  flFill(g);const c=g.cmp[o]/100,k=g.cmp[d]/100,neg=Math.max(0,-c),pos=Math.max(0,c);
  G.e+=.3*c-.2*k;G.c+=pos*.012-neg*.03;G.i+=neg*.006-pos*.003;G.fum*=1+neg*.25;G.fg+=pos*.01-neg*.04}
function flPost(g,G,x){if(!hasU(g))return;flFill(g);const o=G.pos,d=oth(g,o),C=g.cmp,w0=C[o],w1=C[d],four=G.down===4&&!!PL[x.oc];
  for(const id of[o,d])C[id]*=C[id]<0&&id===S.u?.955-flSteady()*.06:.955; // settles back toward neutral
  let a=0,b=0;
  if(x.dsd>=6){a=-22;b=16}
  else if(x.dso>=6){a=13;b=-11;if(four){a+=4;b-=3}}
  else if(x.dsd===2){a=-16;b=12}
  else if(x.to){a=-17;b=13}
  else if(x.downs){a=-13;b=12}
  else if(x.dso===3){a=5;b=-3}
  else if(/no good/.test(x.tx)){a=-8;b=5}
  else if(four&&x.fd){a=9;b=-8}
  else if(x.sack){a=-5;b=5}
  else if(x.gained>=20){a=7;b=-7}
  else if(x.oc==='punt'){const quick=g.dr&&g.dr.o===o&&g.dr.n<=3;a=quick?-4:-2;b=quick?4:2}
  else if(x.fd){a=2;b=-1}
  else if(PL[x.oc]&&x.gained<=0){a=-1;b=1}
  flShift(g,o,a);flShift(g,d,b);C[o]=Math.round(C[o]*10)/10;C[d]=Math.round(C[d]*10)/10;
  g.mom=Math.round(cl((C[g.h]-C[g.a])/2,-100,100));
  if(g.quiet||g.over)return;
  for(const[id,was]of[[o,w0],[d,w1]]){const now=C[id];
    if(was>-40&&now<=-40)lg(g,`${T(id).ab} look rattled${id!==g.h&&g.cn>=.55?'. The crowd smells it':''}.`);
    else if(was<40&&now>=40)lg(g,`${T(id).ab} are playing with real confidence now.`);
    else if(was<=-40&&now>-22)lg(g,`${T(id).ab} have settled down.`)}}
const flWord=c=>c<=-60?'Shaken':c<=-40?'Rattled':c<=-15?'Tight':c<15?'Steady':c<40?'Confident':c<60?'Locked in':'Rolling';
// The scorebug meter: one tug-of-war bar, home side right. Replaces the old display-only momentum bar.
function flMeter(g){flFill(g);const C=g.cmp,h=C[g.h],a=C[g.a],m=cl((h-a)/2,-100,100),mt=T(m>=0?g.h:g.a),mw=Math.min(50,Math.abs(m)/1.1).toFixed(1);
  const lo=h<a?g.h:g.a,hi=h<a?g.a:g.h,ab=id=>esc(T(id).ab),rat=C[lo]<=-40,hot=rat||C[hi]>=40;
  const who=rat?ab(lo)+' '+flWord(C[lo]).toLowerCase():C[hi]>=40?ab(hi)+' '+flWord(C[hi]).toLowerCase():Math.abs(m)>=8?ab(m>0?g.h:g.a)+' steadier':'Even';
  return `<div class="momb fl-cmp ${hot?'roll':''} ${rat?'fl-rat':''}" aria-label="Composure: ${ab(g.a)} ${flWord(a)}, ${ab(g.h)} ${flWord(h)}"><span class="mlab">Composure</span><div class="mtr" style="color:${esc(vis(mt))}"><i style="${m>=0?'left:50%;transform-origin:left':'right:50%;transform-origin:right'};width:${mw}%;background:currentColor"></i><em></em></div><span class="mwho">${who}</span></div>`}
// Coaching notes for the rotating info card on the play-call screen.
function flInfo(g){const u=S.u,op=oth(g,u),out=[];flFill(g);const cu=g.cmp[u],co=g.cmp[op],ab=id=>esc(T(id).ab),road=g.h!==u&&g.cn>0;
  if(flGT(g,u)>0)out.push(['heart','Starters resting','Up big, so the second string is in. Keep it on the ground, run the clock and get everyone home healthy.']);
  else if(flGT(g,op)>0)out.push(['heart','Their backups are in',`${ab(op)} have pulled starters and are running the clock. Yards come easier now.`]);
  if(cu<=-40)out.push(['flame','Composure: '+flWord(cu).toLowerCase(),`Your players are pressing${road&&g.cn>=.55?' and the crowd is on them':''}: more drops, flags and forced throws. Safe calls and first downs settle them.`,1]);
  else if(co<=-40)out.push(['flame',ab(op)+' are '+flWord(co).toLowerCase(),'They are making mistakes. Keep the pressure on before they settle.']);
  else if(cu>=40)out.push(['flame','Composure: '+flWord(cu).toLowerCase(),'Your team is playing loose and sharp. Execution is up across the board.']);
  else if(Math.abs(cu)>=15||Math.abs(co)>=15)out.push(['flame','Composure',`${ab(u)} ${flWord(cu).toLowerCase()} · ${ab(op)} ${flWord(co).toLowerCase()}. Big plays, turnovers and fourth downs swing it${g.cn>0?'; the crowd leans on the visitors':''}.`]);
  return out}

/* ===== 2b. road rattle on the play-call screen =====
   Your team rattled (composure -40 or worse) in a hostile road stadium: the "Coach likes" badge drops out on
   some snaps, the coach-vision glance blurs and the play cards shake for 600 ms after each snap. A good snap
   brings a "Settle down" cue. Home games and neutral sites (g.cn 0) never rattle. State is UI-only. */
const flReduced=()=>{try{return !!(typeof window!=='undefined'&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return false}};
const flSnapN=g=>g.bx[g.h].pl+g.bx[g.a].pl+(g.bx[g.h].pen||0)+(g.bx[g.a].pen||0);
function flRattle(g){const u=S.u,R0={on:0,hide:0,blur:0,jit:0,cue:''};if(!g||g.over||!hasU(g))return R0;flFill(g);
  const road=g.h!==u&&(g.cn||0)>0,c=g.cmp[u]||0,n=flSnapN(g),sd=UI.flSd&&UI.flSd.g===g&&UI.flSd.n===n;
  const cue=sd&&road?`<div class="fl-settle" role="status"><b>Settle down</b><span>${esc(UI.flSd.tx)}</span></div>`:'';
  if(!road||c>-40)return{...R0,cue};
  const sev=cl((-c-40)/40,0,1),hide=gdH(n+1,g.h*131+g.a*7+(S.yr||0))<.35+.4*sev,jit=UI.flJit!==n&&!flReduced();UI.flJit=n;
  return{on:1,hide:hide?1:0,blur:1,jit:jit?1:0,cue}}
const flRtVis=(R,h)=>R.blur?h.replace('class="cvis"','class="cvis fl-blur"'):h;
// a good snap for your side while you are rattled on the road earns a "Settle down" cue on the next screen
on('play',(g,x)=>{try{if(!S||!hasU(g)||g.h===S.u||!(g.cn>0)||!g.cmp||g.cmp[S.u]>-25)return;const u=S.u,tx=x.tx||'';
  const good=x.o===u?/TOUCHDOWN|First down|is GOOD/.test(tx)||(x.y||0)>=8:/INTERCEPT|picked off|fumbles|sacked|Turnover on downs|no good/.test(tx)||(PL[x.oc]&&x.y!=null&&x.y<=0&&x.down>=3);
  if(good){const n=flSnapN(g),L=x.o===u?['That is the one you needed. Breathe and run it again.','Good snap. Slow the heartbeat and take the next one.','The noise drops a notch. Stay on schedule.']:['Big stop. Let the crowd stew on that.','That quiets them. Reset and line up.','Exhale. One stop at a time.'];UI.flSd={g,n,tx:L[n%3]}}}catch(e){}});

/* ===== 3. one swipeable weekly recap ===== */
function flGradeWeek(){const F=S.fl;if(!F)return null;if(F.gw&&F.gw.v&&F.gw.wk===S.wkey&&F.gw.sid===S.u)return F.gw.d||[];
  let v;try{v=gradeSnap(S.u)}catch(e){return null}
  // base = the grades as last reported; a grade is news once its letter has moved two notches from there
  // (or one notch across a letter, B+ to A-), so slow drift still shows up but weekly wobble does not
  const base=F.gw&&F.gw.sid===S.u&&F.gw.v?F.gw.v:null,d=[];
  if(base)for(const k in v){const a=base[k],b=v[k];if(a==null){base[k]=b;continue}const la=gradeLetter(a),lb=gradeLetter(b),df=Math.abs(b-a);
    if(la!==lb&&(df>=8||(la[0]!==lb[0]&&df>=4))){d.push({k,a,b});base[k]=b}}
  d.sort((x,y)=>Math.abs(y.b-y.a)-Math.abs(x.b-x.a));if(d.length>6)d.length=6;
  F.gw={wk:S.wkey,sid:S.u,v:base||v,d};return d}
on('roundDone',()=>{if(!S.fl||!S.coach)return;if(UI.show)UI.show.xp0=S.fl.xp0;S.fl.xp0=S.coach.xp||0});
function flShowSteps(sh,st){try{const c=S.coach,add=[];
  if(c&&S.fl){const from=sh.xp0??S.fl.xp0??(c.xp||0),gain=(c.xp||0)-from;S.fl.xp0=c.xp||0;
    if(gain>0){const why=[];let s=0;for(const x of c.xpl||[]){if(s>=gain||why.length>=3)break;why.push(x);s+=x.n}sh.xp={n:gain,why,l0:lvlFor(from),l:lvlFor(c.xp||0)}}}
  const d=flGradeWeek();if(d&&d.length){sh.grd=d;add.push('grd')}
  const L=(S.rw&&S.rw.sum)||[];if(L.length){sh.rec=L.slice();add.push('rec')}
  if(add.length){const i=st.indexOf('pic');st.splice(i<0?st.length:i,0,...add)}}catch(e){}
  return st}
function flXpStrip(sh){const x=sh.xp,c=S.coach;if(!x||!c)return '';const l=x.l,pc=cl(((c.xp||0)-xpAt(l))/(xpAt(l+1)-xpAt(l))*100,0,100);
  return `<div class="fl-xp ${x.l>x.l0?'up':''}"><div class="fl-xh"><b>+${x.n} XP</b><span class="tag t">Lv ${l}</span>${x.l>x.l0?'<span class="tag y">Level up</span>':''}${c.cp>0?`<span class="tag y">${c.cp} coach pt${c.cp>1?'s':''} to spend</span>`:''}</div><div class="meter y"><i style="width:${pc.toFixed(0)}%"></i></div>${x.why.length?`<div class="fl-xw">${x.why.map(y=>`<span>+${y.n} ${esc(y.w)}</span>`).join('')}</div>`:''}</div>`}
function flShowBody(k,sh){
  if(k==='grd'){const u=S.u,d=sh.grd||[],up=d.filter(x=>x.b>x.a).length,G=k2=>GRADES.find(x=>x.k===k2)||{n:k2,h:''};
    return{title:'School grades',body:`<div class="fl-gh">${badge(u,40)}<div><b>${up===d.length?'On the rise':up?'Mixed week':'Slipping'}</b><span>What recruits and your players see when they size up ${tn(u)}.</span></div></div>
    <div class="fl-grs">${d.map((x,i)=>{const g=G(x.k),r=x.b>x.a;return `<div class="fl-gr ${r?'u':'d'}" style="--dl:${(i*.09).toFixed(2)}s"><i class="fl-ga">${r?'▲':'▼'}</i><div class="grow"><b>${esc(g.n)}</b><span>${esc(g.h)}</span></div><span class="fl-gl"><s>${gradeLetter(x.a)}</s><em>${gradeLetter(x.b)}</em></span></div>`}).join('')}</div>`}}
  if(k==='rec'){UI.flRec=S.wkey;const L=sh.rec||[],ord={c:0,h:1,x:2,l:3,e:4,v:5,s:6,t:7},cls={c:'W',h:'W',x:'L',l:'L',e:'Gd',v:'',s:'Gd',t:''},ic={c:'✓',h:'',x:'✕',l:'✕',e:'✎',v:'⌂',s:'↻',t:'▲'};
    const n=flRecCount(L),items=L.slice().sort((a,b)=>(ord[a.k]??9)-(ord[b.k]??9)),show=items.slice(0,8),cm=typeof commits==='function'?commits().length:0;
    return{title:'Recruiting trail',body:`<div class="fl-rs"><div class="${n.c?'W':''}"><b>${n.c}</b><span>Commit${n.c===1?'':'s'}</span></div><div class="${n.x?'L':''}"><b>${n.x}</b><span>Lost</span></div><div><b>${n.m}</b><span>Mover${n.m===1?'':'s'}</span></div><div><b>${cm}</b><span>In class</span></div></div>
    <div class="card rsum fl-rl"><ul>${show.map((x,i)=>`<li style="--dl:${(i*.07).toFixed(2)}s"><b class="${cls[x.k]||''}">${x.k==='h'?ico('pen',14):ic[x.k]||'•'}</b><span>${x.tx}</span></li>`).join('')}</ul>${items.length>show.length?`<div class="mu sm fl-more">+${items.length-show.length} more on the Recruit tab</div>`:''}</div>`}}
  return null}
const flRecCount=L=>{const n={c:0,x:0,m:0};for(const x of L){if(x.k==='c'||x.k==='h')n.c++;else if(x.k==='x'||x.k==='l')n.x++;else if(x.k==='t'||x.k==='s'||x.k==='v')n.m++}return n};
// Footer: back arrow + next, and a step counter. The whole card also swipes (pointer events below).
function flShowFoot(sh,label){const n=sh.steps.length;
  return `<div class="shft fl-ft">${sh.step>0?`<button class="btn fl-prev" data-a="shprev" aria-label="Previous">${ico('chev',22)}</button>`:''}<button class="btn pri go" data-a="shnext">${label} ${ico('chev',20)}</button></div>${n>1?`<div class="fl-hint lab">${sh.step+1} of ${n} · swipe or tap</div>`:''}`}
const flShowDir=sh=>{const d=sh.dir||0;sh.dir=0;return d<0?'fl-back':d>0?'fl-fwd':''};
// Hub: once the recap has shown this week's recruiting movement, the hub card shrinks to one line.
function flHubRecruit(){let mv='';try{mv=flMvCard()}catch(e){}return flHubRecruit0()+mv}
function flHubRecruit0(){const full=recruitHubCard();try{flGradeWeek()}catch(e){}
  if(!full||UI.flRec!==S.wkey||/rhub hot/.test(full))return full;
  const n=flRecCount((S.rw&&S.rw.sum)||[]),bits=[];if(n.c)bits.push(n.c+' commit'+(n.c>1?'s':''));if(n.x)bits.push(n.x+' lost');if(n.m)bits.push(n.m+' mover'+(n.m>1?'s':''));
  return `<button class="card rhub fl-r1" data-a="tab" data-v="recruit"><span class="lab">${ico('recruit',15)} Recruiting</span><span class="grow">${bits.join(' · ')||'Quiet week'}</span>${ico('chev',16)}</button>`}

/* ===== 3b. "Three moves": this week's three highest-value recruiting actions on the hub =====
   Each move is one tap and runs the same recruiting functions the Recruit tab uses (boardAdd, doOffer,
   doScout, doVisit, setPlan, boardDrop). Up to three moves a week; done ones stay on the card with their
   result until the recruiting week turns. Hidden while the assistants recruit for you.
   Saved state: S.fl.mv {w: recruiting week, d:[{k,t,r}] moves done this week}. */
const FLMV_BASE=[0,46,53,59,66,73];
const flMvOk=()=>!!(S&&S.rw&&!S.rw.auto&&S.pool&&S.coach&&(S.ph==='off'?isOffRec():recOpen()));
const flStars=p=>'★'.repeat(p.st)+' '+p.p+' '+p.f+' '+p.l;
// the best weekly contact (and a soft sell) the hours and the 12h plan cap allow; returns the plan or null
function flMvPlan(p,hrs,sell,top){const cur=planCost(p),best=(top?['house']:[]).concat(['fam','dm','sm']);let ac=p.ac,sl=p.sl;
  for(const c of best){if(p.ac&&RACT[c].g<=RACT[p.ac].g)break;const nc=RACT[c].h+(sl?RSELL[sl.t].h:0)+(p.sw?RCOST.sway:0);if(nc<=RCAP&&nc-cur<=hrs){ac=c;break}}
  if(sell&&!sl){const kn=p.mo.slice(0,knownMo(p)).filter(k=>motOK(k,p)),k=kn[0]||pitches(p)[0],t=sell==='hard'&&p.sg>=1&&kn[0]?'hard':'soft',nc=(ac?RACT[ac].h:0)+RSELL[t].h+(p.sw?RCOST.sway:0);
    if(k&&nc<=RCAP&&nc-cur<=hrs)sl={t,k}}
  if(ac===p.ac&&sl===p.sl)return null;const nx={ac,sl};return{nx,cost:(ac?RACT[ac].h:0)+(sl?RSELL[sl.t].h:0)+(p.sw?RCOST.sway:0)-cur}}
const flPlanTx=p=>[p.ac?RACT[p.ac].n:'',p.sl?RSELL[p.sl.t].n.toLowerCase()+' on '+GN[p.sl.k].toLowerCase():''].filter(Boolean).join(' + ')+` (${planCost(p)}h a week)`;
// how well your weekly pitch keeps pace with the school that likes him most (1 = even)
function flWin(p){const u=S.u;let rp=0;for(const id in p.ci)rp=Math.max(rp,fitMul(fitOf(+id,p)));rp*=7.25*rdiff().c*p.pc*(1+.22*Math.max(0,p.st-3));return rp?cl(12*rMult(p)/rp,0,3):3}
function flMoves(){if(!flMvOk())return[];const u=S.u,W=S.rw,need=needMap(),vc=visitCtx(),ps=teamPrestige(u),hr=treg(T(u)),hrs=S.hrs,C=[];
  const opp=vc.gm?T(oth(vc.gm,u)).n:'',ab=id=>T(id).n,tp=p=>p.tp?portalIn()<portalCap():true,offers=offersOut()<maxOffers(),room=spotsLeft()>0;
  const fillV=cl(1.2+(T(u).pr-35)/62*1.9,1,3.2),worth=p=>p.st>fillV*1.035; // a signee only lifts the class rank above a depth signing
  const val=p=>p.st*10*starGap(p)+(need[p.p]>0?12:0)+(fitOf(u,p)-60)*.3+-(dbPass(p)?dbGap(p)*2:25)+(p.rg===hr?5:0)-Math.max(0,p.st-ps-1)*14+(p.tp?4:0)-(posFull(p)?60:0);
  for(const p of S.pool){if(p.sn&&!(p.b&&p.cm!==u))continue;const t=th(p),me=p.ui/t,rv=topRival(p),rvv=rv.v/t,r=p.b?myRank(p):0;
    // drop: locked out, or locked in elsewhere, still taking a board spot (and maybe hours)
    if(p.b&&(p.lo||(p.sn&&p.cm!==u))){C.push({k:'drop',p,v:14+planCost(p)*4+(boardN()>=BOARD_MAX-3?14:0),lab:'Drop '+flStars(p),why:p.lo?`He cut his list without you.${!pushWhy(p)?` A late push is ${pushOdds(p,0)}% from his page, or let him go.`:''}${planCost(p)?` Frees ${planCost(p)}h a week and a board spot.`:' Frees a board spot.'}`:`Locked in with ${ab(p.cm)}. Clear the spot for someone you can win.`});continue}
    if(p.sn||p.lo)continue;
    // a long shot eating hours: the leader is far ahead
    if(p.b&&planCost(p)>=4&&p.cm!==u&&rvv>.8&&me<rvv-.4)C.push({k:'drop',p,v:10+planCost(p)*3,lab:'Drop '+flStars(p),why:`${ab(rv.id)} are at ${Math.round(rvv*100)}% to your ${Math.round(me*100)}%. Put those ${planCost(p)}h a week somewhere winnable.`});
    // visit a top-5 target at your home game (or a quiet campus visit on a bye)
    if(p.b&&p.cm!==u&&!p.v&&p.vw!==W.w&&!visitErr(p)){const m=vc.m||1;C.push({k:'vis',p,v:(vc.bye?18:30*m)+p.st*6+(need[p.p]>0?8:0)+(r===1?6:r<=3?3:0)+val(p)*.15,lab:'Visit · '+flStars(p),
      why:vc.gm?`Home game vs ${opp}${m>1?`, high stakes (${m.toFixed(2).replace(/0$/,'')}x)`:''}. He has you #${r} on his list.`:`${vc.lab}: a steady boost. You are #${r} on his list.`})}
    // a verbal to you with a rival closing in, or a verbal elsewhere you are close enough to flip
    if(p.b&&p.cm===u&&rv.id!=null&&rv.v>=.75*p.ui){const pl=flMvPlan(p,hrs,'soft',1);if(pl)C.push({k:'hold',p,pl,v:30+p.st*8+cl(rv.v/Math.max(1,p.ui),0,1.2)*20,lab:'Hold on to '+flStars(p),why:`He is your verbal, but ${ab(rv.id)} are at ${pct(rv.v,p)}% to your ${pct(p.ui,p)}%.`})}
    // a safe verbal still on a big plan: ease off to social media and put the hours elsewhere
    if(p.b&&p.cm===u&&planCost(p)>RACT.sm.h&&(rv.id==null||rv.v<.6*p.ui)){const fr=planCost(p)-RACT.sm.h;C.push({k:'ease',p,v:8+fr*2.5+(hrs<8?12:0),lab:'Ease off '+flStars(p),why:`Your verbal and nobody is close${rv.id!=null?` (${ab(rv.id)} at ${pct(rv.v,p)}%)`:''}. Social media keeps him warm and frees ${fr}h a week.`})}
    if(p.b&&p.cm!=null&&p.cm!==u&&p.of&&me>=.7*rvv&&classRoom(p)&&!posFull(p)){const pl=flMvPlan(p,hrs,'hard',1);if(pl)C.push({k:'flip',p,pl,v:24+p.st*8+val(p)*.2,lab:'Flip '+flStars(p),why:`Verbal to ${ab(p.cm)}, but you are at ${pct(p.ui,p)}% to their ${pct(rv.v,p)}%. He can still change his mind.`})}
    if(p.cm!=null)continue;
    // a board target with no weekly plan (offer him too if needed)
    if(p.b&&!planCost(p)&&classRoom(p)&&!posFull(p)&&(p.of||offers)){const pl=flMvPlan(p,hrs-(p.of?0:RCOST.offer),'soft',hrs>=30);if(pl)C.push({k:'push',p,pl,v:16+val(p)*.55+me*20-(rvv>me+.5?15:0),lab:'Work on '+flStars(p),why:`On your board with no weekly plan.${p.of?'':' Offer him and'} Start a steady pitch while you are at ${pct(p.ui,p)}%.`})}
    // a possible gem at a need position: scout him
    if(need[p.p]>0&&p.sc<(p.b?3:1)&&!p.tp&&hrs>=RCOST.scout&&(p.b||boardN()<BOARD_MAX)){const rr=rRange(p),hint=p.sc>=1?(rr[0]+rr[1])/2-(FLMV_BASE[p.st]+3.5):0;
      if(p.st>=2&&(hint>=2||(p.sc===0&&p.st>=3&&(p.b||val(p)>30))))C.push({k:'scout',p,v:12+p.st*4+hint*3+(p.b?4:0),lab:'Scout · '+flStars(p),why:`You need ${need[p.p]} more at ${p.p}.${hint>=2?` His range (${rtxt(p)}) runs high for a ${p.st}-star.`:' Find out if he is better than his stars.'}`})}
    // a new target at a need position: add, offer and start a plan in one go
    if(!p.b&&boardN()<BOARD_MAX&&classRoom(p)&&offers&&tp(p)&&!posFull(p)&&(need[p.p]>0||spotsLeft()>4)&&rvv<.9&&hrs>=RCOST.offer+RACT.dm.h){const v=val(p);
      const w=flWin(p);if(v>8&&w>=.7&&worth(p))C.push({k:'add',p,v:14+v*.45+cl(w-1,-.5,1)*14-rvv*20,lab:'Go after '+flStars(p),why:`${need[p.p]>0?`Fills a need at ${p.p}`:'Best fit left on the board'}${p.rg===hr?', home region':''}. ${rv.id!=null?`${ab(rv.id)} lead at ${Math.round(rvv*100)}%.`:'Nobody is on him yet.'}`})}}
  // spread offers: early on, offer (and keep warm) a few winnable fits at need positions in one go
  {const room2=spotsLeft()-S.pool.filter(p=>p.b&&p.of&&p.cm==null&&!p.lo).length;if(room2>3&&boardN()<BOARD_MAX-4&&offers&&hrs>=8){
    const L=S.pool.filter(p=>!p.b&&p.cm==null&&!p.sn&&!p.lo&&!p.tp&&need[p.p]>0&&!posFull(p)&&worth(p)&&topRival(p).v/th(p)<.5).map(p=>[val(p)*cl(flWin(p),0,1.5),p]).filter(x=>x[0]>6).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);
    if(L.length>=3)C.push({k:'offers',p:L[0],L,v:18+Math.min(room2,12)*1.6,lab:`Offer ${L.length} need fits`,why:`${L.map(p=>p.st+'★ '+p.p+' '+p.l).join(', ')}. Offers plus a weekly social media touch, ${L.length*2}h.`})}}
  C.sort((a,b)=>b.v-a.v);const out=[],seen=new Set();for(const c of C){if(seen.has(c.p.i))continue;seen.add(c.p.i);c.key=c.k+':'+c.p.i;out.push(c);if(out.length>=6)break}return out}
// do one move; returns the toast text ('' = could not be done)
function flMvDo(c){const p=c.p,nm=p.f+' '+p.l;let e='';
  switch(c.k){
    case'drop':{const h=planCost(p)+(p.vw===S.rw.w?RCOST.visit:0);boardDrop(p);return `Dropped ${nm}.${h?` ${h}h back this week.`:''}`}
    case'offers':{let n=0;const ids=String(c.L.map(x=>x.i));for(const q of c.L){if(boardAdd(q)||doOffer(q))continue;setContact(q,'sm');n++}return n?`${n} scholarship offer${n>1?'s':''} out: ${c.L.slice(0,n).map(q=>q.l).join(', ')}.`:''}
    case'ease':{const fr=planCost(p)-RACT.sm.h;e=setPlan(p,{ac:'sm',sl:0,sw:0});return e?'':`${nm}: social media only. ${fr}h a week freed.`}
    case'vis':e=doVisit(p);return e?'':`Visit booked: ${nm} will be ${visitCtx().gm?'at the game':'on campus'} this week.`;
    case'hold':case'flip':case'push':{if(!p.of){e=doOffer(p);if(e)return ''}const pl=flMvPlan(p,S.hrs,c.k==='flip'?'hard':'soft',c.k==='hold'||c.k==='flip'||S.hrs>=30);if(pl){e=setPlan(p,pl.nx);if(e)return ''}return `${nm}: ${flPlanTx(p)}.`}
    case'scout':{if(!p.b){e=boardAdd(p);if(e)return ''}e=doScout(p);if(e)return '';return p.sc>=3?(p.gb>0?`Full report: ${nm} is a gem!`:p.gb<0?`Full report: ${nm} is a bust risk.`:`Full report: ${nm} is as advertised.`):`Scouting report on ${nm}: rated ${rtxt(p)}.`}
    case'add':{e=boardAdd(p)||doOffer(p);if(e)return '';const pl=flMvPlan(p,S.hrs,'soft',S.hrs>=30);if(pl)setPlan(p,pl.nx);return `${nm} added and offered. ${flPlanTx(p)}.`}}
  return ''}
function flMvState(){const F=S.fl||(S.fl={});if(!F.mv||F.mv.w!==S.rw.w||F.mv.u!==S.u)F.mv={w:S.rw.w,u:S.u,d:[]};return F.mv}
// the card's rows: moves already done this week, then the best fresh ones, three in all
function flMvRows(){if(!flMvOk())return[];const M=flMvState(),done=M.d.map(x=>({...x,done:1}));if(done.length>=3)return done;
  const ids=new Set(M.d.map(x=>+x.k.split(':')[1]));return done.concat(flMoves().filter(c=>!ids.has(c.p.i)).slice(0,3-done.length))}
function flMvAct(key){if(!flMvOk())return '';const M=flMvState();if(M.d.length>=3||M.d.some(x=>x.k===key))return '';
  const c=flMoves().find(x=>x.key===key);if(!c)return 'That move is no longer available.';const r=flMvDo(c);if(!r)return 'That move could not be done right now.';
  M.d.push({k:key,t:c.lab,r});return r.split(/(?<=[.!]) (?=[A-Z0-9])/)[0]} // the card keeps the full line; the toast keeps its first sentence
function flMvCard(){const rows=flMvRows();if(!rows.length)return '';const n=rows.filter(x=>x.done).length;
  return `<div class="card fl-3m"><div class="fl-3h"><span class="lab">${ico('recruit',15)} Three moves this week</span><span class="lab fl-3n">${n?n+' of 3 done · ':''}${S.hrs}h free</span></div>${rows.map((c,i)=>`<div class="fl-mv ${c.done?'done':''}"><span class="fl-mi">${c.done?'✓':i+1}</span><div class="grow"><b>${esc(c.lab||c.t)}</b><span>${esc(c.done?c.r:c.why)}</span></div>${c.done?'':`<button class="btn sm pri" data-a="fl3m" data-v="${esc(c.key)}">Do it</button>`}</div>`).join('')}</div>`}

/* ===== 4. settings ===== */
function flSetOpts(){const o=S.opt||{},tg=(k,l,s)=>`<button class="tgl ${o[k]?'on':''}" data-a="gdopt" data-v="${k}" role="switch" aria-checked="${o[k]?'true':'false'}"><span><b>${l}</b><small>${s}</small></span><i></i></button>`;
  return `<h2>Game day</h2><div class="card fl-set"><div class="tgls">${tg('skipIntro','Skip pre-game intros','Go straight to kickoff')}${tg('skipShow','Skip the weekly recap','No results show after each week')}${tg('moments','Big Moments only','Sim to the big moments, call those yourself')}${sfxOptRows()}</div>${g3OptRow()}</div>`}

/* ===== actions, swipe ===== */
function flAct(a,v){const sh=UI.show;
  if(a==='fl3m'){const r=flMvAct(String(v||''));UI.flMvMsg=r;if(r){save();render();toast(r)}return true}
  if(a==='shprev'){if(sh&&sh.step>0){sh.step--;sh.fast=1;sh.t0=0;sh.dir=-1;render()}return true}
  if(a==='shswn'){if(sh){sh.fast=1;act('shnext')}return true}
  if(a==='shnext'&&sh&&sh.steps){const run=sh.steps[sh.step]==='t25'&&!sh.fast&&(Date.now()-sh.t0)/1000<gdT25Delay(1)+.6;if(!run)sh.dir=1}
  return false}
let flSw=null,flSwT=0;
if(typeof document!=='undefined'&&document.addEventListener){
  const rst=()=>{if(flSw&&flSw.el){flSw.el.style.transition='transform .2s,opacity .2s';flSw.el.style.transform='';flSw.el.style.opacity=''}flSw=null};
  document.addEventListener('pointerdown',e=>{const el=e.target&&e.target.closest?e.target.closest('.show'):null;if(!el||!UI.show||(e.pointerType==='mouse'&&e.button!==0))return;flSw={x:e.clientX,y:e.clientY,id:e.pointerId,lock:0,dx:0,el:el.querySelector('.shb')}},{passive:true});
  document.addEventListener('pointermove',e=>{const s=flSw;if(!s||e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(!s.lock){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3)s.lock=1;else if(Math.abs(dy)>12){flSw=null;return}else return}
    s.dx=dx;if(s.el){const sh=UI.show,edge=sh&&sh.step===0&&dx>0;s.el.style.transition='none';s.el.style.transform=`translateX(${(dx*(edge?.18:.55)).toFixed(0)}px)`;s.el.style.opacity=String(cl(1-Math.abs(dx)/420,.45,1))}},{passive:true});
  document.addEventListener('pointerup',e=>{const s=flSw;if(!s||e.pointerId!==s.id)return;
    if(s.lock===1){flSwT=Date.now()+450;if(Math.abs(s.dx)>=44&&UI.show&&!(s.dx>0&&UI.show.step===0)){flSw=null;act(s.dx<0?'shswn':'shprev');return}}rst()},{passive:true});
  document.addEventListener('pointercancel',e=>{if(flSw&&e.pointerId===flSw.id)rst()},{passive:true});
  // a swipe must not also count as a tap on whatever was under the finger
  document.addEventListener('click',e=>{if(Date.now()<flSwT&&e.target&&e.target.closest&&e.target.closest('.show')){flSwT=0;e.stopPropagation();e.preventDefault()}},true)}

onUpgrade(S=>{const F=S.fl||(S.fl={});F.xp0??=(S.coach&&S.coach.xp)||0;F.mv??=null;
  if(!F.gw){let v=null;try{v=gradeSnap(S.u)}catch(e){}F.gw={wk:S.wkey||0,sid:S.u,v,d:[]}}
  if(S.live&&S.live.bx&&S.live.s&&!S.live.cmp){const g=S.live;g.cmp={[g.h]:0,[g.a]:0}}});
