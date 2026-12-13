/* ---------- game day (workstream E) ----------
   Engine side: kickoff slot + weather + crowd noise + tempo + matchup tendencies + momentum, drives and
   line score. Everything hangs off the live game object `g` and is filled by gdFill(g), so a game object
   from an old save (no weather/momentum/tempo) keeps working.
     gm.ko  0 noon / 1 afternoon / 2 night     (schedule game, user's games only: the hub forecast)
     gm.wx  {t:°F, p:% chance of rain or snow, w:wind mph}
     g.wx   same plus now: 0 dry / 1 rain / 2 downpour / 3 snow (can change every quarter)
     g.tier 0 quick / 1 standard / 2 epic      g.cn crowd noise 0-1 (0 at a neutral site)
     g.tempo 0 huddle / 1 no-huddle / 2 hurry-up (user's offence)   g.fat 0-1 tempo fatigue
     g.mom  -100..100, positive = home team has the momentum
     g.qs   {teamId:[q1,q2,q3,q4,ot]}   g.drv finished drives   g.dr drive in progress
   play(g,oc,dc,opts) calls gdPre (returns the modifiers for this snap, or null after a false start),
   gdClock and gdPost. opts.tempo overrides g.tempo. */
const KO=[['Noon','11:00 AM'],['Afternoon','2:30 PM'],['Night','7:00 PM']];
const TEMPO=[['Huddle','Full clock'],['No-huddle','Quicker snaps'],['Hurry-up','Burn no clock']];
const WXN=['Dry','Rain','Downpour','Snow'];
const TIER=['Quick','Standard','Epic'];
function gdRng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gdH=(a,b)=>gdRng(a*7919+b*104729+17)();
const gdRanked=id=>(S.rk[id]||99)<=25;
const gdPostseason=()=>S.ph!=='reg'&&S.ph!=='off';
const gdNeutral=gm=>!!(gm&&(gm.n||gm.b||gm.neu||gm.cf!=null||gm.po>=3)); // bowls, conference title games, semifinals and the final
const gdBig=gm=>!!gm.rv||(gdRanked(gm.h)&&gdRanked(gm.a))||gdPostseason();
// Kickoff slot and forecast for a scheduled game. Seeded, so the hub shows the same report every time.
function gdMeta(gm,keep){if(gm.wx&&gm.ko!=null)return gm;
  const wk=S.ph==='reg'?S.wk:40+S.ph.length*3+(S.ph.charCodeAt(2)||0),r=gdRng(((S.yr||0)*131+wk)*977+gm.h*61+gm.a*7+11),post=gdPostseason();
  let x=r();const ko=gdBig(gm)?(x<.62?2:x<.9?1:0):(x<.4?0:x<.78?1:2);
  const th=T(gm.h),reg=(th.rg??th.cf??0)%6,f=S.ph==='reg'?cl(S.wk/Math.max(8,S.sch.length-1),0,1):1.05;
  const t=gdNeutral(gm)?Math.round(48+r()*28):Math.min(96,Math.round(80-36*f+[-2,8,-8,-4,-5,4][reg]+(r()-.5)*16+[2,5,-5][ko]));
  let p=r()<.58?Math.round(r()*14):Math.round(15+r()*70);if(reg===4)p=Math.round(p*.6);
  const m={ko,wx:{t,p,w:Math.round(3+r()*r()*26)}};if(keep){gm.ko=m.ko;gm.wx=m.wx}return m}
const gdTier=(gm,ko)=>ko===2||gdBig(gm)?2:ko===0&&!gdRanked(gm.h)&&!gdRanked(gm.a)?0:1;
function gdNoise(gm,h,tier,ko){if(gdNeutral(gm))return 0;return +cl(.3+(T(h).pr-60)/90+(tier===2?.2:0)+(gm&&gm.rv?.1:0)+(ko===2?.1:0),.1,1).toFixed(2)}
// Fill every game-day field a game object may be missing (new games, old live saves).
function gdFill(g,gm){if(g.wx&&g.qs&&g.bx[g.h].pl!=null&&g.tos)return g;
  if(!gm){try{gm=roundGames().find(x=>x.h===g.h&&x.a===g.a&&x.hs==null)}catch(e){}}
  if(!g.wx){const u=gm&&hasU(gm),m=gm?gdMeta(gm,u):{ko:ri(0,2),wx:{t:ri(38,84),p:R()<.6?ri(0,14):ri(15,80),w:ri(3,16)}};
    g.ko=m.ko;g.wx={t:m.wx.t,p:m.wx.p,w:m.wx.w,now:R()<m.wx.p/100*.55?(m.wx.t<=34?3:R()<.3?2:1):0};
    g.tier=gm?gdTier(gm,g.ko):1;g.cn=gdNoise(gm,g.h,g.tier,g.ko);if(gm&&gm.rv)g.rv=1}
  g.mom??=0;g.tempo??=0;g.fat??=0;g.drv??=[];g.dr??=null;
  if(!g.qs){g.qs={[g.h]:[0,0,0,0,0],[g.a]:[0,0,0,0,0]};if(g.s[g.h]||g.s[g.a])g.qsx=1}
  lvFill(g);for(const id of[g.h,g.a]){const b=g.bx[id];b.pl??=0;b.fd??=0;b.d3a??=0;b.d3c??=0;b.top??=0;b.pen??=0}
  return g}
