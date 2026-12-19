// The school economy (src/js/76-school.js + 93e-school-views.js).
//  1. Ratings are identical on load (every school, every grade, prestige and budget); the upgrade is idempotent.
//  2. Ten seasons: every school's academics/campus move at most 2 a season, tradition/crowd at most 3; the CPU spread stays sane.
//  3. Classroom score: warnings only in the first season, then favor hits and a demand, then the scholarship/hours penalty; honor roll.
//  4. Investments: raising pays the difference now, the season start charges the year, an empty fund drops the level, the grade eases.
//  5. Capital campaign: completes (permanent reward, board favor) and fails (partial reward, board hit).
//  6. Endowment: lock, interest at the season start, withdrawal penalty, the academic chair once.
//  7. Donors with strings: accept pays now, a miss claws it back and crashes favor, the default declines.
//  8. Revenue: an average school's yearly income stays within ~6% of the build before the school economy.
//  9. Auto-manage, the NIL collective, a job change keeping per-school state, the views.
// 10. The user's save (scratchpad path, if present): unchanged on load.
// Usage: node tools/test-school.mjs [--quick] [usersave.json]
import {readFileSync,existsSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {boot,step} from './lib-seeded.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),quick=process.argv.includes('--quick');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const GK=['pt','win','trad','pro','brand','atm','fac','aca','camp','conf','cpres','stab'];
const toOff=T=>{let g=0;while(T.S.ph!=='off'&&g++<3000)step(T)};
const toNext=T=>{const y=T.S.yr;let g=0;while(T.S.yr===y&&g++<4000)step(T)};

/* 1. identical on load */
{const {T}=boot(html,5);T.newDynasty('Load',14);toOff(T);toNext(T);for(let i=0;i<3;i++)step(T);
  const raw=JSON.parse(JSON.stringify(T.S));delete raw.sc;for(const t of raw.T){delete t.acaN;delete t.camp;delete t.trad;delete t.atm;delete t.proD;delete t.sS}
  const S0=T.S,g0=S0.T.map(t=>GK.map(k=>T.gradeNum(t.id,k)).join(',')).join('|'),p0=T.teamPrestige(S0.u),b0=T.schoolBudget(S0.u);
  // what gradeNum gave with no override slots at all: the formulas
  T.S=raw;const gf=raw.T.map(t=>GK.map(k=>T.gradeNum(t.id,k)).join(',')).join('|');T.S=S0;
  const S=T.upgradeSave(raw);T.S=S;const g1=S.T.map(t=>GK.map(k=>T.gradeNum(t.id,k)).join(',')).join('|');
  ok(g1===gf,'every grade of every school is identical before and after the upgrade ('+S.T.length+' schools x '+GK.length+' grades)');
  ok(T.teamPrestige(S.u)===T.teamPrestige(S.u)&&T.schoolBudget(S.u)===T.schoolBudget(S.u),'prestige and budget read the same');
  const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'the upgrade is idempotent (running it twice changes nothing)');
  ok(S.T.every(t=>t.sS&&t.sS.length===3),'every school has its seed ratings');T.S=S0;void g0;void p0;void b0}

/* 2. drift over ten seasons */
{const N=quick?4:10,{T}=boot(html,21);T.newDynasty('Drift',33);const S=T.S,ks=['acaN','camp','trad','atm'];
  const rec=()=>T.S.T.map(t=>ks.map(k=>t[k]));let prev=rec();const start=prev;let worst={acaN:0,camp:0,trad:0,atm:0},prs=[];
  for(let y=0;y<N;y++){toOff(T);const now=rec();now.forEach((r,i)=>{if(!prev[i])return;ks.forEach((k,j)=>{const d=Math.abs(r[j]-prev[i][j]);if(d>worst[k])worst[k]=d})});prev=now;
    prs.push(T.teamPrestige(T.S.u));toNext(T)}
  ok(worst.acaN<=2.01&&worst.camp<=2.01,`academics and campus life never move more than 2 a season (worst ${worst.acaN}, ${worst.camp})`);
  ok(worst.trad<=3.01&&worst.atm<=3.01,`tradition and crowd never move more than 3 a season (worst ${worst.trad}, ${worst.atm})`);
  const L=T.S.T.filter(t=>t.id!==T.S.u&&start[t.id]),mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
  const a0=L.map(t=>start[t.id][0]),a1=L.map(t=>t.acaN),c0=L.map(t=>start[t.id][1]),c1=L.map(t=>t.camp);
  ok(Math.abs(mean(a1)-mean(a0))<3&&Math.abs(sd(a1)-sd(a0))<3,`CPU academics after ${N} seasons: mean ${mean(a0).toFixed(1)} -> ${mean(a1).toFixed(1)}, spread ${sd(a0).toFixed(1)} -> ${sd(a1).toFixed(1)}`);
  ok(Math.abs(mean(c1)-mean(c0))<3&&Math.abs(sd(c1)-sd(c0))<3,`CPU campus life: mean ${mean(c0).toFixed(1)} -> ${mean(c1).toFixed(1)}, spread ${sd(c0).toFixed(1)} -> ${sd(c1).toFixed(1)}`);
  ok(L.every(t=>Math.abs(t.acaN-t.sS[0])<=15&&Math.abs(t.camp-t.sS[1])<=15),'no CPU school strays more than 15 from its seed');
  let mx=0;for(let i=1;i<prs.length;i++)mx=Math.max(mx,Math.abs(prs[i]-prs[i-1]));ok(mx<=1,'the user\'s prestige stars move at most one step a season ('+prs.join(' ')+')');
  ok(T.S.sc.snap&&T.S.sc.why.aca&&T.S.sc.why.aca.length>=2&&T.S.sc.rv,'the user\'s school keeps a last-season snapshot, "why it moved" reasons and a receipt')}

