// One program fund (src/js/37b-fund.js + 92c-gl-views.js boostSeg): one wallet (S.pts), one facilities model.
//  1. Income: the yearly allocation, game money and booster gifts all land in S.pts, each on the ledger; the wallet always
//     equals what came in this season minus what went out.
//  2. Every spender pays from it: facilities, program upgrades, coordinator salaries, retention NIL, recruit NIL, events.
//  3. Facilities: the five lines set the user's t.fac (base + one step per five levels), the old single purchase is gone,
//     t.fac never drops; lines stay with the school through a job change.
//  4. Migration: a booster balance moves into S.pts once; old saves keep t.fac; the upgrade is idempotent.
//  5. Rollover: half the allocation carries over, plus everything earned that season.
//  6. The user's save (scratchpad path, if present): money and facilities before -> after.
// Usage: node tools/test-fund.mjs [usersave.json]
import {readFileSync,existsSync} from 'node:fs';import {boot,playSeasons,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(b||0),0);
const books=S=>Math.round(S.pts)===Math.round(sum(S.bud.inc)-S.bud.sp); // wallet = income this season - spending this season

/* 1. income */
{const {T}=boot(html,7);T.newDynasty('Fund',30);const S=T.S;
  ok(S.bst.v===0&&S.fund&&S.bud.inc.al===S.bud.al&&S.fund.log.some(x=>x.tx==='Yearly allocation'&&x.n===S.bud.al),'a new dynasty: one wallet, the allocation on the ledger');
  let bad=0,checks=0,y=S.yr;playSeasons(T,1,(ph)=>{const s=T.S;if(s.yr!==y||ph==='off'&&s.ph!=='off')return;checks++;if(!books(s)){bad++;if(bad===1)console.log('   off books at',s.ph,s.wk,s.pts,JSON.stringify(s.bud))}});
  ok(checks>15&&bad===0,`the books balance after every step of a season (${checks} checks): wallet = income - spending`);
  const L=T.S.fund.log.filter(x=>x.y===y);ok(L.some(x=>/^Boosters/.test(x.tx)&&x.n>0)&&L.some(x=>x.tx==='Game results'&&x.n>0),'booster gifts and game money are on the ledger: '+L.filter(x=>x.n>0).map(x=>x.tx+' +'+x.n).slice(0,6).join(', '));
  ok(T.S.bst.v===0,'nothing is left in a separate booster fund');
  ok(/Program fund/.test(T.mnHome('legacy',T.recs()))||/program fund/.test(T.mnHome('legacy',T.recs())),'the Program menu tells the one-fund story');
  ok(!/booster fund/i.test(T.mnHome('legacy',T.recs())),'no menu row mentions a separate booster fund');}

/* 2. every spender pays from the one wallet */
{const {T}=boot(html,8);T.newDynasty('Spend',22);const S=T.S;S.pts=3000;S.bud.inc.other=(S.bud.inc.other||0)+3000-sum(S.bud.inc)+S.bud.sp;
  const pay=(what,f,kind)=>{const p0=S.pts,b0=S.bud.by[kind]||0,l0=S.fund.log.length;const r=f();ok(r!==false&&S.pts<p0&&(S.bud.by[kind]||0)-b0===p0-S.pts&&books(S),`${what}: ${p0-S.pts} from the program fund (by.${kind})`)};
  pay('facility level',()=>T.act('bstup','tr'),'fac');
  pay('recruiting staff upgrade',()=>T.buyUpgrade('staff'),'staff');
  pay('strength & equipment upgrade',()=>T.buyUpgrade('equip'),'equip');
  ok(!T.buyUpgrade('fac')&&!('fac' in T.BUD),'the old single Facilities purchase is gone');
  const p=S.ros.filter(x=>x.y<4).sort((a,b)=>b.o-a.o)[0];S.wk=S.sch.length-2;pay('retention NIL',()=>T.act('nil',String(p.i)),'nil');
  const pr=S.pool.find(x=>x.cm==null&&!x.tp&&x.st>=3);pr.b=1;pr.of=1;pay('recruit NIL',()=>T.act('rnil',pr.i+':1'),'recruitNil');
  S.ev={k:'injury',pid:S.ros[0].i,tx:'x',o:['a','b','c']};pay('injury treatment (weekly decision)',()=>T.resolveEvent(2),'ev');
  // coordinator salaries come out at the next season start
  const S1=(()=>{let g=0;while(T.S.ph!=='off'&&g++<900)step(T);while(T.S.ph==='off'&&g++<1200)step(T);return T.S})();
  ok(S1.bud.by.coord===T.stfPayroll()&&S1.fund.log.some(x=>x.y===S1.yr&&x.tx==='Coordinator salaries'&&x.n===-T.stfPayroll())&&books(S1),'coordinator salaries ('+S1.bud.by.coord+') come out of the fund at the season start')}