// Matchup tendencies: every team leans run or pass on offence and stops one better than the other.
// The user's lean comes from the real roster; CPU teams get a fixed lean per season. Mean zero.
const gdTC=new Map();
function gdTend(id){const k=id+':'+S.yr+':'+(id===S.u?S.wkey:0);let v=gdTC.get(k);if(v)return v;
  if(id===S.u&&S.ros&&S.ros.length){const eo=p=>typeof effOvr==='function'?effOvr(p):p.o,av=ps=>{let s=0,n=0;for(const p of ps)for(const x of starters(p)){s+=eo(x)||x.o;n++}return n?s/n:70};
    v={ro:cl((av(['RB','OL'])-av(['QB','WR','TE']))/2,-3,3),rd:cl((av(['DL','LB'])-av(['CB','S']))/2,-3,3)}}
  else v={ro:(gdH(id,S.yr)-.5)*6,rd:(gdH(id+977,S.yr)-.5)*6};
  if(gdTC.size>400)gdTC.clear();gdTC.set(k,v);return v}
// ty 'r' or 'p': how much the offence's lean beats the defence's (rating points, about -6..6)
const gdEdge=(o,d,ty)=>{const a=gdTend(o),b=gdTend(d);return ty==='r'?a.ro-b.rd:b.rd-a.ro};
// unit ratings for the coach-vision glance
const gdUnit=(id,k)=>{const t=T(id),x=gdTend(id);return Math.round(k==='ro'?t.off+x.ro:k==='po'?t.off-x.ro:k==='rd'?t.def+x.rd:t.def-x.rd)};
function gdWxFx(g,oc){const w=g.wx,n=w.now||0,P=PL[oc],pass=P&&P.t==='p',X={e:0,c:0,i:0,fum:1,fg:0,pn:0};
  if(n){X.fum=[1,1.5,2.1,1.8][n];X.fg-=[0,.04,.08,.07][n];X.pn-=[0,1,3,3][n];if(pass){X.c-=[0,.03,.06,.05][n];X.i+=[0,.003,.006,.005][n]}if(oc==='pd')X.e-=[0,.5,1,.8][n]}
  if(w.w>=18){X.fg-=.05;X.pn-=2;if(pass)X.c-=oc==='pd'?.04:.015}
  if(w.t<=25)X.fg-=.02;return X}
const gdFgPct=(g,id,dist)=>cl(1.04-(dist-20)*.019+(tK(id)-72)/250+gdWxFx(g,'fg').fg,.05,.985);
function gdPre(g,o,d,oc,opts){if(!g.wx||!g.qs)gdFill(g);const u=S.u,P=PL[oc],G=gdWxFx(g,oc);
  G.q=g.q;G.ot=g.ot;G.pos=o;G.so=g.s[o];G.sd=g.s[d];G.ytg=g.ytg;G.down=g.down;G.dist=g.dist;G.sm=1;G.tempo=0;
  flPre(g,o,d,oc,G); // game management + composure (97-feel.js)
  lvPre(g,o,d,oc,G); // halftime adjustment (94b-levers.js)
  if(!P)return G;
  // crowd noise: the visiting offence hears it
  const road=o!==g.h&&g.cn>0,fs=(road?(.004+.02*g.cn)*(g.down>=3?1.5:1):.003)*flFs(g,o);
  if(R()<fs&&g.ytg<95){g.ytg+=5;g.dist+=5;g.bx[o].pen++;const tx=`False start, ${T(o).ab}.${road&&g.cn>=.55?' The crowd noise got to them.':''} Five-yard penalty.`;lg(g,tx);g.lastTx=tx;if(hasU(g)){flFill(g);flShift(g,o,-5);if(!g.sim&&!g.quiet)lvBmAfter(g)}return null}
  if(road&&P.t==='p')G.c-=.025*g.cn;
  G.e+=gdEdge(o,d,P.t)/10;
  // tempo (user's offence only)
  if(o===u){const tp=opts&&opts.tempo!=null?+opts.tempo:g.quiet?0:g.tempo||0;G.tempo=tp;
    if(tp===2){G.sm=.5;g.fat=Math.min(1,g.fat+.045);if(R()<.09){G.unset=1;G.e+=1.3;G.c+=.05;lg(g,'Hurry-up catches the defense before it is set!')}}
    else if(tp===1){G.sm=.78;g.fat=Math.min(1,g.fat+.015)}else g.fat=Math.max(0,g.fat-.03);
    G.e-=g.fat*1.5;G.fum*=1+g.fat*.5}
  else if(g.fat>0){g.fat=Math.max(0,g.fat-.012);if(d===u)G.e+=g.fat*.3}
  return G}