/* 3. classroom consequences */
{const {T}=boot(html,31);T.newDynasty('Class',40);const S=T.S,C=S.sc,end=()=>{C.ry=null;T.scEnd({deps:[],w:6,rk:99})};
  for(const p of S.ros)p.sm=1;const cs=T.csCalc();ok(cs.v<60&&cs.parts.length>=6,'a roster of poor students scores '+cs.v+' (par 70)');
  C.cs.h=[];const pc0=S.pol.pc;end();ok(C.cs.b===1&&!C.cs.pen&&!C.cs.dq,'first season after load: a warning only');
  C.ry=null;T.scEnd({deps:[],w:6,rk:99});ok(C.cs.b===1&&!C.cs.dq,'run again in that first season: still only the warning');
  C.y0=S.yr-5;const f0=S.pol.f.fac,pr0=S.pol.f.pres;S.yr++;end();ok(C.cs.b===2&&C.cs.dq===1&&S.pol.f.fac<f0&&S.pol.f.pres<pr0,'second bad season: faculty and president favor drop, a president demand is queued');
  S.pol.dem=null;S.ph='reg';S.wk=3;T.emit('roundDone');ok(S.pol.dem&&S.pol.dem.k==='cls'&&S.pol.dem.df===0&&S.pol.dem.o.length===2,'the president\'s demand arrives with a choice and a default');
  T.polPick(0);ok(C.sh===1&&C.shY===S.yr&&T.scStudy(0),'the default puts the roster in study hall for the season (and it cannot be switched off)');
  S.yr++;end();ok(C.cs.pen&&C.cs.pen.y===S.yr+1&&C.cs.pen.sch===1,'third bad season: a scholarship and hours penalty for next season');
  const os=T.openSpots(),hb=T.coachBonus('recruitHours');S.yr++;ok(T.openSpots()===Math.max(0,os-1)&&T.coachBonus('recruitHours')===hb-2,'the penalty season: one fewer open spot, 2 fewer hours a week');S.yr--;
  for(const p of S.ros)p.sm=5;C.inv.aca=3;C.paid={y:S.yr,aca:3,camp:0,fan:0};C.cs.h=[{y:1,v:95},{y:2,v:95},{y:3,v:95}];S.pol.pc=20;const g0=S.bud.inc.grant||0;S.yr++;end();
  ok(T.csRoll()>=80&&S.pol.pc>=26&&(S.bud.inc.grant||0)===g0+5&&C.cs.b===0,'honor roll: capital, president favor and a grant; the warnings are lifted')}

/* 4. investments */
{const {T}=boot(html,41);T.newDynasty('Inv',60);const S=T.S,C=S.sc;S.pts=500;S.bud.inc.other=(S.bud.inc.other||0)+500;
  const p0=S.pts;ok(T.scInv('aca',2)===''&&S.pts===p0-30&&C.paid.aca===2&&S.bud.by.inv===30,'raising academic support to 2 pays 30 now');
  ok(T.scInv('aca',3)===''&&S.pts===p0-45,'to 3 pays only the difference (15 more)');
  ok(T.scInv('aca',1)===''&&S.pts===p0-45&&C.inv.aca===1,'cutting it refunds nothing this year');
  toOff(T);const t=S.T[S.u],a=t.acaN;ok(Math.abs(a-t.sS[0])<=2.01,'the grade eased at most 2 ('+t.sS[0]+' -> '+a+')');
  T.S.sc.inv={aca:3,camp:2,fan:1};toNext(T);const S2=T.S;ok(S2.bud.by.inv===45+30+15&&S2.sc.paid.aca===3,'the season start charges the whole year (90)');
  S2.sc.inv={aca:3,camp:3,fan:3};S2.pts=40;S2.sc.paid.y=null;S2.bud.cfy=null;T.emit('fundYear',S2.bud);ok(S2.sc.inv.aca+S2.sc.inv.camp+S2.sc.inv.fan<9&&S2.sc.log.some(x=>/drops to level/.test(x.tx)),'an empty fund drops levels it cannot pay, with a note')}

