// Recruiting made easier (src/js/52-recruit-ease.js): specialists, softer dealbreakers, late pushes, smarter assistants.
// Usage: node tools/test-recruit-ease.mjs [--quick] [--save path/to/a/real/save.json]
//  1. Kickers and punters: enough in every class at sensible stars, and a modest weekly effort lands them over seasons.
//  2. Dealbreakers: a near miss is a slower pitch, not a wall (rates by gap, with and without a promise and a visit).
//  3. Late push: from outside the top 5 / top 3 / a verbal elsewhere it lands sometimes, not always (rates by stage).
//  4. Assistants: the weekly hours get spent, the class beats a simple greedy manual plan, a better staff does better.
//  5. Saves: the upgrade fills the new fields and is idempotent (new game, v1 save, and a real save if given).
import {readFileSync,existsSync} from 'node:fs';import {execFile} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {boot,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),quick=process.argv.includes('--quick'),me=fileURLToPath(import.meta.url);
const sv=process.argv.indexOf('--save'),SAVE=sv>0?process.argv[sv+1]:null;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL '+m)}else console.log('ok   '+m)},say=m=>console.log('     '+m),f2=x=>(x*100).toFixed(0)+'%';
const PC={sm:1,dm:2,fam:4,house:8};const used=S=>{let pl=0,sp=0;for(const p of S.pool){pl+=(p.ac?PC[p.ac]:0)+(p.sl?(p.sl.t==='hard'?6:3):0)+(p.sw?5:0);sp+=p.hw||0}return (pl+sp)/Math.max(1,pl+sp+S.hrs)};
const mk=(seed,school)=>{const B=boot(html,seed),T=B.T;T.newDynasty('A',0);const id=T.S.T.find(t=>t.n===school).id;T.newDynasty('A',id);return T};
// play recruiting weeks of the current season (and its offseason weeks) with a policy run before each week
function season(T,policy,{offWeeks=true,stopAtOff=false}={}){const yr=T.S.yr;let g=0;
  while(T.S.yr===yr&&g++<3000){const S=T.S;
    if(S.ph==='off'){if(stopAtOff)return;if(T.isOffRec()){if(!offWeeks){T.nationalSigningDay();continue}if(S.rw.os.wk<4){policy(T);T.recruitWeek()}else T.nationalSigningDay();continue}
      if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}
    if(!S.live)policy(T);if(T.uGame())T.act('sim');else T.completeRound()}}

/* ---- worker modes (run in parallel child processes) ---- */
const mode=process.argv[2];
if(mode==='--kp'){// a coach who only spends a few hours a week on one kicker and one punter: offer, camp, a family call a week
  const seed=+process.argv[3],T=mk(seed,process.argv[4]),out=[];let hrsMax=0;
  const pol=T=>{const S=T.S;S.rw.auto=0;let h=0;for(const pos of ['K','P']){if(S.pool.some(p=>p.p===pos&&p.cm===S.u))continue;
      for(const q of S.pool)if(q.b&&q.p===pos&&(q.lo||(q.cm!=null&&q.cm!==S.u)))T.boardDrop(q);
      let p=S.pool.find(q=>q.b&&q.p===pos&&q.cm==null&&!q.sn&&!q.lo);
      if(!p){p=S.pool.filter(q=>q.p===pos&&!q.tp&&!q.b&&q.st<=3&&q.cm==null&&!q.sn&&!q.lo&&!T.posFull(q)).sort((a,b)=>(b.st-T.dbGap(b)/4-T.ranks(b)[0].v/T.th(b)*2)-(a.st-T.dbGap(a)/4-T.ranks(a)[0].v/T.th(a)*2))[0];if(!p)continue;if(T.boardAdd(p))continue}
      T.doOffer(p);T.doCamp(p);if(!p.ac)T.setContact(p,'fam');h+=T.planCost(p)+(p.hw||0)}
    hrsMax=Math.max(hrsMax,h)};
  for(let y=0;y<3;y++){const yr=T.S.yr,room={K:!T.posFull({p:'K',cm:null}),P:!T.posFull({p:'P',cm:null})};season(T,pol);
    const got=T.S.ros.filter(x=>x.rid!=null&&x.y===1&&(x.p==='K'||x.p==='P'));out.push({yr,room,K:got.some(x=>x.p==='K'),P:got.some(x=>x.p==='P'),st:got.map(x=>x.st)})}
  console.log(JSON.stringify({seed,out,hrsMax}));process.exit(0)}
