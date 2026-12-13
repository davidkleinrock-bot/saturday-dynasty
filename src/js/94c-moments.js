/* ---------- game day: sim options, Big Moments mode, late-game lever UI, halftime menu, ticker, road rattle ----------
   UI pieces called from gdGameView (94-gameday-ui.js): lvTools, lvLevers, lvChoice, lvBanner, lvTicker, lvHalf,
   lvRattled. Actions arrive through gdAct -> lvAct.
   Live-game fields: g.simc last sim choice ('drive'|'half'|'q4'|'bm'|'fin', highlighted, per game), g.bm Big Moments
   mode on, g.bmw the moment just ended and the game is about to sim ahead, g.rtl road rattle showing (hysteresis),
   g.sim set while any sim loop runs (no booth lines, no 'play' events for the 3D layer, CPU handles the user's levers). */
// Is this a high-leverage snap for the user? Returns a short label, or null.
function lvBig(g){if(!g||g.over)return null;const u=S.u,m=g.s[u]-g.s[oth(g,u)],am=Math.abs(m),uo=g.pos===u,sc=m>0?'up '+m:m<0?'down '+(-m):'tied';
  if(g.pat&&g.pat.o===u)return lvChart(g,u).go?'Two-point decision':null;
  if(g.kick&&g.kick.k===u)return 'Onside or kick deep, '+sc;
  if(g.ot)return 'Overtime';
  if(g.q===4&&am<=8)return 'Fourth quarter, '+sc;
  if(g.q===2&&g.t<=120&&am<=14)return 'Two-minute drill, '+sc;
  if(g.ytg<=20&&(g.q<4||am<=14))return uo?'Red zone':'Defending the red zone';
  if(uo&&g.down===4&&g.ytg<=50)return 'Fourth down in their territory';
  return null}
function lvBmAfter(g,half){if(!g.bm||g.over){g.bmw=0;return}if(half==null)half=UI.half;g.bmw=!half&&!lvBig(g)?1:0}
const lvPre0=g=>({pos:g.pos,ytg:g.ytg,s:{...g.s},top:g.log[0]});
// run the engine with the auto callers until stop(g) says so; returns how many snaps
function lvRun(g,stop){let n=0,half=0;g.sim=1;if(g.bth)g.bth.cur=null;
  try{while(!g.over&&n<500){if(stop(g))break;const q0=g.q;play(g,autoOff(g),autoDef(g));n++;if(q0===2&&g.q===3&&!g.over){half=1;if(stop(g,1))break}}}finally{g.sim=0}
  if(g.over&&!g.fin)lvFinal(g);return{n,half}}
// what happened while the sim ran: a one-line summary for the play feed
function lvSummary(g,pre,n,to){const du=g.s[S.u]-pre.s[S.u],dop=g.s[oth(g,S.u)]-pre.s[oth(g,S.u)];
  UI.lvSum={n,to,pts:`${esc(T(S.u).ab)} +${du} · ${esc(T(oth(g,S.u)).ab)} +${dop}`,quiet:!du&&!dop}}
function lvBmRun(g){const pre=lvPre0(g);const r=lvRun(g,(x,h)=>h||!!lvBig(x));UI.flash=null;UI.gain=null;UI.tickN=1;UI.drv=null;g.bmw=0;
  if(r.half)UI.half=1;
  if(r.n)lvSummary(g,pre,r.n,g.over?'the final':r.half?'halftime':(g.ot?'OT':'Q'+g.q+' '+clock(g.t)));
  if(!g.over&&!r.half){const k=lvBig(g);if(k&&r.n)emit('bigMoment',g,{k,q:g.q,t:g.t,ot:g.ot||0,margin:g.s[S.u]-g.s[oth(g,S.u)],pos:g.pos,ytg:g.ytg,down:g.down,simmed:r.n})}}
function lvAct(a,v){const g=S.live;if(!g)return false;
  const done=()=>{save();render();return true};
  if(a==='drive'){const pre=lvPre0(g);g.simc='drive';g.bm=0;g.bmw=0;UI.half=0;UI.drv=null;g.sim=1;try{simDrive(g)}finally{g.sim=0}if(g.over)lvFinal(g);playFlash(g,pre);return done()}
  if(a==='fin'){const pre=lvPre0(g);g.tempo=0;g.simc='fin';g.bm=0;g.bmw=0;UI.half=0;UI.drv=null;const r=lvRun(g,()=>false);UI.flash=null;UI.gain=null;UI.tickN=1;lvSummary(g,pre,r.n,'the final');return done()}
  if(a==='sim2h'||a==='sim4q'){if(g.ot||g.over)return true;const tq=a==='sim2h'?3:4;if(g.q>=tq)return true;const pre=lvPre0(g);g.simc=a==='sim2h'?'half':'q4';g.bm=0;g.bmw=0;UI.half=0;UI.drv=null;
    const r=lvRun(g,x=>x.q>=tq||!!x.ot);UI.flash=null;UI.gain=null;UI.tickN=1;if(tq===3&&g.q===3&&!g.over)UI.half=1;
    lvSummary(g,pre,r.n,g.over?'the final':tq===3?'halftime':'the fourth quarter');return done()}
  if(a==='bm'){if(g.bm){g.bm=0;g.bmw=0;return done()}g.bm=1;g.simc='bm';UI.lvSum=null;if(!UI.half)lvBmRun(g);return done()}
  if(a==='bmgo'){if(!g.bmw||!g.bm){g.bmw=0;return true}lvBmRun(g);return done()}
  if(a==='bmoff'){g.bm=0;g.bmw=0;return done()}
  if(a==='gdto'){if(lvTimeout(g,S.u,'user')){UI.flash={t:'Timeout',c:''};UI.gain=null;UI.tickN=1;UI.lvSum=null;g.bmw=0}return done()}
  if(a==='adj'){if(!UI.half)return true;g.adj=g.adj===v?null:LVADJ[v]?v:null;return done()}
  return false}
