/* ---------- game day: late-game levers, halftime adjustments, around the league (engine side) ----------
   Called from the engine (30-engine.js) and gdPre/gdPost/gdFill (94-gameday.js):
     lvPend(g,oc)   a pending try or kickoff choice is resolved by the next call (true = handled, skip the snap)
     lvTD(g,o,d)    after the six points: the try (kick or two), then the kickoff. Returns text for the play.
     lvKick(g,k,r)  kickoff after a score: deep, or onside when trailing late. Returns text.
     lvSnap(g,oc)   kneel / spike snaps -> [tx,sec,y]
     lvAuto(g)      auto caller's answer for a pending choice or a clock-killing kneel (else null)
     lvPre / lvPost per-snap halftime adjustment modifiers / timeouts, refunds, CPU timeouts, hook events
     lvFinal(g)     final line + 'gameEnd' event
     lvCached(gm)   quickGame uses a result the halftime ticker already showed
   Live-game fields (all filled by lvFill, so a live game from an old save picks them up):
     g.tos {id:n} timeouts left this half   g.lr clock seconds a timeout would save now (0 = clock stopped)
     g.pat {o,d,sec} the scoring team (user) is choosing the try   g.kick {k,r} the user is choosing the kickoff
     g.adj halftime adjustment key   g.lx {id:{sk,ra,pa}} first-half counts for the adjustment menu
     g.lg {k,gs:[...]} pre-simmed other games of the round (top 25 + the user's conference) for the ticker
   Events (for 98-g3 / 98-sfx): see CLAUDE.md layout section. */
const LV={lg:null,t:0};
function lvFill(g){if(!g||!g.s)return g;g.tos??={[g.h]:3,[g.a]:3};g.lr??=0;g.lx??={[g.h]:{sk:0,ra:0,pa:0},[g.a]:{sk:0,ra:0,pa:0}};g.adj??=null;return g}
const lvLate=g=>!g.ot&&(g.q===2||g.q===4)&&g.t<=150;
// coach's chart: lead after the touchdown, before the try (second half only; overtime from the second period must go for two)
const LVCH={'-2':'Two ties it','-5':'Two makes it a field-goal game','-10':'Two makes it a one-score game','-13':'Two keeps it to two scores','1':'Up three with two: a field goal cannot beat you','5':'Up seven with two: they need a touchdown and the try to tie','12':'Up fourteen with two: a two-score game'};
function lvChart(g,o){const m=g.s[o]-g.s[oth(g,o)];if(g.ot>=2)return{go:1,must:1,why:'Second overtime on: it has to be two'};
  if(g.ot)return{go:0,why:'Take the point and make them answer'};
  const w=LVCH[m];if(w&&(g.q===4||(g.q===3&&g.t<=300&&Math.abs(m)<=5)))return{go:1,why:w};
  if(g.q===4&&m===-1&&g.t<=40)return{go:1,why:'No time left: go win it'};
  return{go:0,why:g.q<3?'Too early to chase points: kick it':m===-1?'Kick ties it':'The chart says kick'}}
const lvTwoPct=(o,d)=>cl(.45+(T(o).off-T(d).def)/300,.38,.52);
function lvTD(g,o,d){if(!g.quiet&&o===S.u&&!g.sim){g.pat={o,d};return ''}
  return lvTry(g,o,d,lvChart(g,o).go?'two':'xp',1)}
function lvTry(g,o,d,k,inline){let tx;
  if(k==='two'||g.ot>=2){const ok=R()<lvTwoPct(o,d);if(ok)g.s[o]+=2;tx=ok?`${inline?' ':''}${T(o).ab} go for two... and convert!`:`${inline?' ':''}${T(o).ab} go for two and are stopped short.`}
  else{const ok=R()<.97;if(ok)g.s[o]++;tx=inline?(ok?'':' The extra point is no good.'):ok?'The extra point is good.':'The extra point is no good!'}
  return tx+lvKick(g,o,d)}