if(mode==='--db'){// four 3-star targets with a dealbreaker set at a given gap; a normal manual plan on each
  const seed=+process.argv[3],gap=+process.argv[4],fix=process.argv[5]==='1',T=mk(seed,'Kansas'),S=T.S;S.rw.auto=0;
  const tg=S.pool.filter(p=>p.st===3&&!p.tp&&!T.spec(p)&&p.cm==null&&!T.posFull(p)).sort((a,b)=>a.i-b.i).slice(0,4);
  for(const p of tg){p.db={k:'aca',m:T.gradeNum(S.u,'aca',p)+gap};T.boardAdd(p);p.sc=1;T.doOffer(p)}
  const pol=T=>{const S=T.S;S.rw.auto=0;for(const p of tg){if(!T.S.pool.includes(p)||p.sn||p.lo||p.cm===S.u)continue;if(fix){T.doPromise(p);if(T.visitCtx().ok)T.doVisit(p)}
    if(!p.ac)T.setContact(p,'fam');if(!p.sl)T.setSell(p,'soft',p.mo[0])}};
  season(T,pol,{stopAtOff:true});console.log(JSON.stringify({seed,gap,fix,n:tg.length,won:tg.filter(p=>p.cm===S.u).length,eff:tg.map(p=>T.dbGap(p))}));process.exit(0)}
if(mode==='--push'){// work a wide board lightly so cuts happen around us; push at every lockout
  const seed=+process.argv[3],T=mk(seed,process.argv[4]),S=T.S,res=[];
  const pol=T=>{const S=T.S;S.rw.auto=0;
    for(const p of S.pool)if(p.b&&p.lo&&!p.sn&&!T.pushWhy(p)){const st=p.sg,all=(p.i%2)===1,odds=T.pushOdds(p,all);S.hrs+=6;if(all)S.pts=(S.pts||0)+T.pushCash(p);
      const e=T.latePush(p,all);if(!e){const r=T.pushRes();res.push({st:p.cm!=null&&st>=2?3:st,all,odds,won:r.won,back:r.won?!p.lo&&T.ranks(p).some(x=>x.id===S.u):true})}}
    for(const p of S.pool)if(p.b&&p.sn&&p.cm!==S.u)T.boardDrop(p);
    if(S.rw.w<6){const av=S.pool.filter(p=>!p.b&&!p.lo&&p.cm==null&&!p.sn&&!p.tp&&p.st>=3).sort((a,b)=>b.st-a.st);for(const p of av){if(S.pool.filter(q=>q.b).length>=35)break;T.boardAdd(p)}}
    for(const p of S.pool)if(p.b&&!p.lo&&!p.sn&&!p.ac&&S.hrs>=1)T.setContact(p,'sm')};
  season(T,pol,{stopAtOff:true});console.log(JSON.stringify({seed,res,cpu:T.classRanks().filter(x=>x.id!==S.u&&x.k>0).length,N:S.T.length}));process.exit(0)}
if(mode==='--as'){// assistants (or a greedy manual plan) for two seasons; staff grades set to G (0 = as generated)
  const seed=+process.argv[3],school=process.argv[4],pol=process.argv[5],G=+process.argv[6],T=mk(seed,school),out=[],use=[];
  const setG=()=>{const tr=T.S.staff&&T.S.staff.tr;if(tr&&G)for(const k in tr)if(tr[k])tr[k].g=G};setG();T.on('newSeason',setG);
  const greedy=T=>{const S=T.S,u=S.u,lim=Math.round(T.S.T[u].pr/20);for(const p of S.pool)if(p.b&&(p.lo||(p.sn&&p.cm!==u)))T.boardDrop(p);
    const need=T.needMap(),av=S.pool.filter(p=>!p.b&&!p.lo&&p.cm==null&&!p.sn&&!p.tp&&p.st<=lim).sort((a,b)=>(b.st-a.st)||((need[b.p]>0)-(need[a.p]>0)));
    for(const p of av){if(S.pool.filter(q=>q.b).length>=35)break;T.boardAdd(p)}
    const bd=S.pool.filter(p=>p.b&&!p.lo&&!p.sn).sort((a,b)=>b.st-a.st||b.ui-a.ui);for(const p of bd)T.setPlan(p,{ac:0,sl:0,sw:0});
    for(const p of bd)if(!p.of&&p.cm==null)T.doOffer(p);for(const p of bd)if(p.sc<1&&S.hrs>20)T.doScout(p);if(T.visitCtx().ok)for(const p of bd)if(p.cm!==u)T.doVisit(p);
    for(const p of bd){if(p.cm===u){T.setContact(p,'sm');continue}if(S.hrs<11)break;T.setContact(p,'house');if(p.sc>=1&&T.gradeNum(u,p.mo[0],p)>=74)T.setSell(p,'soft',p.mo[0])}
    for(const p of bd)if(!p.ac&&S.hrs>=2)T.setContact(p,'dm')};
  let rk=0;T.on('signingDone',()=>{rk=T.S.rw.os.rank});const run=T=>{T.S.rw.auto=0;if(pol==='greedy')greedy(T);else T.autoRecruit();use.push(used(T.S))};
  for(let y=0;y<2;y++){season(T,run);const os=T.S.rw;const cm=T.S.ros.filter(x=>x.rid!=null&&x.y===1);out.push({rank:rk,n:cm.length,st:cm.reduce((a,x)=>a+x.st,0),o:cm.reduce((a,x)=>a+x.o,0)})}
  console.log(JSON.stringify({seed,out,use:use.reduce((a,b)=>a+b,0)/use.length,lo:Math.min(...use)}));process.exit(0)}

