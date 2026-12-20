// Many rivals, the matchup screen and the crowd (63-rivals.js, 93f-rivals-views.js, 97h-matchup.js, 97i-crowd.js), seeded and headless.
//  1. Every school has 1-4 table rivals, pairs are symmetric, Georgia has Florida, Georgia Tech and Auburn; annual pairs
//     are all on the schedule and the schedule stays valid (same conference game counts).
//  2. A season: every rival meeting lands in the series (records, streaks) and moves the intensity.
//  3. A rival emerges from heat; the upgrade is idempotent on new, played and original-build saves.
//  4. Matchup: unit edges are the engine's numbers and bounded; keys to the game hit at sane rates; a met key's edge
//     is measured on the engine (same seeds, with and without) and small.
//  5. Crowd: noise is bounded, the meter rises with home big plays, and the crowd's edge is measured and small.
//  6. Win probability is calibrated against seeded sims; attendance is stored per game and drives the gate line.
// Usage: node tools/test-rivals.mjs [games]   (default 400)
import {readFileSync} from 'node:fs';import {boot,step} from './lib-seeded.mjs';
const N=+(process.argv[2]||400),html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),RAF={requestAnimationFrame:()=>0};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+(m||'(check)'));if(m)console.log('ok   '+m)};
const key=(a,b)=>Math.min(a,b)+'_'+Math.max(a,b);

/* 1. the table and the schedule */
{const B=boot(html,21,RAF),T=B.T;T.newDynasty('Riv',14);const S=T.S,nm=id=>S.T[id].n;
  const P=T.rxDbg(),stat=P.filter(x=>!x.dyn),cnt={};for(const x of stat){cnt[x.a]=(cnt[x.a]||0)+1;cnt[x.b]=(cnt[x.b]||0)+1}
  ok(S.T.every(t=>cnt[t.id]>=1&&cnt[t.id]<=4),`all ${S.T.length} schools have 1-4 rivals (${stat.length} pairs)`);
  ok(S.T.every(t=>Array.isArray(t.rivs)&&t.rivs.every(o=>S.T[o].rivs.includes(t.id)&&T.rxIs(o,t.id))),'every pair is symmetric (t.rivs, rxIs)');
  ok(S.T.every(t=>t.riv==null||t.rivs[0]===t.riv),'t.riv is still the primary rival, first in t.rivs');
  const ga=S.T.find(t=>t.n==='Georgia'),gl=ga.rivs.map(nm);console.log('     Georgia: '+T.rxList(ga.id).map(x=>`${nm(x.id)} (${x.lab}, ${x.tr})`).join(', '));
  ok(gl.includes('Florida')&&gl.includes('Georgia Tech')&&gl.includes('Auburn'),'Georgia has Florida, Georgia Tech and Auburn');
  ok(nm(ga.riv)==='Georgia Tech','Georgia Tech stays the rivalry-week game');
  const names=new Set(stat.map(x=>x.tr));ok(stat.every(x=>x.tr&&!/Little Brown Jug|Old Oaken|Paul Bunyan|Floyd|Golden Hat|Victory Bell|Apple Cup|Egg Bowl|Iron Bowl|Holy War/i.test(x.tr)),`${names.size} trophy names, all invented`);
  for(const sd of [21,22,23]){const B2=boot(html,sd,RAF),T2=B2.T;T2.newDynasty('S',sd);const S2=T2.S;for(let y=0;y<2;y++){const W=y?T2.genSched():S2.sch;
    const have=new Set(W.flat().map(g=>key(g.h,g.a))),an=T2.rxDbg().filter(x=>x.an&&!x.dyn);ok(an.every(x=>have.has(x.k)),`seed ${sd}${y?' rebuilt':''}: all ${an.length} annual rival games scheduled`);
    ok(T2.schErrors(W).length===0,`  schedule valid (${T2.schErrors(W).slice(0,2).join('; ')||'no errors'})`);
    const cg={};for(const g of W.flat())if(g.c){cg[g.h]=(cg[g.h]||0)+1;cg[g.a]=(cg[g.a]||0)+1}const byc={};let same=true;for(const t of S2.T)if(t.cf!==16){if(byc[t.cf]==null)byc[t.cf]=cg[t.id];else if(byc[t.cf]!==cg[t.id])same=false}ok(same,'  every school in a conference plays the same number of conference games')}}}