// onside: only when trailing late in the fourth. The user chooses; everyone else uses the rule below.
const lvOnsideNow=(g,k)=>{const L=g.s[k]-g.s[oth(g,k)];return g.q===4&&!g.ot&&L<0&&L>=-16&&g.t<=300};
const lvCpuOnside=(g,k)=>{const L=g.s[k]-g.s[oth(g,k)];return lvOnsideNow(g,k)&&(g.t<=110||(L<=-9&&g.t<=200))};
function lvKick(g,k,r){if(g.ot){give(g,r,75);return ''}
  if(!g.quiet&&k===S.u&&!g.sim&&lvOnsideNow(g,k)){g.kick={k,r};return ''}
  if(lvCpuOnside(g,k))return ' '+lvOnside(g,k,r);
  give(g,r,75);return ''}
const LVOS=.12;
function lvOnside(g,k,r){const ok=R()<LVOS;if(ok){setPos(g,k,54);return `ONSIDE KICK... ${T(k).ab} RECOVER! They keep the ball at midfield.`}
  setPos(g,r,44);return `Onside kick, recovered by ${T(r).ab}. They take over at the ${T(k).ab} 44.`}
// kneel and spike snaps (the engine handles the clock and the events like any other snap)
function lvSnap(g,oc,ro,d){let y=0,tx,sec;
  if(oc==='kneel'){y=g.ytg>=98?0:-1;sec=40;tx=`${ro.QB.n} takes a knee.`}else{sec=3;tx=`${ro.QB.n} spikes it to stop the clock.`}
  g.ytg-=y;g.down++;g.dist-=y;if(g.down>4){tx+=' Turnover on downs.';give(g,d,100-g.ytg)}
  return[tx,sec,y]}
// can the offence run out the clock with kneels from here? (opponent timeouts each give back about one kneel)
function lvCanKill(g,o){if(g.ot||g.q!==4)return false;const d=oth(g,o),m=typeof clkMul==='function'?clkMul(g):1,tos=(g.tos||{})[d]||0;
  return g.s[o]>g.s[d]&&g.t<=Math.max(0,(4-g.down)*40*m+5-tos*36*m)}
function lvAuto(g){if(g.pat)return lvChart(g,g.pat.o).go?'two':'xp';if(g.kick)return lvCpuOnside(g,g.kick.k)?'onside':'kd';
  if(lvCanKill(g,g.pos)&&g.ytg<=97)return 'kneel';return null}
function lvPend(g,oc){if(!g.pat&&!g.kick)return false;lvFill(g);
  const ot0=g.ot,q0=g.q,o=g.pat?g.pat.o:g.kick.k,d=oth(g,o),s0=g.s[o];let tx,k;
  if(g.pat){const p=g.pat;k=oc==='two'||oc==='xp'?oc:lvChart(g,o).go?'two':'xp';g.pat=null;tx=lvTry(g,o,d,k,0);
    const pts=g.s[o]-s0;if(pts&&g.qs){g.qs[o][g.ot?4:g.q-1]+=pts;const dr=g.drv&&g.drv[g.drv.length-1];if(dr&&dr.o===o&&dr.pts>=6)dr.pts+=pts}
    lg(g,tx);g.lastTx=tx;tick(g,p.sec||0);if(g.kick&&(g.over||g.q!==q0||g.ot))g.kick=null;lvClock(g,q0,ot0)}
  else{const p=g.kick;g.kick=null;k=oc==='onside'?'onside':'kd';tx=k==='onside'?lvOnside(g,p.k,p.r):`${T(p.k).ab} kick it deep. ${T(p.r).ab} start at the 25.`;if(k==='kd')give(g,p.r,75);lg(g,tx);g.lastTx=tx}
  if(!g.quiet&&!g.sim)emit('play',g,{o,d,oc:k,dc:null,ytg:3,down:0,y:0,tx});
  if(!g.sim)lvBmAfter(g);
  lvFinal(g);return true}
function lvFinal(g){if(!g.over||g.fin)return;g.fin=1;lg(g,`Final: ${T(g.a).ab} ${g.s[g.a]}, ${T(g.h).ab} ${g.s[g.h]}${g.ot?' (OT)':''}.`);
  if(!g.quiet){const w=g.s[g.h]>g.s[g.a]?g.h:g.a;emit('gameEnd',g,{w,l:oth(g,w),s:{...g.s},ot:g.ot||0,user:hasU(g)?(w===S.u?'W':'L'):null,margin:Math.abs(g.s[g.h]-g.s[g.a])})}}