/* ---- main ---- */
const kid=(...a)=>new Promise((res,rej)=>execFile(process.execPath,[me,...a],{maxBuffer:1<<24},(e,o,se)=>e?rej(new Error(se||e.message)):res(JSON.parse(o.trim().split('\n').pop()))));
const par=async(jobs,n=6)=>{const out=[];let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<jobs.length){const k=i++;out[k]=await kid(...jobs[k])}}));return out};
const t0=Date.now();

// ---- 1. specialists ----
{const T=mk(3,'Kansas'),S=T.S,kp=S.pool.filter(p=>T.spec(p)&&!p.tp),want=Math.round(S.T.length*.2);
  ok(['K','P'].every(pos=>kp.filter(p=>p.p===pos).length>=want),`every class has at least ${want} kickers and ${want} punters (K ${kp.filter(p=>p.p==='K').length}, P ${kp.filter(p=>p.p==='P').length})`);
  ok(kp.filter(p=>p.st<=3).length/kp.length>=.85,`specialists are mostly 1-3 stars (${f2(kp.filter(p=>p.st<=3).length/kp.length)})`);
  const k=kp.find(p=>p.st===3),q=S.pool.find(p=>p.st===3&&!T.spec(p)&&!p.tp);ok(T.th(k)<T.th(q)*.7,`a 3-star kicker needs ${T.th(k)} interest to a 3-star at another spot's ${T.th(q)}`);
  ok(Object.keys(k.ci).length<=3,'only three schools start on a specialist');
  const o0=T.offersOut();T.boardAdd(k);T.doOffer(k);ok(T.offersOut()===o0,'a specialist offer does not use up the offer count');
  ok(T.posCap('K')===2&&T.posCap('P')===2,'you may carry two kickers and two punters (a starter and his successor)');
  const h=S.hrs,u0=k.ui;ok(!T.doCamp(k)&&S.hrs===h-T.CAMP_H&&k.ui>u0+T.th(k)*.2&&k.sc>=2&&k.cp===1,`a ${T.CAMP_H}h specialist camp: +${Math.round((k.ui-u0)/T.th(k)*100)}% interest and his full report`);
  ok(T.doCamp(k)!=='','one camp per specialist');ok(/Camp/.test(T.prospectSheet(k))&&/Specialist/.test(T.prospectSheet(k)),'his page shows the camp');
  T.UI.pg='recruit';T.UI.rt='board';T.UI.rpid=null;const v=T.recruitView();ok(/data-a="rspec"/.test(v),'the board has a K/P quick filter');T.recruitAct('rspec');ok(T.UI.rp==='KP'&&T.UI.rt==='find',"tapping K/P opens the search pool on specialists");
  const f=T.recruitView(),rows=(f.match(/class="rpos"><b>(\w+)</g)||[]).map(x=>x.slice(-1)==='K'||x.endsWith('>P'));ok(rows.length>5&&/class="rpos"><b>K</.test(f)&&!/class="rpos"><b>(QB|RB|WR|OL|DL|LB|CB|TE|S)</.test(f),'the K/P filter lists only kickers and punters');T.recruitAct('rspec')}
{const jobs=[];for(const s of quick?[1,2,3]:[1,2,3,4,5,6])for(const sc of ['Kansas','Ohio'])jobs.push(['--kp',s,sc]);const R=await par(jobs);
  const all=R.flatMap(r=>r.out),hm=Math.max(...R.map(r=>r.hrsMax)),aK=all.filter(x=>x.room.K),aP=all.filter(x=>x.room.P);const kr=aK.filter(x=>x.K).length/aK.length,pr=aP.filter(x=>x.P).length/aP.length;
  say(`a coach spending at most ${hm}h a week on one kicker and one punter: kicker landed in ${f2(kr)} of ${aK.length} seasons with a spot open, punter in ${f2(pr)} of ${aP.length}`);
  ok(kr>=.7&&pr>=.7,'modest effort lands a kicker and a punter most seasons');ok(hm<=14,`about ${hm/2}h a week each, well under the ${12}h plan a top target takes`)}

