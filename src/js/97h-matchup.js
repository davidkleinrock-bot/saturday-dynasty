/* ---------- the matchup: unit edges, scouting, keys to the game, game-day factors, win probability ----------
   Coach Central > Matchup (UI.hk='mu') is the pregame screen for this week's game:
     Win probability   from the team ratings plus every game-day edge below (mxWP; logistic, scale MX_S measured by
                       tools/test-rivals.mjs against seeded sims of the same engine).
     Unit vs unit      QB vs secondary, receivers vs corners, run game vs front, protection vs pass rush, both ways, and
                       the kicking game. These are the numbers the play engine settles every snap with (31-ratings.js
                       roster(): r, ol, pr, cv), so nothing is added for them; the screen only shows them.
     Scouting report   the opposing head coach (71-carousel.js S.cc2.hc) and his archetype, read off his play-calling
                       (97e-gameplan.js gpStyle) and how much he adapts (his reputation). Adapting is real: at the half and
                       at the start of the fourth his defense leans toward whatever your offense is beating him with, and
                       his offense away from what your defense is stopping (gpDef / gpCall wrappers, your games only).
     Keys to the game  three goals that can be reached during the game (run or pass yards, takeaways or sacks, third
                       downs). Each one met is +KG_EDGE rating points on every snap for the rest of the game (GLE) and
                       KG_XP coach XP at the final whistle (+KG_XP more for all three).
     Game-day factors  every edge itemized in rating points per snap for your side: home field (the engine's own
                       +/-0.15 per snap), crowd (97i-crowd.js), rivalry focus (scaled by intensity), under the lights,
                       stadium, travel (regions apart), rest (off a bye), and coach, staff and difficulty (the rest of
                       gameEdge). Travel and rest are new edges (GLE), computed once at kickoff (g.mxf).
   Rivalry games: every rival (63-rivals.js) marks the live game g.rv, so rivalry focus, the coach's rivalry ability,
   the hype card and the entrance banner work for all of them; intensity scales the focus (rxMul).
   State: S.mx {res: last game's keys {y,op,n,m,xp}, n games, m keys met} (onUpgrade). Live: g.kg [{k,t,v,met}], g.mxf, g.mad.
   Public API: mxUnits(op), mxGoals(op), mxFactors(gm), mxWP(gm), mxArch(id), muView(), muHubRow(), KG_EDGE, KG_XP. */
const KG_EDGE=.6,KG_XP=12,MX_S=9.5,MX_B=6; // MX_B: what your own roster adds beyond the team ratings (player matchups, depth), measured
const MX_REG=[[8,6],[7,2],[6,6],[4,4],[2,5],[0,5]]; // rough map of the recruiting regions for travel
function mxTravel(gm,id){if(!gm||gdNeutral(gm)||gm.h===id)return 0;const a=MX_REG[treg(T(gm.h))%6]||[4,4],b=MX_REG[treg(T(id))%6]||[4,4],d=Math.hypot(a[0]-b[0],a[1]-b[1]);return Math.round(Math.min(1.2,d*.15)*10)/10}
function mxRest(id){if(!S||S.ph!=='reg'||S.wk<2)return 0;const w=S.sch[S.wk-1];return w&&!w.some(g=>g.h===id||g.a===id)?.6:0}
// edges for the user's side in rating points per snap (positive helps the user)
function mxFx(gm){const u=S.u,op=oth(gm,u);return{tu:-mxTravel(gm,u),to:-mxTravel(gm,op),ru:mxRest(u),ro:mxRest(op)}}

/* ----- unit vs unit (the engine's own numbers) ----- */
function mxUnits(op){const us=gpUs(),th=gpThem(op),avg=a=>Math.round(a.reduce((s,x)=>s+(x.r??70),0)/a.length);
  const row=(k,n,a,b,h)=>({k,n,a,b,d:a-b,h});
  return{us,th,o:[row('qb','QB vs their secondary',us.QB.r,th.cv,'Completions, picks, deep balls'),row('wr','Receivers vs their corners',avg(us.WR),avg(th.D.slice(0,2)),'Separation, catches, yards after'),
      row('run','Run game vs their front',Math.round((us.RB[0].r+us.ol)/2),th.pr,'Yards per carry, broken tackles'),row('pb','Your line vs their pass rush',us.ol,th.pr,'Sacks and time to throw')],
    d:[row('qb','Their QB vs your secondary',th.QB.r,us.cv,'Their completions and picks'),row('wr','Their receivers vs your corners',avg(th.WR),avg(us.D.slice(0,2)),'Their big plays'),
      row('run','Their run game vs your front',Math.round((th.RB[0].r+th.ol)/2),us.pr,'Their yards per carry'),row('pb','Your pass rush vs their line',us.pr,th.ol,'Your sacks')],
    st:[row('k','Your kicker vs theirs',S.ur.k??72,tK(op),'Field goal range and odds'),row('p','Your punter vs theirs',S.ur.p??72,72,'Field position')]}}

