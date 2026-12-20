/* ---------- the crowd: home-field noise, a live crowd meter, attendance by game ----------
   In the user's games (home or road, never at a neutral site) crowd noise g.cn comes from an itemized model (crItems):
   the home school's Game-day crowd grade, how full the house is, rivalry intensity (63-rivals.js), a night kickoff,
   the student section (campus life grade), the stakes (both ranked, a top-10 visitor, a conference title race, a home
   playoff game), the weather and, at your place, hype built by wins (S.crowd.hy). League games keep gdNoise as it was.
   Live: g.cn0 is the kickoff noise; the meter g.crd (0-100) rises with the home side's big plays (touchdowns,
   takeaways, sacks, third-down stops, long gains), falls when the visitors make theirs, and drifts back toward the
   kickoff level (higher in a close fourth quarter). g.cn follows the meter, so what the engine already does with
   noise (road false starts, more on third down; hurried road throws, 94-gameday.js gdPre) rises and falls with it, and
   on third and fourth down the home defense gets up to CR3D rating points (flPre wrapper). Shown under the composure
   meter in the game view (flMeter wrapper), with the keys to the game (97h-matchup.js).
   Attendance: bstAttend (37-facilities.js) is wrapped for the user's games: rival games fill more by intensity, a title
   race, hype, rain and cold. The house you drew is stored on the game (gm.att) when it ends, so the season's sellouts
   and the gate (76-school.js 'Gate receipts', which reads bstAttend) count what really came. S.crowd.g lists them.
   State: S.crowd {hy 0-10, g:[{y,l,op,h,n,cap,sell,pk,cn}]} (onUpgrade).
   Public API: crItems(gm,ko), crNoise(gm,ko), crEdge(gm,cn), crForecast(gm), crSeasonCard(), CR3D. */
const CR3D=1,CR_PTS=3.3;
function crItems(gm,ko){const h=gm.h,u=S.u,op=oth(gm,h),L=[],add=(n,v)=>{v=Math.round(v*100)/100;if(v)L.push({n,v})};
  if(ko==null){const m=gdMeta(gm,false);ko=m.ko}const w=gm.wx||gdMeta(gm,false).wx;
  add('Crowd grade '+Math.round(gradeNum(h,'atm')),(gradeNum(h,'atm')-60)/120);
  const a=bstAttend(h,gm),f=a.n/a.cap;add(a.sell?'Sold out':Math.round(f*100)+'% full',(f-.85)*.8);
  if(typeof rxIs==='function'&&rxIs(gm.h,gm.a))add('Rivalry · '+rxLabel(gm.h,gm.a),.14*rxMul(gm.h,gm.a));
  if(ko===2)add('Night game',.1);
  add('Student section',(gradeNum(h,'camp')-60)/250);
  const rh=S.rk[h]||99,ro=S.rk[op]||99;if(rh<=25&&ro<=25)add('Ranked matchup',.08);else if(ro<=10)add('Top-10 visitor',.04);
  if(crRace(gm))add('Title race',.06);if(isPost()&&!gdNeutral(gm))add('Home playoff game',.1);
  if(w&&w.p>=45)add(w.t<=34?'Snow in the forecast':'Rain in the forecast',-.04);else if(w&&w.t<=30)add('Bitter cold',-.02);
  if(h===u&&S.crowd&&S.crowd.hy)add('Hype from wins',S.crowd.hy*.012);
  return L}
function crRace(gm){if(S.ph!=='reg'||S.wk<7||!gm.c||!sameCf(gm.h,gm.a))return false;try{const st=standings(T(gm.h).cf);return st.indexOf(gm.h)<3&&st.indexOf(gm.a)<3}catch(e){return false}}
function crNoise(gm,ko){return +cl(.25+crItems(gm,ko).reduce((s,x)=>s+x.v,0),.1,1).toFixed(2)}
// rough rating-point value of a crowd for the home side (false starts, hurried throws, third downs); measured in test-rivals
const crEdge=(gm,cn)=>Math.round((cn||0)*CR_PTS*10)/10;
const crGdNoise0=gdNoise;
gdNoise=function(gm,h,tier,ko){try{if(S&&gm&&S.u!=null&&hasU(gm)&&!gdNeutral(gm)&&S.T[gm.h]&&S.T[gm.a])return crNoise(gm,ko)}catch(e){}return crGdNoise0(gm,h,tier,ko)};
const crAttend0=bstAttend;
bstAttend=function(id,gm){if(gm&&gm.att&&gm.h===id)return{...gm.att};const a=crAttend0(id,gm);try{if(!gm||!S||!hasU(gm)||gdNeutral(gm)||gm.h!==id)return a;
  let f=a.n/a.cap;if(typeof rxIs==='function'&&rxIs(gm.h,gm.a))f+=gm.rv?.04*(rxMul(gm.h,gm.a)-1):.08*rxMul(gm.h,gm.a);
  if(crRace(gm))f+=.04;if(id===S.u&&S.crowd)f+=.01*S.crowd.hy;const w=gm.wx||gdMeta(gm,false).wx;if(w&&w.p>=45)f-=.04;else if(w&&w.t<=30&&!gm.rv)f-=.03;
  f=cl(f,.3,1);return{cap:a.cap,n:Math.round(a.cap*f/10)*10,sell:f>=1}}catch(e){return a}};