// ---- 2. dealbreakers ----
{const T=mk(4,'Kansas'),S=T.S,p=S.pool.find(q=>q.st===3&&!q.tp&&q.cm==null&&!T.spec(q)),g=T.gradeNum(S.u,'aca',p);
  p.db={k:'aca',m:g};ok(T.dbGap(p)===0&&T.dbMul(p)===1,'a met dealbreaker costs nothing');
  p.db.m=g+3;ok(T.dbGap(p)===3&&T.dbPass(p)&&Math.abs(T.dbMul(p)-.85)<1e-9,'3 short: he can still commit, the pitch lands 15% softer');
  p.db.m=g+12;ok(!T.dbPass(p)&&T.dbMul(p)<=.45,'12 short: no commitment until the gap closes');
  T.boardAdd(p);p.sc=1;const h=S.hrs;ok(!T.doPromise(p)&&p.dbo===T.DB_PROM&&S.hrs===h-3&&T.dbGap(p)===12-T.DB_PROM,`a promise (3h + ${T.promCash(p)} fund) closes ${T.DB_PROM} points`);ok(T.doPromise(p)!=='','one promise per prospect');
  p.v=1;ok(T.dbGap(p)===12-T.DB_PROM-T.DB_VIS&&T.dbPass(p),'his official visit closes 3 more: now within reach');
  const sh=T.prospectSheet(p);T.UI.rpt='rep';const rep=T.prospectSheet(p);ok(/Dealbreaker 4 short/.test(sh)&&/Ways past his dealbreaker/.test(rep)&&/4 short: he can still commit/.test(rep),'his page says how far short you are and what gets you past it')}
{const seeds=quick?[1,2,3,4,5,6]:[1,2,3,4,5,6,7,8,9,10],cases=[[0,0],[3,0],[5,0],[10,0],[10,1]],jobs=[];for(const [g,fx] of cases)for(const s of seeds)jobs.push(['--db',s,g,fx]);const R=await par(jobs);
  const rate=(g,fx)=>{const L=R.filter(r=>r.gap===g&&r.fix===!!fx);return L.reduce((a,r)=>a+r.won,0)/L.reduce((a,r)=>a+r.n,0)},r={};for(const [g,fx] of cases)r[g+'/'+fx]=rate(g,fx);
  say(`3-star targets landed in a season with a family call and a soft sell: dealbreaker met ${f2(r['0/0'])}, 3 short ${f2(r['3/0'])}, 5 short ${f2(r['5/0'])}, 10 short ${f2(r['10/0'])}, 10 short with a promise and a visit ${f2(r['10/1'])}`);
  ok(r['3/0']>=.5*r['0/0']&&r['3/0']>0,'a near miss (3 short) is still landable');ok(r['5/0']>0,'5 short is still landable');
  ok(r['10/0']<r['3/0'],'a big miss is much harder');ok(r['10/1']>r['10/0'],'a promise and a visit get you past a big miss')}