/* ----- the opposing coach ----- */
const MX_AO={air:['Air Raid','Spreads it out and takes deep shots'],grd:['Ground and Pound','Runs first, second and often third'],bal:['Pro Style','Balanced, picks his spots'],ctl:['Ball Control','Short throws and runs, keeps the chains moving']};
const MX_AD={blz:['Blitz-heavy','Sends extra rushers, gives up big plays'],bnd:['Bend, Don\u2019t Break','Sits back in coverage, makes you drive'],mix:['Multiple','Mixes fronts and pressure']};
function mxArch(id){const s=gpStyle(id),h=S.cc2&&S.cc2.hc&&S.cc2.hc[id],rep=h?h.rep:cl(30+T(id).pr*.5,20,90);
  const o=s.deep>=1.12?'air':s.run>=1.08?'grd':s.run<=.94&&s.deep<=.95?'ctl':'bal',d=s.blz>=1.12?'blz':s.blz<=.88?'bnd':'mix',ad=cl((rep-25)/60,.15,.95);
  return{n:h?h.n:'',rep,o,d,on:MX_AO[o],dn:MX_AD[d],ad,adl:ad>=.66?'Adapts fast':ad>=.4?'Adjusts at the half':'Sticks to his plan'}}
// what the user's offense is doing to him, and what his offense is doing against the user, by run and pass
function mxTrack(g,G,oc,tx){const P=PL[oc];if(!P||!G)return;const o=G.pos,y=g.pos===o?G.ytg-g.ytg:0,T0=g.mxt||(g.mxt={u:{r:[0,0],p:[0,0]},o:{r:[0,0],p:[0,0]}}),s=T0[o===S.u?'u':'o'][P.t==='r'?'r':'p'];
  s[0]++;s[1]+=/TOUCHDOWN/.test(tx)?Math.max(y,G.ytg):/INTERCEPT|picked off|fumbles/.test(tx)?-10:y}
function mxAdapt(g){if(!g.mxt||g.over)return;const op=oth(g,S.u),A=mxArch(op),u=g.mxt.u,o=g.mxt.o,ypc=u.r[0]>=6?u.r[1]/u.r[0]:0,ypa=u.p[0]>=6?u.p[1]/u.p[0]:0;
  let d=null;if(ypc>=4.8&&ypc*1.5>=ypa)d='run';else if(ypa>=7.2)d='pass';
  const oypc=o.r[0]>=6?o.r[1]/o.r[0]:9,oypa=o.p[0]>=6?o.p[1]/o.p[0]:9;let f=null;if(oypc<3.3&&oypa>=5)f='pass';else if(oypa<4.5&&oypc>=4)f='run';
  g.mad={d,f,v:A.ad,q:g.q};const ab=esc(T(op).ab);
  if(d||f)lg(g,`${ab} adjust: ${d?`their defense ${d==='run'?'loads the box against your run':'drops more men into coverage'}`:''}${d&&f?', and ':''}${f?`their offense ${f==='pass'?'goes to the air':'leans on the run'}`:''}.`)}
const mxGpCall0=gpCall;
gpCall=function(g,w){w=mxGpCall0(g,w);const m=g&&g.mad;if(m&&m.f&&S&&hasU(g)&&g.pos!==S.u){const k=1+.45*m.v;if(m.f==='pass'){w[2]*=k;w[3]*=k;w[4]*=k}else{w[0]*=k;w[1]*=k}}return w};
const mxGpDef0=gpDef;
gpDef=function(g,w){w=mxGpDef0(g,w);const m=g&&g.mad;if(m&&m.d&&S&&hasU(g)&&g.pos===S.u){const k=1+.6*m.v;if(m.d==='run')w[0]*=k;else w[3]*=k}return w};

