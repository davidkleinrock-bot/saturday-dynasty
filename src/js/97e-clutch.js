/* ---------- clutch drives: "Take the call" (gameday-legacy) ----------
   In a one-score fourth quarter (8:00 or less) or a final-two-minutes comeback (down 16 or less), when you have the
   ball, the game offers you the call for that drive. Take it and every snap shows three suggested plays built from
   the down, distance, clock and score, your game plan (the weekly identity, or gpLean(g) if a game-plan feature
   provides one) and the matchups on the field ("Deep shot to WR1 Name (94) v CB (71)"). The engine still settles each
   snap: a pass option only points the throw at that receiver (g.tgt, read once by play() through clTgt).
   Ignore the banner, or tap "Let it play", and the drive plays exactly as before.
   State on the live game: g.cl {d: drive number (g.drN) it belongs to, st 'offer'|'on'|'off', n snaps called, k offers}.
   Public API: clEligible(g), clState(g), clOpts(g), clTgt(g,ro,rd), clBanner(g), clCalls(g), clAct(a,v). */
const CL_SLOT=['WR1','WR2','WR3','TE','RB'];
function clEligible(g){if(!S||!g||g.over||g.ot||g.lk||g.quiet||!hasU(g)||g.pos!==S.u||g.q!==4)return false;const d=g.s[S.u]-g.s[oth(g,S.u)];
  return (Math.abs(d)<=8&&g.t<=480)||(g.t<=120&&d<0&&d>=-16)}
