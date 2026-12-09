// Recruiting test: plays several seasons with an automated recruiting policy and checks the loop.
// Usage: node tools/test-recruiting.mjs [seasons]
import {T} from './smoke.mjs';
const n=+(process.argv[2]||4);let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const COST={sm:1,dm:2,fam:4,house:8};
const chk=w=>{const S=T.S;ok(S.hrs>=0&&Number.isFinite(S.hrs),'hours negative/NaN '+w+' '+S.hrs);
  for(const p of S.pool){if(!Number.isFinite(p.ui)||p.ui<0){ok(0,'bad ui '+w);break}
    if(p.b&&(p.ac?COST[p.ac]:0)+(p.sl?(p.sl.t==='hard'?6:3):0)+(p.sw?5:0)+(p.hw||0)>12){ok(0,'per-prospect cap broken '+w);break}}
  ok(S.pool.filter(p=>p.b).length<=35,'board over 35 '+w);ok(S.pool.filter(p=>p.vw&&p.vw===S.rw.w).length<=4,'more than 4 visits '+w)};
const offNext=()=>{if(T.S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay')};
T.newDynasty('Test Coach',14);
// hand-played first week through the UI actions
{const S=T.S,h0=S.hrs;ok(h0>0,'no hours at start');const p=S.pool.find(x=>x.st===3);
  T.act('rb',p.i);ok(p.b===1,'add to board');T.act('rsc',p.i);ok(p.sc===1,'scout step');T.act('ro',p.i);ok(p.of===1&&p.ui>0,'offer');
  T.act('rct',p.i+':fam');ok(p.ac==='fam','contact set');T.act('rsm','soft');T.act('rsl',p.i+':'+p.mo[0]);ok(p.sl&&p.sl.k===p.mo[0],'soft sell set');
  ok(S.hrs===h0-10,'hours accounting '+S.hrs+' vs '+(h0-10));T.act('rct',p.i+':house');ok(p.ac==='fam'&&S.hrs===h0-10,'cap of 12h should block send the house');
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
for(const v of T.views()){try{v(T.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))ok(0,'view '+v.name+': '+e.message)}}
console.log('flips seen',flips,'· slowest week',maxMs+'ms');ok(maxMs<150,'week too slow');
console.log(fails?'FAILED '+fails:'recruiting OK');process.exit(fails?1:0);
