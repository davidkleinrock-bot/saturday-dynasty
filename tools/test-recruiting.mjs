// Recruiting test: plays several seasons with an automated recruiting policy and checks the loop.
// Usage: node tools/test-recruiting.mjs [seasons] [file to dump the mid-season v1 save into]
import {T} from './smoke.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import vm from 'node:vm';
const n=+(process.argv[2]||4);let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const COST={sm:1,dm:2,fam:4,house:8};
const chk=w=>{const S=T.S;ok(S.hrs>=0&&Number.isFinite(S.hrs),'hours negative/NaN '+w+' '+S.hrs);
  for(const p of S.pool){if(!Number.isFinite(p.ui)||p.ui<0){ok(0,'bad ui '+w);break}
    if(p.b&&(p.ac?COST[p.ac]:0)+(p.sl?(p.sl.t==='hard'?6:3):0)+(p.sw?5:0)>12){ok(0,'per-prospect cap broken '+w);break}}
  ok(S.pool.filter(p=>p.b).length<=35,'board over 35 '+w);ok(S.pool.filter(p=>p.vw&&p.vw===S.rw.w).length<=4,'more than 4 visits '+w)};
const offNext=()=>{if(T.S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay')};
T.newDynasty('Test Coach',14);
// hand-played first week through the UI actions
{const S=T.S,h0=S.hrs;ok(h0>0,'no hours at start');const p=S.pool.find(x=>x.st===3);
  T.act('rb',p.i);ok(p.b===1,'add to board');T.act('rsc',p.i);ok(p.sc===1,'scout step');T.act('ro',p.i);ok(p.of===1&&p.ui>0,'offer');
  T.act('rct',p.i+':fam');ok(p.ac==='fam','contact set');T.act('rsm','soft');T.act('rsl',p.i+':'+p.mo[0]);ok(p.sl&&p.sl.k===p.mo[0],'soft sell set');
  ok(S.hrs===h0-10,'hours accounting '+S.hrs+' vs '+(h0-10));T.act('rct',p.i+':house');ok(p.ac==='house'&&S.hrs===h0-14,'send the house');p.sg=1;T.act('rsm','hard');T.act('rsl',p.i+':'+p.mo[0]);ok(p.sl.t==='soft'&&S.hrs===h0-14,'12h plan cap should block a hard sell on top of the house');p.sg=0;T.act('rsm','soft');
  T.act('rfav',p.i);ok(p.fav===1,'favourite');T.act('ropen',p.i);ok(/Weekly contact/.test(T.prospectSheet(p)),'sheet renders');T.act('rclose');chk('manual')}
let maxMs=0,flips=0,visits=0,early=0;const stages=new Set();
for(let y=0;y<n;y++){const yr=T.S.yr;let guard=0,sawESD=false;
  while(T.S.yr===yr&&guard++<400){const S=T.S;
    if(S.ph==='off'){
      if(!T.isOffRec()){offNext();continue}
      ok(S.pool.some(p=>p.tp),'no transfer portal in offseason');T.autoRecruit();chk('off auto');T.act('rnext');chk('off week');
      if(S.rw.os.wk>=4){T.act('rnsd');ok(S.rw.os.done===1,'NSD did not finish');ok(S.ros.length<=70,'roster too big '+S.ros.length);
        const cm=S.pool.filter(p=>p.cm===S.u);ok(cm.length>0,'user signed nobody in '+yr);ok(cm.every(p=>p.sn&&p.sd&&p.en),'unsigned/unenrolled commit after NSD');ok(cm.every(p=>S.ros.some(x=>x.rid===p.i)),'signee missing from roster');
        ok(cm.every(p=>S.ros.find(x=>x.rid===p.i).dt===p.dt),'dev trait not carried to roster');
        const cr=T.classRanks(),cpu=cr.filter(x=>x.id!==S.u&&x.k>0).length;ok(cpu>=S.T.length*.8,'few CPU classes: '+cpu);
        for(const p of cm)T.act('rrev',p.i);ok(cm.every(p=>S.rw.rv[p.i]),'reveal');ok(/National signing day/.test(T.signingStep(S.off,'')),'signing step view');
        console.log(' ',yr,'class',cm.length,'rank #'+S.rw.os.rank,'stars',cm.map(p=>p.st).sort().reverse().join(''),'transfers',cm.filter(p=>p.tp).length,'late',S.rw.os.late,'walk',S.rw.os.walk,'early',early,
          '| cpu classes',cpu,'best',S.T[cr[0].id].n,'| unsigned',S.pool.filter(p=>p.cm==null).length+'/'+S.pool.length,'| roster',S.ros.length)}
      continue}
    T.autoRecruit();chk('auto');
    if(guard===3)T.views().find(v=>v.name==='recruitView')();
    const g=T.uGame(),t0=Date.now();if(g)T.act('sim');else T.completeRound();maxMs=Math.max(maxMs,Date.now()-t0);chk('week');
    for(const p of T.S.pool){stages.add(p.sg);if(p.v&&p.b)visits++}
    if(T.S.rw.esd&&!sawESD&&T.S.ph!=='off'){sawESD=true;early=T.S.rw.esdN}
    flips+=T.S.rw.sum.filter(x=>/[Ff]lipped/.test(x.tx)).length}
  ok(sawESD,'no early signing day in '+yr)}
ok([0,1,2,3,4].every(s=>stages.has(s)),'stages seen: '+[...stages]);ok(visits>0,'no visits happened');
// a lazy coach: assistants on, never opens the tab, clicks straight through the offseason
T.S.rw.auto=1;{const yr=T.S.yr;let g=0;while(T.S.yr===yr&&g++<400){if(T.S.ph==='off'){offNext();continue}if(T.uGame())T.act('sim');else T.completeRound();chk('assist')}
  ok(T.S.ros.some(x=>x.rid!=null&&x.y===1),'assistants signed nobody')}
// a v1 save with a working board, loaded mid-season: offers and interest carry over and the tab works
{const boot=file=>{const html=readFileSync(new URL(file,import.meta.url),'utf8'),code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),store={};
    const c={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};c.globalThis=c;c.window=c;vm.createContext(c);vm.runInContext(code,c);
    const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});c.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return{T:c.__T,store}};
  const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',12);const O=old.T;
  for(let w=0;w<5;w++){const tg=O.S.pool.filter(p=>p.cm==null&&p.st<=3).slice(0,8);for(const p of tg){if(!p.b)O.act('rb',p.i);O.act('ro',p.i);O.act('rc',p.i)}O.act('rsc',tg[0].i);if(O.uGame())O.act('sim');else O.completeRound()}
  const j=JSON.stringify(O.S),was=JSON.parse(j).pool.filter(p=>p.b).map(p=>[p.i,p.of,p.ui,p.cm]);ok(was.length>=6,'v1 board built');
  if(process.argv[3])writeFileSync(process.argv[3],j);
  const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=j;const N=nu.T;N.S=N.loadLocal();ok(N.S&&N.S.rw,'v1 save upgraded with recruiting state');
  for(const [i,of,ui,cm] of was){const p=N.S.pool.find(x=>x.i===i);ok(p&&p.b===1&&p.of===of&&p.ui===ui&&p.cm===cm,'v1 board entry kept');ok(p.mo.length===3&&p.db&&p.dt!=null&&p.sg!=null,'v1 prospect upgraded')}
  ok(N.S.hrs>=0,'v1 hours');N.UI.pg='recruit';N.UI.rt='board';const rv=N.views().find(v=>v.name==='recruitView');ok(/prw/.test(rv()),'v1 board renders');const p0=N.S.pool.find(x=>x.b&&x.cm==null);ok(/Weekly contact/.test(N.prospectSheet(p0)),'v1 prospect sheet');
  N.act('rct',p0.i+':dm');ok(p0.ac==='dm','v1 prospect takes a weekly action');
  const yr=N.S.yr;let g=0;while(N.S.yr===yr&&g++<300){if(N.S.ph==='off'){if(N.isOffRec()){N.autoRecruit();N.act('rnext');if(N.S.rw.os.wk>=4)N.act('rnsd');continue}if(N.S.off.step<N.offSteps().length-1)N.act('next');else N.act('stay');continue}
    N.autoRecruit();rv();if(N.uGame())N.act('sim');else N.completeRound();ok(N.S.hrs>=0,'v1 hours never negative')}
  ok(N.S.yr===yr+1&&N.S.ros.some(x=>x.rid!=null),'v1 save finished its season and signed a class')}
for(const v of T.views()){try{v(T.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))ok(0,'view '+v.name+': '+e.message)}}
console.log('flips seen',flips,'· slowest week',maxMs+'ms');ok(maxMs<225,'week too slow'); /* 150 ms for the 72-school league; the 137-school real league (2026 realignment) has twice the games a week and is allowed 1.5x */
console.log(fails?'FAILED '+fails:'recruiting OK');process.exit(fails?1:0);