function clState(g){const d=g.drN||0,c=g.cl;if(c&&c.d===d)return c;if(!clEligible(g))return null;g.cl={d,st:'offer',n:0,k:((c&&c.k)||0)+1};return g.cl}
const clOn=g=>{const c=clState(g);return !!c&&c.st==='on'&&g.pos===S.u&&!g.over&&!g.lk};
function clTgt(g,ro,rd){const i=g.tgt;g.tgt=null;if(!(i>=0&&i<5))return null;const P=[ro.WR[0],ro.WR[1],ro.WR[2],ro.TE,ro.RB[0]];return{x:P[i],c:rd.D[RT_COV[i]]}}
const clLast=n=>String(n||'').split(' ').slice(-1)[0];
function clLean(g){try{if(typeof gpLean==='function'){const v=gpLean(g);if(v)return v}}catch(e){}const id=S.idn&&S.idn.until>S.wk&&S.ph==='reg'?S.idn.k:null;return id==='run'||id==='pass'?id:null}
// Three suggestions for this snap: [{oc,tg,t,s,why,sc}], best first. Deterministic for a given game state.
function clOpts(g){const u=S.u,op=oth(g,u),ro=roster(g,u),rd=roster(g,op),d=g.s[u]-g.s[op],late=g.t<=120,trail=d<0,lead=d>0,ytg=g.ytg,dist=g.dist,lean=clLean(g),w=g.wx||{},wet=(w.now||0)>0,windy=(w.w||0)>=18,C=[];
  const sit=t=>{let s=0;if(t==='r'){if(dist<=2)s+=6;if(dist>=8)s-=5;if(lead)s+=7;if(trail&&late)s-=9;if(lean==='run')s+=3;if(w.now===3)s+=2}else{if(dist>=8)s+=4;if(trail&&late)s+=6;if(lead)s-=4;if(lean==='pass')s+=3}return s};
  const why=[];if(lead)why.push('protect the lead');if(trail&&late)why.push('beat the clock');
  for(const [oc,nm,rb] of [['ri','Power run',ro.RB[0]],['ro','Outside run',ro.RB[0]]]){const e=(rb.r-rd.pr)+(ro.ol-rd.pr)*.7+(oc==='ro'?(rb.r>=85?3:-1):0);
    C.push({oc,tg:null,t:`${nm} · ${clLast(rb.n)} (${rb.r})`,s:`RB ${rb.r} · OL ${ro.ol} v front ${rd.pr}`,why:dist<=2?'short yardage':lead?'keep the clock running':lean==='run'?'your game plan: run':'lean on the line',sc:sit('r')+e*.5+(oc==='ri'&&dist<=2?2:0)})}
  const T5=[ro.WR[0],ro.WR[1],ro.WR[2],ro.TE,ro.RB[0]];
  for(let i=0;i<4;i++){const x=T5[i],c=rd.D[RT_COV[i]],e=(x.r-c.r)+(ro.QB.r-rd.cv)*.5;
    C.push({oc:'ps',tg:i,t:`Quick throw to ${CL_SLOT[i]} ${clLast(x.n)} (${x.r})`,s:`v ${clLast(c.n)} (${c.r}) · QB ${ro.QB.r}`,why:trail&&late?'out of bounds, stop the clock':dist>=6?'move the sticks':'safe completion',sc:sit('p')+e*.6+(trail&&late?2:0)})
    if(i<3&&ytg>=25){const pe=(x.r-c.r)+(ro.QB.r-rd.cv)*1.5-(wet?8:0)-(windy?6:0);
      C.push({oc:'pd',tg:i,t:`Deep shot to ${CL_SLOT[i]} ${clLast(x.n)} (${x.r})`,s:`v ${clLast(c.n)} (${c.r}) · QB ${ro.QB.r} v coverage ${rd.cv}`,why:wet?'risky on a wet ball':windy?'risky in this wind':trail&&late&&ytg>40?'you need chunks':'take the top off',sc:sit('p')-3+pe*.5+(trail&&late&&ytg>40?6:0)+(lead?-6:0)})}
    if(i===0||i===3){const pe=(x.r-c.r)+(ro.QB.r-rd.cv)*.8;C.push({oc:'pa',tg:i,t:`Play action to ${CL_SLOT[i]} ${clLast(x.n)} (${x.r})`,s:`v ${clLast(c.n)} (${c.r}) · fake to ${clLast(ro.RB[0].n)}`,why:ytg<=20?'red zone shot':'sell the run, then throw',sc:sit('p')-1+pe*.5+(ytg<=20?3:0)+(dist<=3?2:0)})}}
  const pick=(f)=>C.filter(f).sort((a,b)=>b.sc-a.sc)[0];
  let out=[pick(x=>x.oc==='ri'||x.oc==='ro'),pick(x=>x.oc==='ps'),pick(x=>x.oc==='pd'||x.oc==='pa')].filter(Boolean);
  if(g.down===4){const fgd=ytg+17,need=trail?-d:0,fg=fgd<=55?{oc:'fg',tg:null,t:`Field goal · ${fgd} yards`,s:`${Math.round(gdFgPct(g,u,fgd)*100)}% from here`,why:need<=3?(need?'ties or wins it':'stretch the lead'):'only cuts it',sc:(need<=3&&fgd<=50?12:-4)+(lead?8:0)}:null;
    const pn=!(trail&&late)&&ytg>45?{oc:'punt',tg:null,t:'Punt',s:'Flip the field',why:'make them drive it',sc:lead?6:dist>3?2:-6}:null;
    for(const k of [fg,pn])if(k){out.push(k)}out.sort((a,b)=>b.sc-a.sc);out=out.slice(0,3)}
  return out.sort((a,b)=>b.sc-a.sc).map(x=>({...x,sc:Math.round(x.sc*10)/10}))}
/* ----- view (gdGameView, 94-gameday-ui.js) ----- */
function clBanner(g){try{if(g.pos!==S.u)return '';const c=clState(g);if(!c||c.st==='off')return '';const u=S.u,d=g.s[u]-g.s[oth(g,u)],sc=d>0?'up '+d:d<0?'down '+(-d):'tied';
  if(c.st==='offer')return `<div class="cl-ban"><div class="cl-tx"><b>${ico('bolt',16)} Clutch drive</b><span>${esc(sc)}, ${clock(g.t)} left. Call every snap from three plays built on the matchups?</span></div><div class="cl-bt"><button class="btn pri" data-a="clt">Take the call</button><button class="btn" data-a="clx">Let it play</button></div></div>`;
  return `<div class="cl-ban on"><div class="cl-tx"><b>${ico('bolt',16)} Your call · snap ${c.n+1}</b><span>${esc(sc)} · ${clock(g.t)} left${g.wx&&g.wx.now?' · '+WXN[g.wx.now].toLowerCase():''}</span></div><div class="cl-bt"><button class="btn" data-a="clx">Hand it back</button></div></div>`}catch(e){return ''}}