/* ----- keys to the game ----- */
const KG={ry:{n:v=>`Run for ${v} yards`,s:'o',f:(g,u,op)=>g.bx[u].ry},py:{n:v=>`Throw for ${v} yards`,s:'o',f:(g,u,op)=>g.bx[u].py},
  tk:{n:v=>`Force ${v} takeaways`,s:'d',f:(g,u,op)=>g.bx[op].to},sk:{n:v=>`Get ${v} sacks`,s:'d',f:(g,u,op)=>g.bx[op].sk||0},
  d3:{n:v=>`Convert ${v} third downs`,s:'o',f:(g,u,op)=>g.bx[u].d3c||0}};
const r5=v=>Math.round(v/5)*5;
function mxGoals(op){const U=mxUnits(op),o=U.o,d=U.d,run=o[2].d,pass=(o[0].d+o[1].d)/2,K=[];
  K.push(run>=pass?{k:'ry',v:cl(r5(135+run*3),100,190),why:`Your run game ${o[2].a} against a front of ${o[2].b}`}:{k:'py',v:cl(r5(295+pass*3),240,360),why:`Your passing game against a secondary of ${U.th.cv}`});
  const pr=d[3].d;K.push(pr>=2?{k:'sk',v:pr>=8?4:3,why:`Your rush ${d[3].a} against their line ${d[3].b}`}:{k:'tk',v:d[0].d<=-6?3:2,why:`Their QB ${d[0].a} against your secondary ${d[0].b}`});
  K.push({k:'d3',v:o[3].d>=4?6:5,why:`Stay on schedule: your line ${o[3].a} against their rush ${o[3].b}`});
  return K.map(x=>({...x,t:KG[x.k].n(x.v)}))}
function mxKeysCheck(g){if(!g.kg||!S)return;const u=S.u,op=oth(g,u);for(const x of g.kg){if(x.met)continue;const v=KG[x.k]?KG[x.k].f(g,u,op):0;if(v>=x.v){x.met=1;x.q=g.ot?'OT':'Q'+g.q;if(!g.quiet)lg(g,`Key to the game met: ${x.t}. ${esc(T(u).ab)} gain an edge.`)}}}
// the week's keys are fixed once shown (or at kickoff), so the screen and the game agree
function mxGoalsWk(op){const k=gpKey(op),M=S.mx;if(M&&M.gk&&M.gk.id===k)return M.gk.k;const K=mxGoals(op);if(M)M.gk={id:k,k:K};return K}
const mxKeysMet=g=>g&&g.kg?g.kg.filter(x=>x.met).length:0;

/* ----- engine hooks: live game set-up, per-snap tracking, edges ----- */
const mxNewGame0=newGame;
newGame=function(h,a,quiet){const g=mxNewGame0(h,a,quiet);try{if(S&&S.u!=null&&(h===S.u||a===S.u)){const op=h===S.u?a:h;
  if(typeof rxIs==='function'&&rxIs(h,a))g.rv=1;
  const gm=S.ph!=='off'&&uGame();if(gm&&gm.h===h&&gm.a===a){g.mxf=mxFx(gm);g.kg=mxGoalsWk(op).map(x=>({k:x.k,v:x.v,t:x.t,met:0}))}}}catch(e){}return g};
const mxGdPost0=gdPost;
gdPost=function(g,G,tx,sec,oc){mxGdPost0(g,G,tx,sec,oc);if(!S||!hasU(g))return;try{mxTrack(g,G,oc,tx);if(g.kg)mxKeysCheck(g);
  if(g.q!==G.q&&(g.q===3||g.q===4)&&!g.ot)mxAdapt(g)}catch(e){}};
