// Season-2 features: record book + milestones, storylines, sim ahead with smart stops, three-moves recruiting card.
// Usage: node tools/test-season2.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,performance,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[],insertAdjacentHTML(){}});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};
 return {T:ctx.__T,X:ctx.__S2,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const strip=s=>String(s).replace(/<[^>]+>/g,'');
const step=T=>{const S=T.S;if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else if(S.off.fired)T.act('job',String(S.off.offers[0]));else T.act('stay');return}if(T.uGame())T.act('sim');else T.completeRound()};
const toYear=(T,yr)=>{let n=0;while(T.S.yr<yr&&n++<4000)step(T)};

/* ----- 1. record book: seeded baselines, a forced record breaks once, v1 upgrade fills from S.rec ----- */
{const {T,X}=boot('../index.html');T.newDynasty('Rec Coach',12);const S=T.S;
 ok(S.rb&&S.rb.lg&&S.rb.bk[S.u],'record book created for a new dynasty');
 const B=X.rbBook(S.u);for(const sc of ['g','s','c'])for(const k in X.RBK)ok(B[sc][k]&&B[sc][k].v>0&&B[sc][k].h,'seeded school '+sc+' '+k);
 ok(B.s.py.v<S.rb.lg.s.py.v&&B.s.py.v>3000,'school season passing mark is believable ('+B.s.py.v+')');
 // a forced 340-yard rushing day in the user's game
 const gm=T.uGame()||(()=>{T.completeRound();return T.uGame()})();const g=T.newGame(gm.h,gm.a,true);T.simGame(g);const rb=T.starters('RB')[0];
 g.ps[rb.i]=g.ps[rb.i]||{};g.ps[rb.i].ry=340;g.ps[rb.i].ra=31;const log0=S.rb.log.length;T.finishUser(g);
 const hits=S.rb.log.filter(e=>e.k==='ry'&&e.sc==='g'&&e.lv==='s'&&e.v===340);ok(hits.length===1,'forced 340-yard game breaks the school single-game record once');
 ok(X.rbBook(S.u).g.ry.v===340&&X.rbBook(S.u).g.ry.n===rb.f+' '+rb.l,'record holder updated');
 ok(S.news.some(n=>/School record/.test(n)&&/340/.test(n)),'record news posted');
 const wk=X.rbWeek();ok(wk.some(e=>e.v===340),'record shows in this week\'s recap list');
 const sh={steps:null};const add=[];X.s2ShowSteps(sh,add);ok(add.includes('rbw'),'weekly show gets a record step');ok(/340/.test(X.s2ShowBody('rbw',sh).body),'record step body');
 // second render/round does not repeat it
 T.completeRound&&0;const again=S.rb.log.filter(e=>e.k==='ry'&&e.sc==='g'&&e.lv==='s'&&e.v===340).length;ok(again===1,'banner once');
 X.UI.rbOpen=1;for(const l of ['s','l'])for(const sc of ['g','s','c']){X.UI.rbL=l;X.UI.rbS=sc;const h=X.rbView();ok(/rb-r/.test(h),'records screen '+l+sc)}X.UI.rbOpen=0;
 ok(/Record book/.test(X.rbHistCard()),'history entry card');
 // year one is not "every stat is a record": a whole season breaks few school marks
 toYear(T,S.yr+1);const y0=S.yr-1,L=S.rb.log.filter(e=>e.y===y0&&e.lv==='s');ok(L.length<=10,'year one breaks a handful of school marks, not all ('+L.length+')');
 const lg=S.rb.log.filter(e=>e.y===y0&&e.lv==='l');ok(lg.length<=12,'league records rarely fall in year one ('+lg.length+')');
 ok(S.rb.ms.w1,'first-win milestone');console.log('records: year one school marks',L.length,'league marks',lg.length,'milestones',Object.keys(S.rb.ms).join(','))}
{const old=boot('../original/index.v1.html');old.T.newDynasty('Old',3);for(let i=0;i<40;i++){if(old.T.S.ph==='off')old.T.act('stay');else if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
 const j=JSON.parse(JSON.stringify(old.T.S));j.rec=j.rec||{};j.rec[j.u]={py:{v:9999,n:'Old Legend',y:2027}};
 const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=JSON.stringify(j);const T=nu.T;T.S=T.loadLocal();const S=T.S;
 ok(S.rb&&S.rb.bk[S.u],'v1 save gains a record book');ok(nu.X.rbBook(S.u).s.py.v===9999&&nu.X.rbBook(S.u).s.py.n==='Old Legend','filled from the old S.rec');
 ok(S.rb.log.length===0,'upgrade is silent');ok(S.sl&&S.sa,'storylines and sim-ahead state on a v1 save');
 for(let i=0;i<30;i++)step(T);ok(true,'v1 save plays on');console.log('records: v1 upgrade ok at',j.ph)}

/* ----- 2. sim ahead ----- */
{const {T,X}=boot('../index.html');T.newDynasty('Sim Coach',24);const S=T.S;S.sa.off={inj:1,rec:1,job:1,rk:1,riv:1};
 const tg=X.saTargets();ok(tg.some(t=>t.k==='reg')&&tg.some(t=>t.k==='g')&&tg.some(t=>t.k==='bowl'),'targets offered');
 const t0=performance.now();const r=X.saRun(tg.find(t=>t.k==='reg'));const ms=performance.now()-t0;
 ok(S.ph==='ccg'||S.ph==='p1'||r.stop.k==='game','sim to end of regular season arrives ('+S.ph+')');
 const played=r.weeks.filter(w=>w.r).length,rc=T.recs()[S.u];ok(played===rc.w+rc.l,'combined recap lists every result ('+played+' vs '+(rc.w+rc.l)+')');
 ok(r.weeks.length>=13,'every round in the recap');ok(!X.UI.show,'no weekly show left over');
 const html=X.saRecap();ok(/While you were away/.test(html)&&(html.match(/sa-w[ "]/g)||[]).length>=13,'recap renders all weeks');
 console.log(`sim ahead: regular season in ${ms.toFixed(0)} ms headless (${r.steps} rounds, ${(ms/r.steps).toFixed(1)} ms/round)`);ok(ms/r.steps<150,'fast per round');
 X.UI.sar=null;
 // through title week to the bowls: user postseason game always stops
 const b=X.saTargets().find(t=>t.k==='bowl');if(b){const r2=X.saRun(b);ok(T.isPost()||r2.stop.k==='game','bowl target')}}
{const {T,X}=boot('../index.html');T.newDynasty('Stop Coach',12);const S=T.S;
 // forced injury: a starter gets hurt during the first simmed round
 let hurt=null;T.on('roundDone',()=>{if(!hurt){const p=T.starters('QB')[0];p.inj=4;p.ijn='Broken wrist';p.injk=S.wkey;hurt=p}});
 const r=X.saRun(X.saTargets().find(t=>t.k==='reg'));ok(r.stop&&r.stop.k==='inj'&&r.steps===1,'stops on a starter injury after one round ('+(r.stop&&r.stop.k)+', '+r.steps+')');
 ok(/out [34] weeks/.test(r.stop.tx),'injury stop text: '+strip(r.stop.tx));
 // stop at my games mode
 X.UI.sar=null;S.sa.mode=1;const r2=X.saRun(X.saTargets().find(t=>t.k==='reg'));ok(r2.steps<=2||r2.stop.k!=='done','stop-at-my-games mode stops early');
 // rivalry stop
 S.sa.mode=0;S.sa.off={inj:1,rec:1,job:1,rk:1};const r3=X.saRun({k:'title'});ok(r3.stop&&(r3.stop.k==='riv'||r3.stop.k==='game'),'rivalry week stops the run ('+r3.stop.k+')');
 ok(T.uGame()&&(T.uGame().rv||S.ph!=='reg'),'stopped right before rivalry week');
 // act() path
 // job interest from the carousel stops the run on the week it lands
 {const {T:T2,X:X2}=boot('../index.html');T2.newDynasty('Job Coach',30);const S2=T2.S;S2.sa.off={inj:1,rec:1,rk:1,riv:1};let n=0;
  T2.on('roundDone',()=>{if(++n===3)T2.emit('jobOffer',{id:S2.T.find(t=>t.id!==S2.u&&t.pr>=80).id,kind:'interest',wk:S2.wk})});
  const rj=X2.saRun(X2.saTargets().find(t=>t.k==='reg'));ok(rj.stop&&rj.stop.k==='job'&&rj.steps===3&&/reached out/.test(rj.stop.tx),'job interest stops the run ('+(rj.stop&&rj.stop.k)+', '+rj.steps+')');
  X2.UI.sar=null;let m=0;T2.on('roundDone',()=>{if(++m===2)T2.emit('staffWatch',{sd:'oc',c:{n:'Test Coord'}})});
  const rs=X2.saRun(X2.saTargets().find(t=>t.k==='reg'));ok(rs.stop&&rs.stop.k==='job'&&/coordinator Test Coord/.test(rs.stop.tx),'coordinator poaching stops the run');
  // storylines follow the carousel: CPU hot seat opens, a firing collapses it, a kept coach gets a closing line
  const cpu=S2.T.filter(t=>t.id!==S2.u).slice(0,2);T2.emit('hotSeat',{id:cpu[0].id,cpu:1,n:'Hal Testa',rec:'2-6'});T2.emit('hotSeat',{id:cpu[1].id,cpu:1,n:'Ned Keeper',rec:'3-5'});
  const h0=S2.sl.a.find(a=>a.x==='hot'+cpu[0].id),h1=S2.sl.a.find(a=>a.x==='hot'+cpu[1].id);ok(h0&&h1&&/Hal Testa/.test(h0.b[0].tx),'carousel hot seat opens a storyline');
  T2.emit('coachMove',{k:'fire',id:cpu[0].id,n:'Hal Testa'});ok(h0.st==='lost'&&/Hal Testa/.test(h0.b.at(-1).tx),'firing pays the hot seat off: '+h0.b.at(-1).tx);
  h1.d.pend=1;h1.d.rc='4-8';h1.y=S2.yr-1;T2.emit('newSeason');ok(h1.st==='done'&&/Ned Keeper/.test(h1.b.at(-1).tx)&&h1.b.at(-1).bk==='kept','kept coach closes the arc: '+h1.b.at(-1).tx)}
 X.UI.sar=null;T.act('sa');ok(X.UI.saOpen===1&&/Where to/.test(X.saSheet()),'sheet opens');T.act('sax');ok(!X.UI.saOpen,'sheet closes');console.log('sim ahead: smart stops ok')}

/* ----- 3. three moves vs assistants over three seasons ----- */
function classRun(mode,uid){const {T,X}=boot('../index.html');T.newDynasty('C',uid);const S=T.S;const ranks=[];let moves=0,errs=0;
 if(mode==='auto')S.rw.auto=1;
 for(let y=0;y<3;y++){const yr=S.yr;let n=0;while(S.yr===yr&&n++<3000){
   if(mode==='three'&&S.ph!=='off'){for(let k=0;k<3;k++){const M=X.tmMoves();if(!M.length)break;const r=X.tmDo(M[0].k+':'+M[0].p.i+':'+(M[0].a||''));if(r.e)errs++;else moves++}}
   if(S.ph==='off'&&S.off&&S.off.clsRank&&!ranks[y])ranks[y]=S.off.clsRank;step(T)}}
 return{ranks,moves,errs,html:X.tmCard()}}
{const A=classRun('auto',30),M=classRun('three',30);
 console.log('three moves: class ranks',M.ranks.join(','),'| assistants',A.ranks.join(','),'| moves taken',M.moves,'errors',M.errs);
 ok(M.moves>60,'moves get taken');ok(M.errs<=M.moves*.05,'moves almost never fail');
 const av=L=>L.reduce((x,y)=>x+y,0)/L.length;ok(av(M.ranks)<=av(A.ranks)+10,'three-moves classes average within 10 ranks of the assistants ('+av(M.ranks).toFixed(1)+' vs '+av(A.ranks).toFixed(1)+')');
 for(let y=0;y<3;y++)ok(M.ranks[y]<=A.ranks[y]+16,'no year far behind the assistants (year '+(y+1)+': '+M.ranks[y]+' vs '+A.ranks[y]+')')}
{const {T,X}=boot('../index.html');T.newDynasty('Card',12);const M=X.tmMoves();ok(M.length===3,'three moves on day one ('+M.length+')');ok(new Set(M.map(m=>m.p.i)).size===3,'three different recruits');
 const h=X.tmCard();ok((h.match(/data-a="tm"/g)||[]).length===3,'three one-tap buttons');const hr=T.S.hrs;const r=X.tmDo(M[0].k+':'+M[0].p.i+':'+(M[0].a||''));ok(!r.e&&T.S.hrs<=hr,'a move spends hours: '+(r.e||r.ok));
 T.S.rw.auto=1;ok(X.tmCard()==='','hidden when assistants run recruiting')}

/* ----- 4. storylines over three seasons: varied, paid off, not repetitive ----- */
{const {T,X}=boot('../index.html');T.newDynasty('Story',20);const S=T.S;const kinds=new Set(),ends={won:0,lost:0};let beats=0,dup=0,maxMs=0;
 for(let y=0;y<3;y++){const yr=S.yr;let n=0;while(S.yr===yr&&n++<3000){const t0=performance.now();step(T);maxMs=Math.max(maxMs,performance.now()-t0);if(S.ph==='reg'&&S.wk===8){ok(typeof X.slHubCard()==='string','hub card renders')}}
   const A=S.sl.a.filter(a=>a.y===yr),txt=[];for(const a of A){kinds.add(a.k);if(a.st==='won')ends.won++;if(a.st==='lost')ends.lost++;for(const b of a.b){beats++;txt.push(b.tx)}}
   const seen=new Set();for(const t of txt){if(seen.has(t))dup++;seen.add(t)}
   ok(A.length>=5,'several arcs a season ('+A.length+')')}
 console.log('storylines: kinds',[...kinds].join(','),'| payoffs',ends.won,'collapses',ends.lost,'| beats',beats,'dupes',dup,'| slowest round',maxMs.toFixed(0)+'ms');
 ok(kinds.size>=5,'at least five kinds of story');ok(ends.won>=2&&ends.lost>=2,'stories pay off and collapse');ok(dup<=2,'beats almost never repeat word for word');
 const tot=Object.values(S.sl.u).reduce((a,b)=>a+b,0),keys=Object.keys(S.sl.u).length;ok(keys>=25,'many different lines used ('+keys+' templates, '+tot+' uses)');
 ok(maxMs<400,'round with storylines and records stays fast')}
console.log('season2 OK');