function clCalls(g){try{if(!clOn(g)||UI.clAll)return '';const O=clOpts(g);if(!O.length)return '';const col={ri:'#5be38f',ro:'#5be38f',ps:'#6cc6ff',pd:'#6cc6ff',pa:'#c58bff',fg:'#ffc940',punt:'#ffc940'},ty={ri:'Run',ro:'Run',ps:'Pass',pd:'Deep',pa:'Play action',fg:'Kick',punt:'Kick'};
  return O.map((x,i)=>`<button class="call cl-call ${i===0?'sg':''}" style="--k:${col[x.oc]}" data-a="clp" data-v="${i}"><span class="ty">${ty[x.oc]}</span>${i===0?'<span class="cl">Best look</span>':''}<b>${esc(x.t)}</b><span class="rtmx">${esc(x.s)}</span><span class="h">${esc(x.why)}</span></button>`).join('')+`<button class="call cl-more" data-a="clall"><span class="ty">Playbook</span><b>All plays</b><span class="h">The full card</span></button>`}catch(e){return ''}}
function clAct(a,v){if(!S||!S.live)return false;const g=S.live;
  if(a==='clt'){const c=clState(g);if(c){c.st='on';UI.clAll=0}save();render();return true}
  if(a==='clx'){const c=clState(g);if(c)c.st='off';UI.clAll=0;save();render();return true}
  if(a==='clall'){UI.clAll=1;render();return true}
  if(a==='clp'){if(!clOn(g))return true;const o=clOpts(g)[+v|0];if(!o)return true;const c=g.cl;c.n++;g.tgt=o.tg;UI.clAll=0;try{act('oc',o.oc)}finally{g.tgt=null}
    const n=clState(g);if(!n||n!==c){}return true}
  if(a==='oc'||a==='dc')UI.clAll=0;
  return false}
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.cl-ban{margin:8px 0;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,rgba(255,201,64,.22),rgba(255,201,64,.06));border:1px solid rgba(255,201,64,.55);display:flex;flex-direction:column;gap:8px}
.cl-ban.on{flex-direction:row;align-items:center}.cl-ban.on .cl-tx{flex:1}
.cl-tx{display:flex;flex-direction:column;gap:3px}.cl-tx b{display:flex;align-items:center;gap:6px;font:800 16px/1.1 var(--d);text-transform:uppercase;color:#ffc940}.cl-tx span{font-size:13px;color:var(--mu,#aab)}
.cl-bt{display:flex;gap:8px}.cl-bt .btn{flex:1;min-height:44px}.cl-ban.on .cl-bt .btn{flex:none;padding:0 14px}
.cl-call b{font-size:15px;line-height:1.15}.cl-call .rtmx{color:var(--tx,#e8efe9);opacity:.85;white-space:normal}
.cl-more{grid-column:1/-1;min-height:52px!important;padding-top:8px!important;justify-content:center}.cl-more .ty{position:static!important;margin-bottom:2px!important}`;document.head.appendChild(st)}
// test hook for the gameday-legacy features (tools/test-gameday-legacy.mjs); kept apart from __T to keep merges simple
if(typeof globalThis!=='undefined')globalThis.__GL={rwInfo,rwSync,rwHeld,rwHub,rwIntro,rwGame,RW_REC,RW_LOSS,RW_EDGE,NIGHT_EDGE,NIGHT_VIS,clEligible,clState,clOpts,clBanner,clCalls,
  gdNightPick,glHub,wxBooth,BTH,gdWxFx:(g,oc)=>gdWxFx(g,oc),WX_SNOW,FAC,facLv,facCost,facBuy,facInj,facRec,facPx,bstEarn,bstAttend,troShelves,troItem,troCount,trophySeg,boostSeg,troSheet,
  lgcAdd,lgcSpawn,lgcLine,lgcBackfill,LGC_PULL,rMult:p=>rMult(p),coachBonus:k=>coachBonus(k),gameEdge:(g,o,d,oc)=>gameEdge(g,o,d,oc),gradeNum,prepWeek,gameWear:g=>gameWear(g),treg,roster,prospectSheet,gdGameView,gdIntro,progHome,roundGames};