GLE.push((g,o)=>{if(!g.rv||!S.T[g.a]||typeof rxIs!=='function'||!rxIs(g.h,g.a))return 0;return (o===S.u?1:-1)*(rxMul(g.h,g.a)-1)*RW_EDGE}); // rivalry focus grows with intensity
GLE.push((g,o)=>{const f=g.mxf;if(!f)return 0;return (o===S.u?1:-1)*((f.tu-f.to)+(f.ru-f.ro))});                            // travel and rest
GLE.push((g,o)=>{const n=mxKeysMet(g);return n?(o===S.u?1:-1)*KG_EDGE*n:0});                                               // keys to the game met
on('userGameDone',(gm,g)=>{try{if(!S.mx||!g||!g.kg)return;const m=mxKeysMet(g),xp=m*KG_XP+(m===g.kg.length?KG_XP:0);if(xp)addXP(xp,`Keys to the game (${m} of ${g.kg.length})`);
  S.mx.res={y:S.yr,op:oth(gm,S.u),k:g.kg.map(x=>({t:x.t,met:x.met?1:0,q:x.q||''})),m,xp};S.mx.n++;S.mx.m+=m;if(S.lastRes)S.lastRes.kg=m}catch(e){}});
onUpgrade(s=>{s.mx??={res:null,n:0,m:0};s.mx.gk??=null});

/* ----- every edge, itemized (rating points per snap for the user's side) ----- */
function mxMock(gm){const u=S.u,m=gdMeta(gm,false),tier=gdTier(gm,m.ko),cn=gdNoise(gm,gm.h,tier,m.ko);
  return{h:gm.h,a:gm.a,q:1,t:900,ot:0,s:{[gm.h]:0,[gm.a]:0},cn,ko:m.ko,tier,wx:{...m.wx,now:0},rv:gm.rv||(typeof rxIs==='function'&&rxIs(gm.h,gm.a))?1:0,mxf:mxFx(gm),kg:null,bx:{[gm.h]:{},[gm.a]:{}},nm:{},ps:{},cmp:{[gm.h]:0,[gm.a]:0}}}
function mxFactors(gm){const u=S.u,op=oth(gm,u),g=mxMock(gm),F=[],r1=v=>Math.round(v*10)/10,home=!gdNeutral(gm),uh=home&&gm.h===u;
  const eo=gameEdge(g,u,op,'ps')*10,ed=-gameEdge(g,op,u,'ps')*10,tot=(eo+ed)/2;let known=0;const add=(k,n,v,s)=>{F.push({k,n,v:r1(v),s});known+=v};
  F.push({k:'home',n:home?(uh?'Home field':'Road game'):'Neutral site',v:home?(uh?1.5:-1.5):0,s:home?'Built into every snap: the home side plays 1.5 points up':'Nobody has the house'});
  const cr=typeof crEdge==='function'?crEdge(gm,g.cn):0;if(home)F.push({k:'crowd',n:`Crowd · ${gdNoiseName(g.cn)}`,v:r1(uh?cr:-cr),s:uh?'False starts and hurried throws for them, louder on third down':'False starts and silent counts for you on the road'});
  if(g.rv){const m=rxMul(gm.h,gm.a)||1;add('riv',`Rivalry focus · ${typeof rxLabel==='function'?rxLabel(gm.h,gm.a):''}`,RW_EDGE*m,`Intensity ${rxInt(gm.h,gm.a)||'—'}: the bigger the hate, the sharper your side`)}
  if(g.ko===2&&g.tier===2&&g.cn>0)add('night','Under the lights',gm.h===u?NIGHT_EDGE:-NIGHT_EDGE,gm.h===u?'A big home night game':'Their big home night game');
  if(uh&&g.cn>0&&facLv('st'))add('stad','Your stadium',.3*facLv('st'),`Stadium level ${facLv('st')}`);
  const f=g.mxf;if(f.tu||f.to)add('trav','Travel',f.tu-f.to,f.tu?`${Math.abs(f.tu)} for your trip from the ${REG[treg(T(u))%6]}`:`They travel from the ${REG[treg(T(op))%6]}`);
  if(f.ru||f.ro)add('rest','Rest',f.ru-f.ro,f.ru&&f.ro?'Both off a bye':f.ru?'You are coming off a bye':'They are coming off a bye');
  const rest=tot-known;if(Math.abs(rest)>=.05)F.push({k:'coach',n:'Coach, staff and difficulty',v:r1(rest),s:'Your abilities, coordinators, position coaches and the difficulty setting'});
  const w=g.wx;F.push({k:'wx',n:'Weather',v:0,s:w.p>=45?(w.t<=34?`${w.t}\u00b0, snow likely: slower game, slick ball (both sides)`:`${w.t}\u00b0, rain likely: fumbles up, deep balls down (both sides)`):w.w>=18?`${w.t}\u00b0, windy: deep balls and kicks suffer (both sides)`:`${w.t}\u00b0, ${g.ko===2?'night':g.ko===1?'afternoon':'midday'} kickoff, fair`});
  const sum=F.reduce((s,x)=>s+x.v,0);return{F,sum:r1(sum),g}}