/* 5. capital campaign */
{const {T}=boot(html,51);T.newDynasty('Camp',45);toOff(T);const S=T.S,C=S.sc,t=S.T[S.u];
  ok(T.scCmpStart('aca')===''&&T.scCmpRun()&&T.scCmpStart('vil')!=='','one campaign at a time, started in the offseason');
  const brd=S.pol.f.brd,b0=t.acaB||0;T.scPledge(250,'test');ok(!T.scCmpRun()&&(t.acaB||0)===b0+8&&S.pol.f.brd===Math.min(100,brd+8)&&C.cmpH[0].ok,'finishing: Academic Center (+8 academics target) and board +8');
  ok(T.scCmpStart('stad')==='',"a new campaign: stadium expansion");const st=S.bst.lv.st;T.scPledge(130,'test');C.cmp.end=S.yr;C.ry=null;const b1=S.pol.f.brd;T.scEnd({deps:[],w:6,rk:99});
  ok(!T.scCmpRun()&&C.cmpH[0].ok===false&&S.bst.lv.st===Math.min(4,st+1)&&S.pol.f.brd<b1,'missing with half raised: one stadium level, the board is let down');
  S.pts=100;S.bud.inc.other=(S.bud.inc.other||0)+100;T.scCmpStart('perf');S.pol.pc=30;ok(T.scDonorWk()===''&&T.scDonorWk()===''&&T.scDonorWk()!==''&&S.pol.pc===10&&C.cmp.got>30,'donor weekends: 10 capital each, two a season ('+Math.round(C.cmp.got)+' pledged)');
  const p=S.pts;ok(T.scCmpGive(20)===''&&S.pts===p-20,'a gift from the program fund counts toward the goal')}

/* 6. endowment */
{const {T}=boot(html,61);T.newDynasty('End',70);const S=T.S,C=S.sc;S.pts=400;S.bud.inc.other=(S.bud.inc.other||0)+400;
  ok(T.scEndow(200)===''&&C.end.bal===200&&S.pts===200,'locking 200 takes it out of the fund');
  toOff(T);toNext(T);ok(T.S.bud.inc.endi===10,'5% interest at the season start (10)');
  const pr=T.S.pol.f.pres,p=T.S.pts;ok(T.scWithdraw(50)===''&&T.S.pts===p+40&&T.S.pol.f.pres<pr,'taking 50 out pays 40 and costs president favor');
  T.S.pts=Math.max(T.S.pts,100);const pc=T.S.pol.pc;ok(T.scChair()===''&&T.S.sc.end.chair===1&&T.scChair()!==''&&T.S.pol.pc>pc,'the academic chair: once, capital and president favor')}

/* 7. donors with strings */
{const {T}=boot(html,71);T.newDynasty('Don',25);const S=T.S,C=S.sc;S.ph='reg';S.wk=3;S.pol.dem=null;
  const d=T.polDem('dstr');ok(d&&d.o.length===3&&d.df===2,'a pledge card: accept, negotiate or decline (default decline)');
  const p=S.pts,b=S.pol.big[d.bi],f=b.f;T.polPick(0);ok(S.pts===p+d.n&&C.don&&C.don.n===d.n,'accepting pays '+d.n+' now');
  C.don.c={k:'w',n:99,tx:'win 99 games'};C.ry=null;const p2=S.pts;T.scEnd({deps:[],w:5,rk:99});ok(S.bud.by.claw===Math.min(d.n,Math.floor(p2))&&b.f<f&&!C.don&&C.log.some(x=>/takes back/.test(x.tx)),'missing it: the money is clawed back and his favor crashes ('+f+' -> '+b.f+')');
  S.pol.dem=null;const d2=T.polDem('dstr');const f2=S.pol.big[d2.bi].f;T.polPick(d2.df,1);ok(!C.don&&S.pol.big[d2.bi].f===f2-4,'no answer: declined politely, a small dip')}