// quarter / half / overtime changes: fresh timeouts at the half (and one each in overtime), and the hook events
function lvClock(g,q0,ot0){if(!g.tos)return;
  if(q0===2&&g.q===3&&!ot0){g.tos={[g.h]:3,[g.a]:3};if(!g.quiet)emit('halftime',g,{s:{...g.s},k2:g.k2,lead:g.s[S.u]-g.s[oth(g,S.u)],opts:hasU(g)?lvAdjOpts(g).map(x=>x.k):[]})}
  if(!ot0&&g.ot){g.tos={[g.h]:1,[g.a]:1}}
  if(!g.quiet&&g.q!==q0&&!g.ot&&(g.q===2||g.q===4))g.tkq=g.q}
/* ----- timeouts ----- */
function lvTimeout(g,id,by){lvFill(g);if(g.over||g.pat||g.kick||!(g.tos[id]>0))return false;g.tos[id]--;const sv=g.lr||0;if(sv>0)g.t=Math.min(900,g.t+sv);g.lr=0;
  if(g.cmp&&g.cmp[id]<0)g.cmp[id]=Math.round(g.cmp[id]*.7*10)/10; // a breather settles a rattled side a little
  const left=g.tos[id];lg(g,`Timeout, ${T(id).ab}${sv>0?', stopping the clock':''}. ${left?left+' left in the half':'That was their last one'}.`);
  emit('timeout',g,{id,by,left,saved:sv,q:g.q,t:g.t,user:id===S.u});return true}
// CPU (and the user's side while simming) use timeouts only to save clock when it matters
function lvCpuTO(g){if(!g.lr||g.over||g.pat||g.kick||g.ot)return;
  for(const c of[g.h,g.a]){if(c===S.u&&!g.sim)continue;if(!(g.tos[c]>0))continue;const L=g.s[c]-g.s[oth(g,c)];
    const q4=g.q===4&&L<0&&L>=-16&&g.t<=240,q2=g.q===2&&g.pos===c&&g.t<=90&&g.ytg<=65&&L>=-21;
    if(q4||q2){lvTimeout(g,c,'cpu');return}}}
/* ----- per-snap hooks ----- */
function lvPre(g,o,d,oc,G){const a=g.adj;if(!a||(g.q<3&&!g.ot)||!hasU(g))return;const u=S.u,P=PL[oc];if(!P)return;const run=P.t==='r',A=LVADJ[a];if(A&&A.fx)A.fx(G,o===u,run,oc,g)}
function lvPost(g,G,tx,sec,oc){lvFill(g);const o=G.pos,P=PL[oc],x=g.lx[o];
  if(P&&x&&(g.q<3||G.q<3)){if(P.t==='r')x.ra++;else{x.pa++;if(tx.indexOf('sacked')>=0)x.sk++}}
  const run=P&&!/incomplete|Turnover on downs|INTERCEPT|picked off|fumbles|TOUCHDOWN|field goal|Safety|Punt/.test(tx)&&g.pos===o||oc==='kneel'&&g.pos===o;
  g.lr=run&&g.q===G.q&&!g.ot&&!g.over&&!g.pat?Math.max(0,sec-Math.round(7*(typeof clkMul==='function'?clkMul(g):1))):0;
  lvClock(g,G.q,G.ot);
  if(g.tkq&&G.q===g.tkq&&!g.sim)g.tkq=0;
  if(hasU(g))lvCpuTO(g);
  if(!g.sim&&!g.quiet)lvBmAfter(g)}