// win probability: team ratings (both units) plus twice the per-snap edge (it helps your offense and your defense)
function mxWP(gm){const u=S.u,op=oth(gm,u),X=mxFactors(gm),A=T(u),B=T(op),N=(A.off+A.def)-(B.off+B.def)+2*X.sum,p=1/(1+Math.exp(-(N+MX_B)/MX_S));return{p,N:Math.round(N*10)/10,X,spread:Math.round((N+MX_B)*.55*2)/2}}

/* ----- views ----- */
function muHubRow(){const gm=uGame();if(!gm||S.ph==='off')return null;let p=null;try{p=mxWP(gm).p}catch(e){}
  return{v:'home:mu',ic:'eye',n:'Matchup',s:`Unit edges, scouting, keys to the game${p!=null?` · win chance ${Math.round(p*100)}%`:''}`,tag:p!=null?Math.round(p*100)+'%':'',tt:p!=null&&p>=.5?'':'y'}}
const mxSg=v=>(v>0?'+':v<0?'\u2212':'')+Math.abs(v);
function muBar(x,us){const d=cl(x.d,-15,15),w=Math.abs(d)/15*50,good=us?d>0:d<0;
  return `<div class="mu-r"><div class="mu-rt"><b>${esc(x.n)}</b><span class="${x.d===0?'':good?'g':'b'}">${x.d===0?'Even':(good?'Edge you ':'Edge them ')+Math.abs(x.d)}</span></div>
  <div class="mu-rb"><span>${x.a}</span><div class="mu-bt"><i class="${good?'g':'b'}" style="${d>=0?'right:50%':'left:50%'};width:${w.toFixed(0)}%"></i><em></em></div><span>${x.b}</span></div><small>${esc(x.h)}</small></div>`}