// timer that hands the game back to the sim after a moment ends (browser only; tests call act('bmgo'))
function lvSched(g){if(typeof document==='undefined'||!document.addEventListener||typeof setTimeout==='undefined')return;clearTimeout(LV.t);
  const tok=g.log[0];LV.t=setTimeout(()=>{if(S&&S.live===g&&g.bmw&&g.log[0]===tok&&!UI.half)act('bmgo')},1150)}

/* ----- markup ----- */
function lvTools(g){const c=g.simc,b=(a,ic,l,k,dis,extra)=>`<button class="btn ${c&&c===k?'lvon':''} ${extra||''}" data-a="${a}" ${dis?'disabled aria-disabled="true"':''}>${ico(ic,18)}${l}</button>`;
  return `<div class="tools lvtools">${b('auto','head',"Coach's pick",'')}${b('drive','ff','Sim drive','drive')}<button class="btn lvbm ${g.bm?'on':''}" data-a="bm" role="switch" aria-checked="${g.bm?'true':'false'}">${ico('bolt',18)}<span>Big moments<small>${g.bm?'On':'Off'}</small></span></button>
  ${b('sim2h','ff','To half','half',g.q>=3||g.ot)}${b('sim4q','ff','To 4th qtr','q4',g.q>=4||g.ot)}${b('fin','end','Sim to end','fin')}</div>`}
function lvBanner(g){if(!g.bm||g.over||UI.half)return '';const k=lvBig(g);if(!k||g.bmw)return '';return `<div class="lvbn" role="status">${ico('bolt',14)}<b>Big moment</b><span>${esc(k)}</span></div>`}
function lvWait(g){if(!g.bmw)return '';lvSched(g);return `<div class="lvw" role="status"><b>Moment over</b><span>Simming to the next big moment…</span><button class="btn" data-a="bmoff">Keep playing</button></div>`}
// clock levers on the play-call screen, shown only when they matter
function lvLevers(g){const u=S.u,uo=g.pos===u,m=g.s[u]-g.s[oth(g,u)],n=(g.tos||{})[u]||0,late=!g.ot&&(g.q===2||g.q===4)&&g.t<=300,cmp=g.cmp?g.cmp[u]:0,out=[];
  if(n>0&&((g.lr>0&&late&&(m<0||(m===0&&g.q===4)||(g.q===2&&uo&&g.ytg<=70)))||cmp<=-25))out.push(`<button class="lvc" data-a="gdto">${gdIco('clock',16)}<span><b>Timeout</b><small>${g.lr>0&&late?'Saves '+gdMMSS(g.lr):'Settle them down'} · ${n} left</small></span></button>`);
  if(uo&&!g.ot&&(g.q===2||g.q===4)&&g.t<=120&&g.down<=3&&g.lr>0&&(m<=0||g.q===2))out.push(`<button class="lvc" data-a="oc" data-v="spike"><span class="lvi">⤓</span><span><b>Spike</b><small>Stop the clock · lose a down</small></span></button>`);
  if(uo&&m>0&&!g.ot&&g.ytg<=97&&((g.q===4&&(g.t<=150||lvCanKill(g,u)))||(g.q===2&&g.t<=45&&g.ytg>50)))out.push(`<button class="lvc kn" data-a="oc" data-v="kneel"><span class="lvi">◣</span><span><b>Kneel</b><small>${lvCanKill(g,u)?'Runs it out':'About 40 seconds off'}</small></span></button>`);
  return out.length?`<div class="lvr">${out.join('')}</div>`:''}