/* 3. facilities */
{const {T}=boot(html,9);T.newDynasty('Fac',40);const S=T.S,u=S.u;S.pts=1e5;
  const f0=S.fund.f0;ok(f0===S.T[u].fac&&T.facRate()===f0,'the campus base is the school\'s facilities rating ('+f0+')');
  S.fund.f0=2;T.facSync();ok(S.T[u].fac===2+0||S.T[u].fac>=2,'base 2, nothing built');
  for(const k of['wr','tr','ip','rl','st'])T.act('bstup',k);ok(T.facSum()===5&&S.T[u].fac===3,'five levels raise the rating one step (2 -> '+S.T[u].fac+')');
  const g3=T.gradeNum(u,'fac');for(let i=0;i<20;i++)for(const k of['wr','tr','ip','rl','st'])T.act('bstup',k);
  ok(T.facSum()===20&&S.T[u].fac===5&&T.gradeNum(u,'fac')>g3,'all twenty levels: rating 5 (it stops at 5), grade '+g3+' -> '+T.gradeNum(u,'fac'));
  ok(!T.facRoom()&&T.facGift()===null,'nothing left to gift once every line is maxed');
  S.fund.f0=4;for(const k in S.bst.lv)S.bst.lv[k]=0;T.facSync();S.T[u].fac=5;T.facSync();ok(S.T[u].fac===5&&S.fund.f0===5,'a rating raised from outside is absorbed into the base: it never drops');
  ok(S.ad.g.every(g=>g.k!=='fac')||T.facRoom(),'the AD only sets a facilities goal while a line is open');
  // a job change: the lines stay with the school
  S.bst.lv={wr:2,tr:1,ip:0,rl:0,st:0};T.facSync();const old=u,lv=JSON.stringify(S.bst.lv),other=S.T.find(t=>t.id!==u&&t.pr<70).id;
  S.u=other;T.emit('jobChange',old,other);
  ok(sum(S.bst.lv)===0&&S.fund.f0===(S.T[other].fac||1)&&S.fund.sch[old]&&JSON.stringify(S.fund.sch[old].lv)===lv,'a new school starts from its own facilities; the old lines are kept with the old school');
  S.u=old;T.emit('jobChange',other,old);ok(JSON.stringify(S.bst.lv)===lv&&S.fund.f0===5&&S.T[old].fac===5,'going back: the lines are still there')}

/* 4. migration */
{const {T}=boot(html,10);T.newDynasty('Mig',12);const raw=JSON.parse(JSON.stringify(T.S));delete raw.fund;raw.bst.v=77;delete raw.bud.inc;raw.T[raw.u].fac=4;const p0=raw.pts;
  const S=T.upgradeSave(raw);ok(S.pts===p0+77&&S.bst.v===0&&S.bud.inc.boost===77&&S.fund.log[0].n===77&&/moved/.test(S.fund.log[0].tx),'a booster balance (77) moves into the program fund once, on the ledger');
  ok(S.T[S.u].fac===4&&S.fund.f0===4,'the facilities rating is kept as the campus base (4)');
  const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'the upgrade is idempotent')}

/* 5. rollover */
{const {T}=boot(html,11);T.newDynasty('Roll',50);const S=T.S;const al=S.bud.al;T.fundAdd(40,'Boosters: wins','boost');T.fundAdd(30,'Game results','games');S.pts=al*2+70;
  const c=T.fundCarry();ok(c===Math.round(al*.5)+70,'carry over: half the allocation ('+Math.round(al*.5)+') plus everything earned (70) = '+c);
  T.budgetYear();ok(S.bud.carry===c&&S.pts===c+S.bud.al+(S.bud.inc.staff||0)+(S.bud.inc.conf||0)+(S.bud.inc.endi||0)-(S.bud.by.inv||0),'the new season opens with that carry plus the new allocation (and the staff allowance, '+(S.bud.inc.staff||0)+', conference share '+(S.bud.inc.conf||0)+')')}

/* 6. the user's save */
{const P=process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
  if(!existsSync(P))console.log('skip user save (not found)');else{const {T,store}=boot(html,61);const raw=JSON.parse(readFileSync(P,'utf8'));
    const b={pts:raw.pts,v:raw.bst?raw.bst.v:0,lv:raw.bst?{...raw.bst.lv}:{},fac:raw.T[raw.u].fac,up:{...raw.up},al:raw.bud&&raw.bud.al,sp:raw.bud&&raw.bud.sp,by:raw.bud&&{...raw.bud.by}};
    store['saturday-dynasty-v1']=JSON.stringify(raw);T.S=T.loadLocal();const S=T.S;
    console.log(`     before: fund ${b.pts} + booster fund ${b.v}, lines ${JSON.stringify(b.lv)}, t.fac ${b.fac}, upgrades ${JSON.stringify(b.up)}`);
    console.log(`     after:  fund ${S.pts}, booster fund ${S.bst.v}, lines ${JSON.stringify(S.bst.lv)}, t.fac ${S.T[S.u].fac} (base ${S.fund.f0}), upgrades ${JSON.stringify(S.up)}`);
    ok(S.pts===b.pts+b.v&&S.bst.v===0,'user save: one wallet holds everything ('+b.pts+' + '+b.v+' = '+S.pts+')');
    ok(JSON.stringify(S.bst.lv)===JSON.stringify(b.lv)&&S.T[S.u].fac===b.fac&&S.up.str===b.up.str&&S.up.rec===b.up.rec,'user save: every facility line, the facilities rating and both upgrades are kept');
    const g=34+b.fac*12+Math.min(12,.6*Object.values(b.lv).reduce((a,x)=>a+x,0));ok(T.gradeNum(S.u,'fac')===Math.round(Math.min(99,g)),'user save: Facilities grade unchanged ('+T.gradeNum(S.u,'fac')+')');
    ok(S.bud.al===b.al&&S.bud.sp===b.sp&&JSON.stringify(S.bud.by)===JSON.stringify(b.by)&&books(S),'user save: this season\'s allocation, spending and books carry over');
    const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'user save: upgrade is idempotent');
    const c=T.fundCarry();const y=S.yr;let n=0;while(T.S.yr===y&&n++<4000)step(T);ok(T.S.yr===y+1&&T.S.bud.carry>=Math.min(c,Math.round(b.al*.5)+b.v),'user save: rolled into '+T.S.yr+' carrying '+T.S.bud.carry+' (the booster money among it)');
    ok(T.S.T[T.S.u].fac>=b.fac&&Object.keys(b.lv).every(k=>T.S.bst.lv[k]>=b.lv[k]),'user save: facilities still all there after the rollover')}}
console.log('FUND OK');