// ---- 3. late push ----
{const T=mk(5,'Kansas'),S=T.S,p=S.pool.find(q=>q.st===3&&!q.tp&&q.cm==null&&!T.spec(q));
  p.lo=1;p.sg=2;p.ui=10;ok(!T.boardAdd(p)&&p.b===1,'a prospect who cut you can still go on your board, for a late push');
  const o1=T.pushOdds(p,0),o2=T.pushOdds(p,1);p.sg=1;const o0=T.pushOdds(p,0);p.sg=3;const o3=T.pushOdds(p,0);p.sg=2;
  ok(o0>o1&&o1>o3&&o2>o1&&o2<=55&&o1<=40,`odds shrink with the stage (top 5 ${o0}%, top 3 ${o1}%, verbal elsewhere ${o3}%) and an all-in push adds (${o2}%)`);
  const s=T.prospectSheet(p);ok(/Late push/.test(s)&&new RegExp(o1+'%').test(s)&&/All-in/.test(s),'his page shows both pushes with their odds');
  const h=S.hrs;S.hrs=Math.max(S.hrs,10);T.latePush(p,0);ok(p.lp===2,'the push is spent at this stage');ok(/made your late push/.test(T.pushWhy(p)),'one push per stage');
  if(!p.lo)ok(T.ranks(p).some(x=>x.id===S.u)&&T.ranks(p).length<=3,'a push that lands puts you back on his top 3');
  const q=S.pool.find(x=>x.sn===0&&x.st===2&&!x.tp&&x!==p);q.lo=1;q.sn=1;ok(/locked in/.test(T.pushWhy(q)),'hard commits stay closed');q.sn=0;q.lo=0}
{const jobs=[];for(const s of quick?[1,2,3,4,5,6]:[1,2,3,4,5,6,7,8,9,10,11,12])for(const sc of ['Kansas','Michigan'])jobs.push(['--push',s,sc]);const R=await par(jobs);
  const all=R.flatMap(r=>r.res),by=(st,a)=>{const L=all.filter(x=>x.st===st&&x.all===a);return{n:L.length,w:L.filter(x=>x.won).length,o:L.reduce((s,x)=>s+x.odds,0)/Math.max(1,L.length)}};
  const lines=[];for(const st of [1,2,3])for(const a of [false,true]){const b=by(st,a);lines.push(`${['','top 5','top 3','verbal elsewhere'][st]}${a?' all-in':''}: ${b.w}/${b.n} (${b.n?f2(b.w/b.n):'-'}, shown ${b.o.toFixed(0)}%)`)}
  say('late pushes from outside the list: '+lines.join(' · '));
  const W=all.filter(x=>x.won).length/all.length,sh=all.reduce((a,x)=>a+x.odds,0)/all.length/100;
  ok(all.length>=40,`enough pushes measured (${all.length})`);ok(W>.05&&W<.5,`pushes land sometimes, not always (${f2(W)} overall, shown odds average ${f2(sh)})`);
  ok(Math.abs(W-sh)<.1,'the landed rate matches the odds shown');ok(all.every(x=>x.back),'every push that landed put you back on his list');
  const s1=by(1,false),s2=by(2,false);if(s1.n>=10&&s2.n>=10)ok(s1.w/s1.n>=s2.w/s2.n-.05,'a push at the top 5 does at least as well as one at the top 3');
  ok(R.every(r=>r.cpu>=r.N*.8),'CPU schools still sign full classes')}

// ---- 4. assistants ----
{const seeds=quick?[11,23,37]:[11,23,37,41,53,67],jobs=[],cfg=[['Kansas','auto',0],['Kansas','greedy',0],['Kansas','auto',55],['Kansas','auto',85],['Michigan','auto',0],['Michigan','greedy',0]];
  for(const [sc,pl,g] of cfg)for(const s of seeds)jobs.push(['--as',s,sc,pl,g]);const R=await par(jobs);const res={};
  cfg.forEach(([sc,pl,g],i)=>{const L=R.slice(i*seeds.length,(i+1)*seeds.length),C=L.flatMap(r=>r.out),n=C.reduce((a,x)=>a+x.n,0);
    res[sc+pl+g]={rank:C.reduce((a,x)=>a+x.rank,0)/C.length,n:n/C.length,st:C.reduce((a,x)=>a+x.st,0)/Math.max(1,n),o:C.reduce((a,x)=>a+x.o,0)/Math.max(1,n),use:L.reduce((a,r)=>a+r.use,0)/L.length}});
  for(const k in res){const r=res[k];say(`${k.padEnd(16)} class rank ${r.rank.toFixed(1).padStart(5)} · ${r.n.toFixed(1)} signees · ${r.st.toFixed(2)} stars · ${r.o.toFixed(1)} ovr · hours used ${f2(r.use)}`)}
  ok(res.Kansasauto0.use>=.9,`the assistants spend the weekly hours (${f2(res.Kansasauto0.use)} at Kansas, ${f2(res.Michiganauto0.use)} at Michigan, where a full class leaves offseason hours idle)`);
  ok(res.Kansasauto0.rank<res.Kansasgreedy0.rank&&res.Kansasauto0.n>res.Kansasgreedy0.n,'the assistants out-recruit a simple greedy manual plan at Kansas');
  ok(res.Michiganauto0.rank<=res.Michigangreedy0.rank+.5,'and at Michigan');
  ok(res.Kansasauto85.rank<res.Kansasauto55.rank&&res.Kansasauto85.n>=res.Kansasauto55.n,'a staff of 85s recruits better than a staff of 55s')}