// the try after a touchdown, or the kickoff choice: replaces the play cards for one snap
function lvChoice(g,rat){const u=S.u;
  if(g.pat&&g.pat.o===u){const ch=lvChart(g,u),p2=Math.round(lvTwoPct(u,oth(g,u))*100),like=ch.go?'two':'xp';
    const card=(k,n,sub,col)=>`<button class="call st lvch ${k===like&&!rat?'sg':''}" style="--k:${col}" data-a="oc" data-v="${k}"><span class="ty">${k===like&&!rat?'<span class="cl">Coach likes</span>':''}${k==='two'?'Two-point try':'Kick'}</span><b>${n}</b><span class="h">${sub}</span></button>`;
    return{lab:'Touchdown · the try',body:`<div class="calls lvcs">${ch.must?'':card('xp','Extra point','About 97% · one point','#ffc940')}${card('two','Go for two',`About ${p2}% · two points`,'#ff9f5a')}</div><div class="lvhint">${ico('head',15)}<span><b>Coach's chart:</b> ${esc(rat?'The headset is all static in this noise.':ch.why)}</span></div>`}}
  if(g.kick&&g.kick.k===u){const m=g.s[u]-g.s[oth(g,u)];
    const card=(k,n,sub,col,lk)=>`<button class="call st lvch ${lk&&!rat?'sg':''}" style="--k:${col}" data-a="oc" data-v="${k}"><span class="ty">${lk&&!rat?'<span class="cl">Coach likes</span>':''}Kickoff</span><b>${n}</b><span class="h">${sub}</span></button>`;
    const go=lvCpuOnside(g,u);
    return{lab:'Kickoff · your call',body:`<div class="calls lvcs">${card('kd','Kick it deep','They start at the 25','#ffc940',!go)}${card('onside','Onside kick','About 1 in 8 · they get a short field','#ff6b6b',go)}</div><div class="lvhint">${ico('head',15)}<span><b>Down ${-m}, ${clock(g.t)} left.</b> ${esc(go?'Not enough clock to kick it away: steal a possession.':'Kick it away and trust the defense, you have time.')}</span></div>`}}
  return null}
const lvAb=id=>esc(T(id).ab);
// around the league: a marquee strip over the field between quarters, a grid on the halftime sheet
function lvTicker(g,mode){if(g.over)return '';const gs=lvLeague(g);if(!gs.length)return '';const uq=mode==='grid'?2:g.q===2?1:3,rk=id=>(S.rk[id]||99)<=25?`<i>${S.rk[id]}</i>`:'';
  if(mode==='grid')return `<div class="card lvg"><div class="lab lvgh">Around the league <span>Halftime scores</span></div><div class="lvgs">${gs.slice(0,10).map(x=>{const s=lvLgAt(x,uq),w=s.a>s.h?'a':s.h>s.a?'h':'';return `<div class="lvgc ${x.c?'cf':''}"><div class="${w==='a'?'w':''}">${badge(x.a,18)}<span>${rk(x.a)}${lvAb(x.a)}</span><b>${s.a}</b></div><div class="${w==='h'?'w':''}">${badge(x.h,18)}<span>${rk(x.h)}${lvAb(x.h)}</span><b>${s.h}</b></div><em>${s.lab}${x.c?' · Conf':''}</em></div>`}).join('')}</div></div>`;
  const it=gs.map(x=>{const s=lvLgAt(x,uq);return `<span>${rk(x.a)}${lvAb(x.a)} <b>${s.a}</b> ${rk(x.h)}${lvAb(x.h)} <b>${s.h}</b> <em>${s.lab}</em></span>`}).join('');
  return `<div class="lvt" aria-label="Around the league"><span class="lvtl">${g.q===2?'End of 1st':'End of 3rd'} · Around the league</span><div class="lvtw"><div class="lvtm" style="--n:${gs.length}">${it}${it}</div></div></div>`}
function lvHalf(g){const op=lvAdjOpts(g),cur=g.adj;
  return `<div class="card lvadj"><div class="lab lvah">Halftime adjustment <span>${cur?'Locked in':'Pick one, or stay the course'}</span></div>${op.map(x=>`<button class="lva ${cur===x.k?'on':''}" data-a="adj" data-v="${x.k}" aria-pressed="${cur===x.k?'true':'false'}"><span class="lvas">${x.d?'Defense':'Offense'}</span><b>${esc(x.n)}</b><span class="lvaw">${esc(x.why)}</span><span class="lvat"><span class="lvu">${esc(x.up)}</span><span class="lvd">${esc(x.dn)}</span></span></button>`).join('')}</div>`}
// road rattle: rattled on a loud road trip (with a little hysteresis so it does not flicker)
function lvRattled(g){const u=S.u;if(!g.cmp||g.h===u||!(g.cn>0)||g.over){g.rtl=0;return 0}const c=g.cmp[u];
  if(!g.rtl&&c<=-40)g.rtl=1;else if(g.rtl&&c>-22){g.rtl=0;g.rtlb=1}return g.rtl}
function lvRattleChip(g){if(g.rtl)return `<div class="rtlc" role="status">${gdIco('crowd',15)}<span><b>Rattled</b> · the crowd is drowning out the sideline</span></div>`;
  if(g.rtlb){g.rtlb=0;return `<div class="rtlc ok" role="status">${gdIco('crowd',15)}<span><b>Settled</b> · you can hear the sideline again</span></div>`}return ''}