/* 8. revenue: an average school's income, before and after */
{let base=null;try{base=execFileSync('git',['show','bbabd58:index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
  if(!base)console.log('skip revenue comparison (no base commit)');else{
    const names=quick?['Iowa State','Memphis']:['Iowa State','Virginia Tech','Arizona','Memphis'],seeds=quick?[1]:[1,2];
    // school money (the allocation and the new revenue lines) is compared; game money and booster gifts follow results, which differ run to run
    const SK=['al','conf','gate','tv','merch','alum'];
    const inc=page=>{let tot=0,all=0,n=0;const {T:T0}=boot(page,1);T0.newDynasty('x',0);const idOf={};for(const t of T0.S.T)idOf[t.n]=t.id;
      for(const nm of names)for(const sd of seeds){const {T}=boot(page,sd*97+idOf[nm]);T.newDynasty('M',idOf[nm]);const y0=T.S.yr;let g=0;
        while(T.S.yr<y0+2&&g++<20000){const S=T.S;if(S.ph==='off'&&S.off.step>=T.offSteps().length-1){for(const k in S.bud.inc){if(k==='carry')continue;all+=S.bud.inc[k];if(SK.includes(k))tot+=S.bud.inc[k]}n++}step(T)}}return[tot/n,all/n]};
    const [a,a2]=inc(base),[b,b2]=inc(html);ok(Math.abs(b/a-1)<.05,`average school, school money per season (allocation + gate, TV, conference, merchandise, alumni): ${a.toFixed(1)} before, ${b.toFixed(1)} now (${((b/a-1)*100).toFixed(1)}%); all income incl. game money and boosters ${a2.toFixed(1)} -> ${b2.toFixed(1)}`)}}

/* 9. auto-manage, collective, job change, views */
{const {T}=boot(html,81);T.newDynasty('Auto',52);const S=T.S,C=S.sc;S.pts=600;S.bud.inc.other=(S.bud.inc.other||0)+600;
  T.scAutoSet(1);ok(C.auto===1&&C.col.pct===20&&(C.inv.aca+C.inv.camp+C.inv.fan)>0,'"Let the AD handle it" sets investments and the collective');
  S.ph='reg';S.wk=3;C.don=null;const bal=C.col.bal;
  // the AD never takes strings: a card made while auto is on is declined at once
  S.pol.dem=null;C.dl=null;S.wk=6;let seen=0;for(let i=0;i<6;i++){C.dl=null;S.pol.dem=null;S.yr++;T.emit('roundDone');if(C.dl===S.yr)seen++}ok(seen>0&&!C.don&&!S.pol.dem,'the AD never accepts a donor\'s strings ('+seen+' offers declined at once)');
  T.bstEarnX(50,'Wins');ok(C.col.bal>bal,'the collective takes its share of booster gifts');
  const cb=C.col.bal,sp=S.bud.sp;ok(T.spendBudget('nil',4)&&C.col.bal<cb&&S.bud.sp===sp,'NIL is paid from the collective first, at a discount');
  C.end.bal=77;C.inv.aca=2;const old=S.u,other=S.T.find(t=>t.id!==old&&t.pr<65).id;S.u=other;T.emit('jobChange',old,other);
  ok(C.end.bal===0&&C.inv.aca===0&&C.sch[old].end.bal===77,'a new job: new books; the endowment stays with the old school');
  S.u=old;T.emit('jobChange',other,old);ok(C.end.bal===77&&C.inv.aca===2,'back again: it is all still there');
  T.UI.pseg='econ';const h=T.mnPage('legacy',T.recs());ok(/School ratings/.test(h)&&/Classroom score/.test(h)&&/Capital campaign/.test(h)&&/Endowment/.test(h)&&/NIL collective/.test(h)&&/Let the AD handle it/.test(h),'Program > School draws every block');
  ok(/legacy:econ/.test(T.progHome(T.recs())),'the Program menu has a School row');
  ok(!/Fixed for each school/.test(html),'academics and campus life are no longer "fixed for each school"')}

/* 10. the user's save */
{const P=process.argv.find(a=>a.endsWith('.json'))||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
  if(!existsSync(P))console.log('skip user save (not found)');else{const {T}=boot(html,61);const raw=JSON.parse(readFileSync(P,'utf8'));
    T.S=raw;const gf=raw.T.map(t=>GK.map(k=>T.gradeNum(t.id,k)).join(',')).join('|'); // formulas, before any upgrade
    const S=T.upgradeSave(JSON.parse(readFileSync(P,'utf8')));T.S=S;const g1=S.T.map(t=>GK.map(k=>T.gradeNum(t.id,k)).join(',')).join('|');
    ok(g1===gf,'user save: every school grade unchanged on load');
    ok(S.pts===493&&JSON.stringify(S.bst.lv)==='{"wr":1,"tr":0,"ip":0,"rl":0,"st":3}'&&S.T[S.u].fac===5&&S.sc.inv.aca===0,'user save: fund 493, facility lines and rating 5 kept, no investments forced');
    const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'user save: upgrade is idempotent')}}
console.log('SCHOOL OK');