// ---- 5. saves ----
{const T=mk(6,'Kansas'),S=T.S;ok(S.pool.every(p=>p.dbo===0&&p.lp===-1&&p.cp===0),'a new game has the new prospect fields');
  const j=JSON.stringify(S),a=T.upgradeSave(JSON.parse(j)),b=T.upgradeSave(JSON.parse(JSON.stringify(a)));ok(JSON.stringify(a.pool)===JSON.stringify(b.pool)&&a.pool.length===S.pool.length,'the upgrade is idempotent');
  const old=JSON.parse(j);for(const p of old.pool){delete p.dbo;delete p.lp;delete p.cp}old.pool=old.pool.filter(p=>!(p.p==='K'||p.p==='P'));const u=T.upgradeSave(old),n=u.pool.length;
  ok(u.pool.every(p=>p.dbo===0&&p.lp===-1&&p.cp===0),'an older save gains the fields');ok(['K','P'].every(x=>u.pool.filter(p=>p.p===x).length>=Math.round(u.T.length*.2)),'and a class under way gets its specialists');
  ok(T.upgradeSave(JSON.parse(JSON.stringify(u))).pool.length===n,'only once')}
{const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8'),O=boot(v1,5);O.T.newDynasty('Old Coach',3);for(let i=0;i<5;i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}
  const B=boot(html,5);B.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);const T=B.T;T.S=T.loadLocal();ok(T.S&&T.S.pool.every(p=>p.lp===-1&&p.dbo===0),'a v1 save mid-season loads with the new fields');
  const twice=T.upgradeSave(JSON.parse(JSON.stringify(T.S)));ok(JSON.stringify(twice.pool)===JSON.stringify(T.S.pool),'and upgrading it again changes nothing');
  T.S.rw.auto=1;season(T,()=>{});ok(T.S.ros.some(x=>x.rid!=null&&x.y===1),'it plays on and signs a class')}
const real=SAVE||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
if(existsSync(real)){const B=boot(html,9),T=B.T;let j=JSON.parse(readFileSync(real,'utf8'));if(j.S)j=j.S;const bd0=(j.pool||[]).filter(p=>p.b).map(p=>[p.i,p.cm,p.of]),cm0=(j.pool||[]).filter(p=>p.cm===j.u).map(p=>p.i);
  T.S=T.upgradeSave(j);const S=T.S;ok(!!S&&S.pool.length>=bd0.length,'the real save loads ('+S.T[S.u].n+', '+S.yr+', phase '+S.ph+')');
  ok(bd0.every(([i,cm,of])=>{const p=S.pool.find(x=>x.i===i);return p&&p.b===1&&p.cm===cm&&p.of===of}),`its board carries over (${bd0.length} prospects)`);
  ok(cm0.every(i=>S.pool.find(x=>x.i===i).cm===S.u),`its class carries over (${cm0.length} commits)`);
  const kp=S.pool.filter(p=>T.spec(p)&&p.cm==null&&!p.sn&&!p.lo).length;say(`open kickers and punters on the board's pool now: ${kp}`);
  T.UI.pg='recruit';T.UI.rt='board';T.UI.rpid=null;ok(/prw/.test(T.recruitView()),'its board renders');
  let rk=0;T.on('signingDone',()=>{rk=T.S.rw.os.rank});const use=[];const yr=S.yr;season(T,T=>{T.S.rw.auto=0;T.autoRecruit();use.push(used(T.S))});ok(T.S.yr===yr+1,'it plays on into the next season');
  const cl=T.S.ros.filter(x=>x.rid!=null&&x.y===1);say(`real save: signed ${cl.length} (${cl.filter(x=>x.st>=4).length} 4-5★, class #${rk}), assistants used ${f2(use.reduce((a,b)=>a+b,0)/use.length)} of the hours across ${use.length} weeks`)}
else say('real save not found, skipped');
console.log(`(${((Date.now()-t0)/1000).toFixed(0)}s)`);console.log(fails?'FAILED '+fails:'recruit ease OK');process.exit(fails?1:0);