function muView(){const gm=uGame();if(!gm||S.ph==='off')return `<div class="card empty"><p class="mu" style="margin:0">No game this week.</p></div>${typeof crSeasonCard==='function'?crSeasonCard():''}`;
  const u=S.u,op=oth(gm,u),rc=recs();let W,U,K,A;try{W=mxWP(gm);U=mxUnits(op);K=mxGoalsWk(op);A=mxArch(op)}catch(e){if(typeof console!=='undefined')console.error('matchup',e);return ''}
  const pc=Math.round(W.p*100),fav=W.spread>0?u:op,te=gpTend(op),where=gdNeutral(gm)?'Neutral site':gm.h===u?'Home':'Road';
  const keyPl=(R,them)=>{const L=[['QB',R.QB],['RB',R.RB[0]],...R.WR.map(x=>['WR',x]),['TE',R.TE],...(R.PR||[]).slice(0,2).map(x=>['Edge',x]),['CB',R.D[0]],['CB',R.D[1]],['S',R.D[2]],['LB',R.D[3]]];
    return L.filter(x=>x[1]).sort((a,b)=>(b[1].r??0)-(a[1].r??0)).slice(0,3).map(([p,x])=>`<div class="mu-kp"><span class="lab">${p}</span><b>${x.r}</b><small>${esc(x.n)}</small></div>`).join('')};
  const fac=W.X.F.map(x=>`<div class="mu-f"><div class="grow"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></div><span class="mu-fv ${x.v>0?'g':x.v<0?'b':''}">${x.v?mxSg(x.v):'\u00b7'}</span></div>`).join('');
  const res=S.mx&&S.mx.res&&S.mx.res.y===S.yr?S.mx.res:null;
  return `<div class="card mu-hd" style="--oc:${esc(T(op).c1)};--uc:${esc(T(u).c1)}"><div class="mu-vs"><div>${badge(u,52)}<b>${tagOf(u)}${esc(T(u).ab)}</b><small>${recStr(u,rc)}</small></div><div class="mu-at"><span class="lab">${esc(S.ph==='reg'?wkLab(S.wk):gLabel(gm))}</span><b>${vsAt(gm)}</b><small>${where}${gm.rv||rxIs(u,op)?' \u00b7 Rivalry':''}</small></div><div>${badge(op,52)}<b>${tagOf(op)}${esc(T(op).ab)}</b><small>${recStr(op,rc)}</small></div></div>
  <div class="mu-wp"><span class="lab">Win probability</span><div class="mu-wpb"><i style="width:${pc}%"></i></div><div class="mu-wpn"><b>${pc}%</b><span>${W.spread===0?'Pick \u2019em':`${esc(T(fav).ab)} by ${Math.abs(W.spread)}`}</span><b>${100-pc}%</b></div></div></div>
  <h2>Keys to the game</h2><div class="card mu-k"><p class="mu sm" style="margin:0 0 8px">Each key you hit is +${KG_EDGE} on every snap for the rest of the game and +${KG_XP} coach XP (+${KG_XP} more for all three).</p>
  ${K.map((x,i)=>`<div class="mu-ki"><span class="mu-kn">${i+1}</span><div class="grow"><b>${esc(x.t)}</b><small>${esc(x.why)}</small></div></div>`).join('')}
  ${res?`<div class="mu-kr"><span class="lab">Last game vs ${esc(T(res.op).ab)}</span>${res.k.map(k=>`<span class="${k.met?'g':'b'}">${k.met?'\u2713':'\u2717'} ${esc(k.t)}${k.q?' ('+k.q+')':''}</span>`).join('')}<small>${res.m} met · +${res.xp} XP</small></div>`:''}</div>
  <h2>Game-day factors</h2><div class="card mu-fs">${fac}<div class="mu-f mu-tot"><div class="grow"><b>Net edge per snap</b><small>Rating points for your side. It helps your offense and your defense, so the win chance counts it twice.</small></div><span class="mu-fv ${W.X.sum>0?'g':W.X.sum<0?'b':''}">${mxSg(W.X.sum)}</span></div></div>
  ${typeof crForecast==='function'?crForecast(gm):''}
  <h2>Unit vs unit</h2><div class="card mu-u"><div class="lab mu-l">When you have the ball</div>${U.o.map(x=>muBar(x,1)).join('')}<div class="lab mu-l">When they have the ball</div>${U.d.map(x=>muBar(x,x.k==='pb')).join('')}<div class="lab mu-l">Special teams</div>${U.st.map(x=>muBar(x,1)).join('')}<p class="mu sm" style="margin:8px 0 0">These are the ratings the play engine settles every snap with.</p></div>
  <h2>Scouting report</h2><div class="card mu-sc"><div class="mu-co">${badge(op,40)}<div class="grow"><span class="lab">Head coach${A.n?' \u00b7 '+esc(A.n):''}</span><b>${esc(A.on[0])} \u00b7 ${esc(A.dn[0])}</b><small>${esc(A.on[1])}. ${esc(A.dn[1])}.</small></div></div>
  <div class="mu-ad"><span class="lab">In-game</span><b>${esc(A.adl)}</b><small>${A.ad>=.4?'At the half and again in the fourth his defense leans into whatever is beating it, and his offense away from what is not working.':'He makes small changes at the half at most.'} Reputation ${Math.round(A.rep)}.</small></div>
  <div class="mu-tn"><span>Runs <b>${Math.round(te.run*100)}%</b></span><span>Deep shots <b>${Math.round(te.deep*100)}%</b></span><span>Blitz <b>${Math.round(te.bz*100)}%</b></span></div>
  <div class="lab mu-l">Their players to watch</div><div class="mu-kps">${keyPl(U.th)}</div><div class="lab mu-l">Your difference makers</div><div class="mu-kps">${keyPl(U.us)}</div>
  <button class="btn" style="margin-top:10px;width:100%" data-a="mnrow" data-v="home:game">Pick a gameplan focus ${ico('chev',16)}</button></div>
  ${typeof crSeasonCard==='function'?crSeasonCard():''}`}