/* ----- halftime adjustments: three original choices built from first-half numbers ----- */
const LVADJ={
  run:{n:'Lean on the run',fx:(G,uo,run)=>{if(!uo)return;if(run)G.e+=.4;else G.e-=.12},up:'Runs +',dn:'Passing a touch slower'},
  air:{n:'Open it up',fx:(G,uo,run)=>{if(!uo)return;if(run)G.e-=.2;else{G.e+=.3;G.c+=.015;G.i+=.004}},up:'Passing +',dn:'More picks, weaker runs'},
  prot:{n:'Protect the passer',fx:(G,uo,run,oc)=>{if(!uo||run)return;G.sk=.55;if(oc!=='ps')G.c-=.03},up:'Sacks way down',dn:'Fewer deep targets'},
  sec:{n:'Ball security',fx:(G,uo)=>{if(!uo)return;G.fum*=.55;G.i-=.006;G.e-=.15},up:'Fewer turnovers',dn:'Slightly fewer yards'},
  clock:{n:'Shorten the game',fx:(G,uo,run)=>{if(!uo)return;G.cs=(G.cs||0)+6;if(run)G.e+=.15;else G.c-=.02},up:'Clock keeps moving',dn:'Fewer shots downfield'},
  heat:{n:'Turn up the heat',fx:(G,uo,run,oc)=>{if(uo||run)return;G.sk=1.6;if(oc==='pd'||oc==='pa')G.c+=.03},up:'More sacks on their QB',dn:'Big plays over the top'},
  spyp:{n:'Take away their top target',fx:(G,uo,run)=>{if(uo)return;if(run)G.e+=.25;else{G.e-=.3;G.c-=.03}},up:'Their passing -',dn:'Their runs find room'},
  spyr:{n:'Load up on their back',fx:(G,uo,run)=>{if(uo)return;if(run)G.e-=.4;else G.e+=.2},up:'Their runs -',dn:'Their passing +'}};
function lvAdjOpts(g){lvFill(g);const u=S.u,op=oth(g,u),bu=g.bx[u],bo=g.bx[op],xu=g.lx[u],xo=g.lx[op],L=g.s[u]-g.s[op],nm=roster(g,op),c=[];
  const ypc=xu.ra?bu.ry/xu.ra:0,ypa=xu.pa?bu.py/xu.pa:0,oypc=xo.ra?bo.ry/xo.ra:0,oypa=xo.pa?bo.py/xo.pa:0;
  c.push({k:'run',s:ypc>=4.6?3+ypc/3:ypc>=3.6&&ypa<5?2:.6,why:xu.ra?`${bu.ry} rush yards on ${xu.ra} carries (${ypc.toFixed(1)} a pop)`:'Establish the ground game'});
  c.push({k:'air',s:(L<=-10?3:0)+(ypc<3.2&&xu.ra>=5?2:0)+(ypa>=7?1.5:0)+.4,why:L<=-10?`Down ${-L}: you need chunks`:ypc<3.2&&xu.ra?`Runs are stuck at ${ypc.toFixed(1)} a carry`:`${bu.py} passing yards so far`});
  c.push({k:'prot',s:xu.sk>=2?2.5+xu.sk:xu.sk*.8+.2,why:xu.sk?`Sacked ${xu.sk} time${xu.sk>1?'s':''} in the first half`:'Keep the pocket clean'});
  c.push({k:'sec',s:bu.to>=2?3+bu.to:bu.to*.9+.1,why:bu.to?`${bu.to} turnover${bu.to>1?'s':''} already`:'Do not give them anything easy'});
  c.push({k:'clock',s:L>=10?2.6+L/10:L>=4?1:0,why:L>0?`Up ${L}: bleed it`:'Keep their offense on the bench'});
  const pass=bo.py>=bo.ry*1.3,top=nm.WR&&nm.WR[0]&&nm.WR[0].n,rb=nm.RB&&nm.RB[0]&&nm.RB[0].n;
  c.push({k:'heat',s:oypa>=7.5&&xo.sk<=1?2.4:oypa>=6?1.2:.3,why:xo.pa?`Their QB: ${bo.py} yards and ${xo.sk} sack${xo.sk===1?'':'s'}`:'Make their quarterback uncomfortable'});
  c.push({k:pass?'spyp':'spyr',s:(pass?bo.py:bo.ry)>=120?2.8:1.4,why:pass?`${top||'Their top receiver'} and the passing game: ${bo.py} yards`:`${rb||'Their lead back'} and the run game: ${bo.ry} yards at ${oypc.toFixed(1)}`,who:pass?top:rb});
  c.sort((a,b)=>b.s-a.s);const pick=[];for(const x of c){if(pick.length>=3)break;if(pick.some(y=>(y.k==='run'&&x.k==='air')||(y.k==='air'&&x.k==='run')||(y.k==='clock'&&x.k==='air')))continue;pick.push(x)}
  // always one for each side of the ball when possible
  if(!pick.some(x=>LVDEF.has(x.k))){const dfn=c.find(x=>LVDEF.has(x.k));if(dfn)pick[2]=dfn}
  if(!pick.some(x=>!LVDEF.has(x.k))){const ofn=c.find(x=>!LVDEF.has(x.k));if(ofn)pick[2]=ofn}
  return pick.map(x=>({...x,n:x.k==='spyp'&&x.who?'Bracket '+x.who.split(' ').pop():x.k==='spyr'&&x.who?'Load up on '+x.who.split(' ').pop():LVADJ[x.k].n,up:LVADJ[x.k].up,dn:LVADJ[x.k].dn,d:LVDEF.has(x.k)}))}