/* ----- the live meter ----- */
function crTick(g,G,tx){if(!(g.cn>0)||g.ot>4)return;if(g.cn0==null){g.cn0=g.cn;g.crd=Math.round(g.cn*100);g.crp=g.crd}
  const h=g.h,o=G.pos,ho=o===h,dso=g.s[o]-G.so,to=/INTERCEPT|picked off|fumbles/.test(tx),y=g.pos===o?G.ytg-g.ytg:0;let d=0;
  if(dso>=6)d+=ho?14:-10;else if(dso===3)d+=ho?4:-3;if(to)d+=ho?-8:15;if(/sacked/.test(tx))d+=ho?-4:8;if(y>=20&&!dso)d+=ho?6:-4;
  if(G.down>=3&&!ho&&!dso&&!to&&!/First down/.test(tx)&&g.pos===o)d+=6;
  const base=g.cn0*100+(g.q>=4&&Math.abs(g.s[g.h]-g.s[g.a])<=8?10:0);g.crd=Math.round(cl(g.crd+d+(base-g.crd)*.08,5,100));if(g.crd>g.crp)g.crp=g.crd;
  g.cn=+cl(g.crd/100,.05,1).toFixed(2)}
const crGdPost0=gdPost;
gdPost=function(g,G,tx,sec,oc){crGdPost0(g,G,tx,sec,oc);try{if(S&&hasU(g)&&PL[oc])crTick(g,G,tx)}catch(e){}};
const crFlPre0=flPre;
flPre=function(g,o,d,oc,G){crFlPre0(g,o,d,oc,G);if(S&&g.cn>0&&g.cn0!=null&&o!==g.h&&g.down>=3&&PL[oc]&&hasU(g))G.e-=CR3D*g.cn/10};
const crMeter0=flMeter;
flMeter=function(g){let h=crMeter0(g);try{if(g.cn>0&&!g.over){const v=g.crd??Math.round(g.cn*100),hm=T(g.h);
  h+=`<div class="momb cr-m" aria-label="Crowd ${v} of 100"><span class="mlab">Crowd</span><div class="mtr"><i style="left:0;width:${v}%;background:${esc(vis(hm))}"></i></div><span class="mwho">${esc(gdNoiseName(g.cn))}</span></div>`}
  if(g.kg&&!g.over)h+=`<div class="kg-s">${g.kg.map(x=>`<span class="${x.met?'on':''}">${x.met?'\u2713 ':''}${esc(x.t)}</span>`).join('')}</div>`}catch(e){}return h};
/* ----- after the game: the house, the hype ----- */
on('userGameDone',(gm,g,won)=>{try{const C=S.crowd;if(!C)return;const u=S.u,op=oth(gm,u);
  if(!gdNeutral(gm)){const a=bstAttend(gm.h,gm);gm.att={cap:a.cap,n:a.n,sell:a.sell};C.g.unshift({y:S.yr,l:gLabel(gm),op,h:gm.h===u?1:0,n:a.n,cap:a.cap,sell:a.sell?1:0,pk:g&&g.crp||0,cn:g&&(g.cn0??g.cn)||0});if(C.g.length>40)C.g.length=40}
  const riv=typeof rxIs==='function'&&rxIs(u,op);C.hy=Math.round(cl(C.hy+(won?(gm.h===u?1:.5)+(riv?1.5:0)+((S.rk[op]||99)<=25?1:0):-1.5),0,10)*10)/10}catch(e){}});