const gdClock=(sec,G)=>G.sm<1&&sec>12?Math.max(7,Math.round(sec*G.sm)):sec>12?sec+(G.cs||0):sec;
function gdWxTick(g){const w=g.wx,was=w.now;
  if(!was){if(R()<w.p/100*.22)w.now=w.t<=34?3:R()<.3?2:1}
  else if(R()<(w.p<45?.4:.2))w.now=0;else if(was<3&&R()<.3)w.now=was===1?2:1;
  if(w.now!==was)lg(g,was&&!w.now?`The ${was===3?'snow':'rain'} has stopped.`:w.now===3?'Snow is starting to fall.':w.now===2?'The rain is coming down hard now.':was===2?'The rain is easing off.':'Rain is starting to fall.')}
function gdPost(g,G,tx,sec,oc){if(typeof clkMul==='function')sec=Math.round(sec*clkMul(g));if(!g.quiet||hasU(g))lvPost(g,G,tx,sec,oc);const o=G.pos,d=oth(g,o),b=g.bx[o],dso=g.s[o]-G.so,dsd=g.s[d]-G.sd,P=PL[oc],qi=G.ot?4:G.q-1;
  if(dso)g.qs[o][qi]+=dso;if(dsd)g.qs[d][qi]+=dsd;
  b.top+=sec;const fd=tx.indexOf('First down')>=0;
  if(P){b.pl++;if(fd||(dso>=6&&G.ytg>10))b.fd++;if(G.down===3){b.d3a++;if(fd||dso>=6)b.d3c++}}
  if(g.q!==G.q&&!g.ot&&!g.over)gdWxTick(g);
  if(g.quiet&&!hasU(g))return;
  const to=/INTERCEPT|picked off|fumbles/.test(tx),downs=tx.indexOf('Turnover on downs')>=0,sack=tx.indexOf('sacked')>=0,half=G.q===2&&g.q===3,gained=g.pos===o&&!dso&&!dsd?G.ytg-g.ytg:dso>=6?G.ytg:0;
  flPost(g,G,{dso,dsd,to,downs,sack,gained,fd,tx,oc}); // composure swings; g.mom mirrors it (97-feel.js)
  if(g.quiet)return;
  // drives
  let dr=g.dr;if(!dr||dr.o!==o)dr=g.dr={o,y0:G.ytg,n:0,yd:0,t:0,q:G.ot?5:G.q};
  if(P)dr.n++;dr.t+=sec;if(P&&!to)dr.yd+=gained;
  const end=g.pos!==o||dso||dsd||g.over||half;
  if(end){dr.r=dso>=6?'Touchdown':dso===3?'Field goal':dsd===2?'Safety':dsd>=6?'Pick six':/INTERCEPT|picked off/.test(tx)?'Interception':/fumbles/.test(tx)?'Fumble':downs?'Downs':oc==='punt'?'Punt':/no good/.test(tx)?'Missed FG':half?'End of half':'End of game';dr.pts=dso;
    g.drv.push(dr);if(g.drv.length>44)g.drv.shift();g.dr=null;g.drN=(g.drN||0)+1}}
onUpgrade(S=>{S.opt??={};S.opt.skipIntro??=0;S.opt.skipShow??=0;if(S.live&&S.live.bx&&S.live.s)gdFill(S.live)});