const LVDEF=new Set(['heat','spyp','spyr']);
/* ----- around the league: other games of the round, pre-simmed once and revealed by quarter ----- */
const lvRk=()=>S.yr+':'+S.ph+':'+S.wk;
function lvLeague(g){if(g.lg&&g.lg.k===lvRk())return g.lg.gs;if(g.lgx)return [];
  let gs=[];try{const u=S.u,cf=T(u).cf;gs=roundGames().filter(x=>x.hs==null&&!hasU(x)).map(x=>({x,r:Math.min(S.rk[x.h]||99,S.rk[x.a]||99),c:T(x.h).cf===cf||T(x.a).cf===cf}))
    .map(y=>({...y,v:y.r<=25||y.c?y.r:100+200-T(y.x.h).pr-T(y.x.a).pr})).sort((a,b)=>(a.v<99&&a.c&&!b.c?-1:0)||(a.v-b.v)).slice(0,10).sort((a,b)=>a.r-b.r).map(({x,c})=>{const q=simGame(newGame(x.h,x.a,true));
      return{h:x.h,a:x.a,hs:q.s[x.h],as:q.s[x.a],ot:q.ot?1:0,qh:q.qs[x.h].slice(),qa:q.qs[x.a].slice(),bh:[q.bx[x.h].py,q.bx[x.h].ry,q.bx[x.h].to],ba:[q.bx[x.a].py,q.bx[x.a].ry,q.bx[x.a].to],o:(v=>v<2?-1:v>7?1:0)(((Math.imul(x.h+1,2654435761)^Math.imul(x.a+7,40503)^Math.imul(S.wk+S.yr,977))>>>0)%10),c:c?1:0}})}catch(e){gs=[];g.lgx=1}
  g.lg={k:lvRk(),gs};return gs}
// a ticker game's score as of the user's game: never past the third quarter while the user's game is on
function lvLgAt(x,uq){const p=cl(uq+(x.o>0?1:x.o<0?-1:0),1,3),sum=(a)=>a.slice(0,p).reduce((s,v)=>s+v,0);return{p,a:sum(x.qa),h:sum(x.qh),lab:p===1?'End 1st':p===2?'Half':'End 3rd'}}
on('userGameDone',(gm,g)=>{LV.lg=g&&g.lg&&g.lg.k===lvRk()?g.lg.gs:null});
on('roundDone',()=>{LV.lg=null});
function lvCached(gm){if(!LV.lg)return false;const c=LV.lg.find(x=>x.h===gm.h&&x.a===gm.a);if(!c)return false;
  gm.hs=c.hs;gm.as=c.as;gm.ot=c.ot;const qs={[gm.h]:c.qh,[gm.a]:c.qa};
  emit('quickGame',gm,{h:gm.h,a:gm.a,s:{[gm.h]:c.hs,[gm.a]:c.as},ot:c.ot,qs,bx:{[gm.h]:{py:c.bh[0],ry:c.bh[1],to:c.bh[2]},[gm.a]:{py:c.ba[0],ry:c.ba[1],to:c.ba[2]}}});return true}
onUpgrade(S=>{if(S.live&&S.live.bx&&S.live.s)lvFill(S.live)});