on('newSeason',()=>{if(S.crowd&&S.crowd.ny!==S.yr){S.crowd.ny=S.yr;S.crowd.hy=Math.round(S.crowd.hy*5)/10}});
onUpgrade(s=>{s.crowd??={hy:0,g:[],ny:null}});
/* ----- views (Coach Central > Matchup) ----- */
function crForecast(gm){if(!gm||gdNeutral(gm))return '';const m=gdMeta(gm,true),cn=gdNoise(gm,gm.h,gdTier(gm,m.ko),m.ko),L=crItems(gm,m.ko),a=bstAttend(gm.h,gm),u=S.u,home=gm.h===u;
  return `<h2>${home?'Your crowd':'Their crowd'}</h2><div class="card cr-f"><div class="cr-fh"><div><span class="lab">Noise at kickoff</span><b>${gdNoiseName(cn)} · ${Math.round(cn*100)}</b></div><div style="text-align:right"><span class="lab">${a.sell?'Sellout':'Expected'}</span><b>${a.n.toLocaleString()}</b><small>of ${a.cap.toLocaleString()}</small></div></div>
  <div class="rx-m" style="margin:8px 0"><i style="width:${Math.round(cn*100)}%;background:${esc(vis(T(gm.h)))}"></i></div>
  <div class="cr-it">${L.map(x=>`<span>${esc(x.n)} <b class="${x.v>0?'g':'b'}">${x.v>0?'+':'\u2212'}${Math.round(Math.abs(x.v)*100)}</b></span>`).join('')}</div>
  <p class="mu sm" style="margin:8px 0 0">${home?'Big plays make it louder during the game. A loud house means false starts and hurried throws for them, and your defense is up to +'+CR3D+' on third down.':'A loud road crowd means false starts and hurried throws for you, most of all on third down. Quiet it with big plays.'}</p></div>`}
function crSeasonCard(){const C=S.crowd;if(!C)return '';const L=C.g.filter(x=>x.y===S.yr&&x.h);if(!L.length)return '';const sell=L.filter(x=>x.sell).length,avg=Math.round(L.reduce((s,x)=>s+x.n,0)/L.length),gate=(S.bud&&S.bud.inc&&S.bud.inc.gate)||0;
  return `<details class="aw-det" data-k="crsea"><summary><span class="lab">Home attendance ${S.yr}</span><span class="tag">${sell} of ${L.length} sold out</span></summary><div class="card cr-s">
  <div class="cr-sg"><div><b>${avg.toLocaleString()}</b><small>Average</small></div><div><b>${sell}</b><small>Sellouts</small></div><div><b>${gate}</b><small>Gate money</small></div><div><b>${Math.round(C.hy*10)/10}</b><small>Hype</small></div></div>
  ${L.map(x=>`<div class="cr-row">${badge(x.op,24)}<span class="grow"><b>${esc(T(x.op).ab)}</b><small>${esc(x.l)}</small></span><span>${x.n.toLocaleString()}</span>${x.sell?'<span class="tag epic">Sellout</span>':`<span class="tag">${Math.round(x.n/x.cap*100)}%</span>`}<span class="cr-pk" title="Loudest">${x.pk||'—'}</span></div>`).join('')}</div></details>`}
const CRCSS=`.cr-m .mtr i{border-radius:3px}.kg-s{display:flex;gap:4px;overflow-x:auto;padding:3px 8px;background:#060908;border-bottom:1px solid #000;scrollbar-width:none}
.kg-s span{flex:none;font:700 10px/1 var(--d);text-transform:uppercase;letter-spacing:.06em;padding:3px 6px;border-radius:6px;background:rgba(255,255,255,.08);color:var(--mu2,#9aa)}.kg-s span.on{background:#1f4a32;color:#8ff0b8}
.cr-fh{display:flex;justify-content:space-between;gap:10px}.cr-fh b{display:block;font:800 20px/1.1 var(--d);text-transform:uppercase}.cr-fh small{font-size:12px;color:var(--mu)}
.cr-it{display:flex;flex-wrap:wrap;gap:6px}.cr-it span{font-size:12px;padding:4px 7px;border-radius:8px;background:var(--pn2)}.cr-it b.g{color:var(--win,#5be38f)}.cr-it b.b{color:var(--loss,#ff6b6b)}
.cr-sg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px}.cr-sg>div{display:flex;flex-direction:column;padding:7px 8px;border-radius:10px;background:var(--pn2)}.cr-sg b{font:800 18px/1 var(--d)}.cr-sg small{font-size:11px;color:var(--mu)}
.cr-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--ln);font-size:13px}.cr-row small{display:block;font-size:11px;color:var(--mu)}.cr-pk{min-width:26px;text-align:right;font:800 14px/1 var(--d);color:var(--gold,#ffd65a)}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=CRCSS;document.head.appendChild(st)}