/* 2 + 3. a season of rivalry, then a rival that emerges */
{const B=boot(html,31,RAF),T=B.T;T.newDynasty('Season',14);const S=T.S,u=S.u;
  const before={};for(const x of T.rxDbg())before[x.k]={n:S.rv[x.k]?S.rv[x.k].wa+S.rv[x.k].wb:0,i:S.rx.i[x.k]};
  const met=new Set();T.on('roundDone',()=>{for(const g of S.sch.flat().concat(S.ccg||[]))if(g.hs!=null&&T.rxIs(g.h,g.a))met.add(key(g.h,g.a)+'|'+S.sch.indexOf(S.sch.find(w=>w.includes(g))))});
  const y0=S.yr;let c=0;while(S.ph!=='off'&&c++<400)step(T);
  let played=0,okc=0,moved=0;const games=S.sch.flat().concat(S.ccg||[],(S.po||[]).flat(),S.bowls||[]).filter(g=>g.hs!=null&&T.rxIs(g.h,g.a));
  for(const x of T.rxDbg()){const n=games.filter(g=>key(g.h,g.a)===x.k).length;if(!n)continue;played++;const r=S.rv[x.k];if(r&&r.wa+r.wb===before[x.k].n+n)okc++;else console.log("     mismatch",x.k,x.dyn,r&&r.wa+r.wb,before[x.k].n,n,JSON.stringify(r&&r.m.slice(0,3)));if(S.rx.i[x.k]!==before[x.k].i)moved++}
  ok(played>50&&okc===played,`${played} rivalries met this season, every meeting in the series (${okc})`);
  ok(moved>played*.3,`intensity moved in ${moved} of ${played} after their games`);
  const g0=games.find(g=>g.h===u||g.a===u);if(g0){const r=T.rivalryRec(g0.h,g0.a),w=g0.hs>g0.as?g0.h:g0.a;ok(r.m[0].y===y0&&r.m[0].w===w,'the user\u2019s rival game is the latest meeting and its winner leads the streak')}
  ok(S.T[u].rivs.length>=3&&/rivalr/.test(T.rxView()),'League > Rivals page renders: '+T.rxView().replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,110));
  const op=S.T.map(t=>t.id).find(id=>id!==u&&!T.rxIs(u,id)&&T.T(id).cf!==T.T(u).cf);T.rxHeatAdd(op,15,'test heat');T.rxEmerge();
  ok(T.rxIs(u,op)&&T.rxList(u).some(x=>x.id===op&&x.dyn),`heat makes ${T.T(op).n} an emerged rival (${T.rxTr(u,op)})`);
  ok(T.rivalryRec(u,op)&&S.rx.i[key(u,op)]>0,'it gets a series and an intensity');
  const a=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===a,'upgrade idempotent on a played save with an emerged rival');
  for(let i=0;i<40&&S.yr===y0;i++)step(T);ok(S.yr===y0+1&&T.rxIs(u,op),'rolls into the next season, the new rivalry still there')}
{const old=boot(readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8'),5);old.T.newDynasty('Old',5);let mid=null;
  for(let i=0;i<8;i++){if(i===6)mid=JSON.stringify(old.T.S);if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
  const nu=boot(html,6,RAF);nu.store['saturday-dynasty-v1']=mid;const T=nu.T;T.S=T.loadLocal();const S=T.S;
  ok(S.rx&&S.crowd&&S.mx&&S.T.every(t=>Array.isArray(t.rivs)),'original-build save gets rivals, crowd and matchup state');
  const a=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===a,'upgrade idempotent on an original-build save');
  for(let i=0;i<60;i++)step(T);ok(S.lgv>=2&&S.T[S.u].rivs.length>=1,'it plays through realignment with rivals ('+S.T[S.u].rivs.map(o=>S.T[o].n).join(', ')+')')}

/* 4 + 5. matchup and crowd on the engine */
{const B=boot(html,41,RAF),T=B.T;T.newDynasty('Engine',14);const S=T.S,u=S.u;const ops=S.T.map(t=>t.id).filter(i=>i!==u&&Math.abs(T.T(i).off-T.T(u).off)<10).slice(0,16);
  let mx=0;for(const op of ops){const U=T.mxUnits(op);for(const r of [...U.o,...U.d,...U.st]){ok(r.a>=40&&r.a<=99&&r.b>=40&&r.b<=99,null);mx=Math.max(mx,Math.abs(r.d))}}
  ok(mx<=40,`unit edges are rating gaps in range (largest ${mx})`);
  const run=(f)=>{let m=0,us=0,fs=0,n=0;for(let i=0;i<N;i++){B.reseed(9000+i);const op=ops[i%ops.length],g=T.newGame(u,op,true);f(g,op);let c=0;
      while(!g.over&&c++<900){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}m+=g.s[u]-g.s[op];us+=g.s[u];fs+=g.bx[op].pen||0;n++}return{m:m/n,fs:fs/n}};
  const kg=(met)=>(g,op)=>{g.kg=T.mxGoals(op).map(x=>({k:x.k,v:met?0:999,t:x.t,met:met?1:0}))};
  const k0=run(kg(0)),k3=run(kg(1)),dk=k3.m-k0.m;console.log(`     keys: margin ${k0.m.toFixed(2)} with none met, ${k3.m.toFixed(2)} with all three met from kickoff (+${(3*T.KG_EDGE).toFixed(1)} rating pts)`);
  ok(dk>0&&dk<8,`all three keys met is worth +${dk.toFixed(2)} points a game (small, positive)`);
  const quiet=(g)=>{g.cn=0;g.cn0=undefined},loud=(g)=>{g.cn=.95;g.cn0=undefined};
  const c0=run(quiet),c1=run(loud),dc=c1.m-c0.m;console.log(`     crowd: home margin ${c0.m.toFixed(2)} silent, ${c1.m.toFixed(2)} deafening; visitor penalties ${c0.fs.toFixed(2)} -> ${c1.fs.toFixed(2)}`);
  ok(dc>0&&dc<8,`a deafening crowd is worth +${dc.toFixed(2)} points a game at home (small, positive)`);ok(c1.fs>c0.fs,'and the visitors commit more false starts');
  const est=T.crEdge(null,.95);console.log(`     crEdge(0.95) shown as ${est} rating pts; win-chance math uses 2x that ~ ${(2*est*.55).toFixed(1)} pts of margin`);
  ok(Math.abs(2*est*.55-dc)<2,'the crowd number on the matchup screen is in line with the measured effect');
  // meter
  const g=T.newGame(u,ops[0]);g.cn=.6;g.cn0=undefined;T.play(g,'ps','bl');const v0=g.crd;for(let i=0;i<60&&!g.over;i++){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}
  ok(v0>0&&g.crp>=v0&&g.crd>=5&&g.crd<=100&&g.cn>0&&g.cn<=1,`crowd meter runs (start ${v0}, peak ${g.crp}, now ${g.crd})`);
  let nmn=1,nmx=0;for(const op of S.T.map(t=>t.id).filter(i=>i!==u))for(const h of [u,op]){const gm={h,a:h===u?op:u,hs:null,as:null,c:false};const v=T.crNoise(gm,1);nmn=Math.min(nmn,v);nmx=Math.max(nmx,v)}
  ok(nmn>=.1&&nmx<=1,`crowd noise bounded across every matchup (${nmn}-${nmx})`)}

/* 6. win probability and attendance over seasons */
{const rows=[],att=[];let gate=0;for(const [sd,tm] of [[51,14],[52,110],[53,40]]){const B=boot(html,sd,RAF),T=B.T;T.newDynasty('WP',tm);const S=T.S;let pend=null;
  T.on('userGameDone',(gm,g,won)=>{if(pend!=null)rows.push([pend,won?1:0]);pend=null;if(gm.h===S.u&&gm.att)att.push(gm.att);gate=Math.max(gate,(S.bud&&S.bud.inc&&S.bud.inc.gate)||0)});
  let c=0;while(S.yr<2029&&c++<4000){if(S.ph!=='off'&&!S.live){const gm=T.uGame();if(gm)pend=T.mxWP(gm).p}step(T)}}
  const br=rows.reduce((s,[p,w])=>s+(p-w)**2,0)/rows.length,acc=rows.filter(([p,w])=>(p>=.5)===!!w).length/rows.length;
  ok(rows.length>60&&br<.2,`win probability over ${rows.length} games: Brier ${br.toFixed(3)} (coin flip .25), favorite won ${(acc*100).toFixed(0)}%`);
  ok(att.length>20&&att.every(a=>a.n>0&&a.n<=a.cap),`${att.length} home games with stored attendance (${att.filter(a=>a.sell).length} sellouts)`);
  ok(gate>0,'attendance pays the gate line (up to '+gate+' in a season)')}

/* speed */
{const B=boot(html,61,RAF),T=B.T;T.newDynasty('Speed',14);const S=T.S;let worst=0;for(let i=0;i<8;i++){const t0=performance.now();if(T.uGame())T.act('sim');else T.completeRound();worst=Math.max(worst,performance.now()-t0)}
  const t1=performance.now();for(let i=0;i<5;i++)T.genSched();const gs=(performance.now()-t1)/5;
  ok(worst<400,`slowest week ${worst.toFixed(0)} ms in Node (load-sensitive)`);ok(gs<120,`schedule with protected rivals ${gs.toFixed(0)} ms`)}
console.log('rivals tests OK');