// Coach Central: the Matchup sub page and its row
HUBP.mu='Matchup';
const mxMnPage0=mnPage;
mnPage=function(tab,rc){if(tab==='home'&&UI.hk==='mu')return mnSafe(()=>muView(),'');return mxMnPage0(tab,rc)};
const MXCSS=`.mu-hd{padding:14px;background:linear-gradient(120deg,color-mix(in srgb,var(--uc) 30%,var(--pn,#111)),var(--pn,#111) 50%,color-mix(in srgb,var(--oc) 30%,var(--pn,#111)))}
.mu-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;gap:6px}.mu-vs>div{display:flex;flex-direction:column;align-items:center;gap:3px}
.mu-vs b{font:800 18px/1 var(--d);text-transform:uppercase}.mu-vs small{font-size:12px;color:var(--mu)}.mu-at b{font-size:26px}
.mu-wp{margin-top:12px}.mu-wpb{height:12px;border-radius:6px;background:var(--oc);overflow:hidden;margin:6px 0}.mu-wpb i{display:block;height:100%;background:var(--uc);box-shadow:2px 0 0 #fff}
.mu-wpn{display:flex;justify-content:space-between;align-items:baseline}.mu-wpn b{font:800 26px/1 var(--d)}.mu-wpn span{font:700 13px/1 var(--d);text-transform:uppercase;color:var(--gold,#ffd65a)}
.mu-ki{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--ln)}.mu-ki b{display:block;font:800 17px/1.1 var(--d);text-transform:uppercase}.mu-ki small,.mu-f small{display:block;font-size:12px;color:var(--mu);margin-top:2px}
.mu-kn{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--gold,#ffd65a);color:#1a1a1a;font:800 16px/1 var(--d)}
.mu-kr{display:flex;flex-direction:column;gap:3px;margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--pn2);font-size:13px}.mu-kr .g{color:var(--win,#5be38f)}.mu-kr .b{color:var(--loss,#ff6b6b)}.mu-kr small{color:var(--mu)}
.mu-f{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--ln)}.mu-f>.grow,.mu-ki>.grow,.mu-co>.grow,.rx-h>.grow,.rx-ht>.grow,.cr-row>.grow{flex:1;min-width:0}.mu-f:first-child{border-top:0}.mu-f b{font:700 15px/1.1 var(--d);text-transform:uppercase}
.mu-fv{flex:none;min-width:52px;text-align:right;font:800 20px/1 var(--d);color:var(--mu)}.mu-fv.g{color:var(--win,#5be38f)}.mu-fv.b{color:var(--loss,#ff6b6b)}.mu-tot{border-top:2px solid var(--ln)}
.mu-l{margin:12px 0 4px;color:var(--gold,#ffd65a)}.mu-l:first-child{margin-top:0}.mu-r{padding:6px 0}.mu-rt{display:flex;justify-content:space-between;gap:8px;font:700 14px/1.1 var(--d);text-transform:uppercase}
.mu-rt .g{color:var(--win,#5be38f)}.mu-rt .b{color:var(--loss,#ff6b6b)}.mu-rb{display:grid;grid-template-columns:30px 1fr 30px;align-items:center;gap:8px;margin:5px 0 2px;font:800 15px/1 var(--d)}.mu-rb span:last-child{text-align:right}
.mu-bt{position:relative;height:10px;border-radius:5px;background:var(--pn3,#233)}.mu-bt i{position:absolute;top:0;bottom:0;border-radius:5px}.mu-bt i.g{background:var(--win,#5be38f)}.mu-bt i.b{background:var(--loss,#ff6b6b)}.mu-bt em{position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:#fff;opacity:.6}
.mu-r small{font-size:11px;color:var(--mu)}.mu-co{display:flex;gap:10px;align-items:center}.mu-co b{display:block;font:800 18px/1.1 var(--d);text-transform:uppercase}.mu-co small,.mu-ad small{display:block;font-size:13px;color:var(--mu)}
.mu-ad{margin-top:10px;padding:8px 10px;border-radius:10px;background:var(--pn2)}.mu-ad b{display:block;font:800 16px/1.1 var(--d);text-transform:uppercase}
.mu-tn{display:flex;justify-content:space-between;gap:6px;margin-top:10px;font-size:13px;color:var(--mu)}.mu-tn b{color:var(--ink,#fff);font:800 16px/1 var(--d)}
.mu-kps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.mu-kp{display:flex;flex-direction:column;padding:7px 8px;border-radius:10px;background:var(--pn2);min-width:0}.mu-kp b{font:800 22px/1 var(--d)}.mu-kp small{font-size:11px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=MXCSS;document.head.appendChild(st)}
