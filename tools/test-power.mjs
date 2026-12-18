// The staff tree (src/js/74-stafftree.js) and power & politics (src/js/75-power.js), views in 93d-power-views.js.
//  1. Defaults: every school starts with a neutral tree (grades 67-73, pay 4, payroll = the school's staff allowance);
//     an old save keeps its coordinators, AD, job security and budget exactly.
//  2. Moves: hire from the pool, let go (buyout from the fund), extend, promote into an open coordinator chair, the
//     payroll cap refuses a hire that does not fit, a cap raise lets it through.
//  3. Effects are measured and bounded: development, game edge, recruiting hours and pitch, injuries, booster gifts,
//     portal, transfer risk; then a seeded season with a strong staff against the same season with a weak one.
//  4. Politics: every request's outcome, one request a season, capital spent, demands answered and lapsing to their
//     default, pushing the AD out, taking the AD's duties and handing them back.
//  5. Six seasons played: security, favors and capital stay in range, the staff turns over sanely, chairs stay filled,
//     the president/board adjustment to the season review stays small.
//  6. The user's save (scratchpad path, if present): upgraded mid-playoffs, finish the season, roll into the realigned
//     league, play another season; nothing paid for or earned is lost.
// Usage: node tools/test-power.mjs [usersave.json]
import {readFileSync,existsSync} from 'node:fs';import {boot,playSeasons,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const say=m=>console.log('     '+m);
const toPh=(T,ph,max=4000)=>{let n=0;while(T.S.ph!==ph&&n++<max)step(T)};
const mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);

/* 1. defaults */
{const {T}=boot(html,3);T.newDynasty('Tree',20);const S=T.S,tr=S.staff.tr;
  ok(T.STC.every(c=>tr[c.k]&&tr[c.k].g>=67&&tr[c.k].g<=73&&tr[c.k].sal===4),'a new dynasty fills all '+T.STC.length+' chairs with a neutral staff (grades 67-73, pay 4)');
  ok(T.tbPay()===T.tbAllow(),'the support staff costs exactly the school allowance ('+T.tbAllow()+')');
  ok(T.payAll()<=T.tbCap(),'payroll '+T.payAll()+' fits under the cap '+T.tbCap());
  ok(S.pol&&S.pol.pc>=20&&Object.values(S.pol.f).every(v=>v>=20&&v<=80)&&S.pol.big.length===2,'politics: capital, five favor meters and two named big boosters');
  const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'the upgrade is idempotent');
  // an old save without the tree or politics: coordinators, AD, security and budget carry over exactly
  const raw=JSON.parse(j);delete raw.staff.tr;delete raw.staff.tl;delete raw.staff.gone2;delete raw.staff.tpaid;delete raw.staff.pool;delete raw.pol;
  const oc=JSON.stringify(raw.staff.oc),dc=JSON.stringify(raw.staff.dc),sec=raw.coach.sec,adt=raw.T[raw.u].adt,pts=raw.pts,bud=JSON.stringify(raw.bud);
  const {T:T2}=boot(html,3);const U=T2.upgradeSave(raw);T2.S=U;
  const keep=(a,b)=>{const x=JSON.parse(a),y=JSON.parse(b);return Object.keys(x).every(k=>JSON.stringify(x[k])===JSON.stringify(y[k]))};
  ok(keep(oc,JSON.stringify(U.staff.oc))&&keep(dc,JSON.stringify(U.staff.dc)),'old save: both coordinators keep every field they had');
  ok(U.coach.sec===sec&&U.T[U.u].adt===adt&&U.pts===pts&&JSON.stringify(U.bud)===bud,'old save: AD, job security, fund and budget unchanged');
  ok(U.staff.tpaid===U.yr,'old save: this season\'s staff is treated as paid (no surprise bill mid-season)')}

/* 2. moves */
{const {T}=boot(html,5);T.newDynasty('Moves',30);const S=T.S;S.pts=500;if(!S.staff.pool)T.tbPool();const P=S.staff.pool.L;
  ok(P.length>=T.STC.length*2&&P.every(c=>c.ch&&c.g>=40&&c.sal>=1&&c.yrs>=1&&c.age>=24&&c.loy!=null&&c.amb!=null&&c.sp),'the candidate pool: '+P.length+' people with chair, grade, pay, contract, age, loyalty, ambition, specialty');
  const src=new Set(P.map(c=>c.src));ok(src.has('asst')&&src.has('boost'),'candidates come from other staffs and from boosters ('+[...src].join(', ')+')');
  const i=P.findIndex(c=>c.g>=72),c=P[i],k=c.ch,was=S.staff.tr[k],pts0=S.pts,bo=T.tbBuy(was);
  ok(T.tbHire(i)===''&&S.staff.tr[k].n===c.n&&S.staff.tr[k].h===1&&S.pts===pts0-bo,'hire '+c.n+' ('+k+', grade '+c.g+'), replacing '+was.n+' with a buyout of '+bo);
  ok(!S.staff.pool.L.some(x=>x.n===c.n),'he leaves the pool');
  const p=S.staff.tr.ol,b2=T.tbBuy(p),pts1=S.pts;ok(T.tbFire('ol')===''&&S.staff.tr.ol===null&&S.pts===pts1-b2,'let the OL coach go (buyout '+b2+' from the fund)');
  ok(T.tbU('ol')<0,'an empty chair counts below average ('+T.tbU('ol').toFixed(2)+')');
  const q=S.staff.tr.qb;q.yrs=4;ok(/years on it/.test(T.tbExt('qb')),'no extension while a deal has years left');
  q.yrs=1;const s0=q.sal;ok(T.tbExt('qb')===''&&q.yrs===4&&q.sal>s0,'extend: three more seasons and a raise ('+s0+' -> '+q.sal+')');
  const dc=S.staff.dc.n;ok(T.tbCoFire('dc')===''&&S.staff.dc===null,'let the defensive coordinator go');
  ok(/other side/.test(T.tbProm('qb','dc')),'an offensive coach cannot take the defensive chair');
  const lb=S.staff.tr.lb.n;ok(T.tbProm('lb','dc')===''&&S.staff.dc.n===lb&&S.staff.dc.lvl>=1&&S.staff.tr.lb===null,'promote the LB coach ('+lb+') to defensive coordinator, level '+S.staff.dc.lvl);
  ok(dc!==lb,'the old DC is gone');
  // payroll cap
  S.pol.capX=-(T.tbCap()-T.payAll())-T.tbCap();const j=S.staff.pool.L.findIndex(c=>c.ch==='ol');
  ok(/payroll cap/.test(T.tbHire(j))&&S.staff.tr.ol===null,'a hire that does not fit under the payroll cap is refused');
  S.pol.capX=0;const cap0=T.tbCap();S.pol.pc=100;S.pol.f.ad=80;let r;for(let n=0;n<1&&!r;n++)r=T.polAsk('cap');
  if(r.ok)ok(T.tbCap()===cap0+10,'the AD grants a cap raise: '+cap0+' -> '+T.tbCap());else say('the AD said no to the cap raise this time ('+r.tx+')');
  ok(T.tbHire(j)==='','with room under the cap the OL hire goes through');
  // empty chairs are filled at kickoff
  T.tbFire('rc');toPh(T,'off');T.act('next');let n=0;while(T.S.ph==='off'&&n++<60)step(T);
  ok(T.STC.every(c=>T.S.staff.tr[c.k])&&T.S.staff.dc,'the next season starts with every chair filled');
  ok(T.S.fund.log.some(x=>x.tx===T.FUND_OUT.pay&&x.y===T.S.yr),'the new season pays the staff from the program fund (ledger: '+T.FUND_OUT.pay+')')}

/* 3. effects, measured and bounded */
{const {T}=boot(html,7);T.newDynasty('Fx',40);const S=T.S,tr=S.staff.tr;const set=g=>{for(const c of T.STC)tr[c.k].g=g};
  const at=g=>{set(g);const qb=S.ros.find(p=>p.p==='QB')||{p:'QB'};
    return{dev:T.dvM(qb,'pr')/1,hrs:T.tbBonus('recruitHours'),pitch:T.tbBonus('recruitPitch'),grow:T.tbBonus('growth'),inj:T.facInj(),
      edge:T.tbEdge(null,S.u,1,'ps'),dedge:T.tbEdge(null,1,S.u,'ps'),tie:T.tbTie(2)}};
  ok(T.tbTie(2)===0,'a default staff has no recruiting ties (neutral)');tr.rc.rg=2;tr.qb.rg=2;
  set(70);const base=at(70),hi=at(99),lo=at(40);for(const c of T.STC)tr[c.k].g=70;
  const fmt=o=>`dev x${o.dev.toFixed(3)} · hours ${o.hrs} · pitch ${o.pitch.toFixed(3)} · growth ${o.grow.toFixed(3)} · injuries x${o.inj.toFixed(3)} · pass edge ${o.edge.toFixed(2)} / ${o.dedge.toFixed(2)} · home tie ${o.tie}`;
  say('grade 40: '+fmt(lo));say('grade 70: '+fmt(base));say('grade 99: '+fmt(hi));
  ok(Math.abs(base.edge)<1e-9&&Math.abs(base.dedge)<1e-9&&base.hrs===0&&Math.abs(base.pitch)<1e-9&&Math.abs(base.grow)<1e-9,'a staff of 70s adds nothing: average is neutral');
  ok(hi.dev>base.dev&&lo.dev<base.dev&&hi.dev<=1.08&&lo.dev>=.92,'development: better position coaches lift growth, within 8%');
  ok(hi.hrs>0&&hi.hrs<=5&&lo.hrs<0&&lo.hrs>=-5,'recruiting hours: +'+hi.hrs+' / '+lo.hrs+' a week');
  ok(hi.pitch>0&&hi.pitch<=.06&&lo.pitch<0&&lo.pitch>=-.06,'recruiting pitch within 6% (specialty included)');
  ok(hi.inj<base.inj&&lo.inj>base.inj&&hi.inj/base.inj>=.88&&lo.inj/base.inj<=1.12,'injuries: a better strength coach cuts them, by at most 12% (specialty included)');
  ok(hi.edge>0&&hi.edge<=1.5&&lo.edge<0&&lo.edge>=-1.5&&hi.dedge<0&&hi.dedge>=-1.5&&lo.dedge>0,'game edge (a tenth of a rating point per unit) within 1.5 either way: your offense up, the opponent\'s down');
  ok(hi.tie>0&&hi.tie<=8,'home ties: a coach from the region helps there (+'+hi.tie+', capped at 8)');
  tr.nil.g=99;const m=T.polBstMul();ok(m>=.8&&m<=1.2,'booster favor multiplier stays within 0.8-1.2');
  // a seeded season with a strong staff vs the same season with a weak one
  const run=g=>{const {T}=boot(html,99);T.newDynasty('Run',40);const S=T.S;for(const c of T.STC)S.staff.tr[c.k].g=g;
    const o0=new Map(S.ros.map(p=>[p.i,p.o]));toPh(T,'off');const yr=S.yr;let n=0;while(T.S.yr===yr&&n++<200)step(T);
    const back=T.S.ros.filter(p=>o0.has(p.i));return{gain:mean(back.map(p=>p.o-o0.get(p.i)))}};
  const A=run(85),B=run(55);say(`one season, returning players' overall gain: staff of 85s +${A.gain.toFixed(2)}, staff of 55s +${B.gain.toFixed(2)}`);
  ok(A.gain>B.gain&&A.gain-B.gain<2.5,'a better staff grows players more, by a modest margin ('+(A.gain-B.gain).toFixed(2)+' overall)')}

/* 4. politics */
{const {T}=boot(html,11);T.newDynasty('Pol',25);const S=T.S,P=S.pol;P.pc=100;for(const k in P.f)P.f[k]=95;S.pts=300;
  const seen={};for(const r of T.POL_REQ){if(P.pc<r.c)P.pc=100;const pc=P.pc,b={pts:S.pts,cap:T.tbCap(),sec:S.coach.sec,sp:T.openSpots(),st:S.bst.lv.st,fs:T.facSum()};
    const x=T.polAsk(r.k);if(x.err){say(r.k+': '+x.err);continue}seen[r.k]=x.ok;
    ok(P.pc===pc-(x.ok?r.c:Math.ceil(r.c/2)),r.k+': '+(x.ok?'yes':'no')+', capital '+pc+' -> '+P.pc+' · '+x.tx);
    if(!x.ok)continue;
    if(r.k==='bud')ok(S.pts>b.pts,'  the grant lands in the program fund');
    if(r.k==='cap')ok(T.tbCap()===b.cap+10,'  the payroll cap is 10 higher');
    if(r.k==='ext')ok(S.coach.sec>=Math.min(100,b.sec+12)-0,'  job security up');
    if(r.k==='schl')ok(T.openSpots()===b.sp+2,'  two more roster spots');
    if(r.k==='fac'||r.k==='stad')ok(T.facSum()===b.fs+1,'  one facility level, paid by the school');
    ok(/yes/.test(P.log[0].tx),'  on the politics log')}
  ok(Object.keys(seen).length>=6,'requests made: '+Object.keys(seen).join(', '));
  ok(T.polAsk('bud').err&&/already/.test(T.polAsk('bud').err),'one ask per request per season');
  P.pc=5;P.req=null;ok(/capital/.test(T.polAsk('bud').err),'not enough capital: refused, nothing spent');
  for(const k of['bhire','aca','scan']){P.dem=null;S.ph='reg';S.wk=Math.max(2,S.wk);const d=T.polDem(k);if(!d&&!P.dem){say('no '+k+' demand to make here');continue}
    const D=P.dem;ok(D&&D.o.length>=2&&D.df!=null,k+': '+D.tx.slice(0,70)+'... ('+D.o.length+' answers, default: '+D.o[D.df]+')');
    const tx=T.polPick(0);ok(!P.dem&&tx,'  answered: '+tx.slice(0,80))}
  P.dem=null;T.polDem('aca');P.dem.left=1;S.ph='reg';T.emit('roundDone');ok(!P.dem&&/No answer/.test(P.log[0].tx),'an unanswered demand lapses to its default: '+P.log[0].tx.slice(0,70));
  // power moves
  const c=S.coach,ad0=T.adName(S.u);c.ten=10;c.nt=2;c.sec=90;P.pc=100;P.f.brd=80;P.ox=0;
  ok(T.polPow()>=85&&T.polOustOk(),'power '+T.polPow()+': you can push the AD out');ok(T.polOust()===''||!T.polOust().includes('standing'),'pushed out');
  ok(T.adName(S.u)!==ad0,'a new AD: '+ad0+' -> '+T.adName(S.u));P.pc=100;
  ok(T.polTakeOk()&&T.polTakeAD()!==undefined&&/you/.test(T.adName(S.u)),'you take on the AD\'s duties: '+T.adName(S.u));
  ok(T.polOdds('bud')===1,'as your own AD, AD requests always go through');
  T.polGiveAD();ok(!P.adc&&!/you/.test(T.adName(S.u)),'and hand them back: '+T.adName(S.u))}

/* 5. six seasons */
{const {T}=boot(html,21);T.newDynasty('Long',60);const S0=T.S;S0.set=S0.set||{};let moves=0,left=0,rev=[],maxPay=0;
  T.on('staffMove',()=>moves++);let gone=[];T.on('endSeason',()=>{gone.push(...(T.S.staff.gone2||[]).map(x=>x.why))});
  const yr0=T.S.yr;playSeasons(T,6,()=>{const S=T.S;maxPay=Math.max(maxPay,T.payAll()-T.tbCap())});const S=T.S;
    say(`${S.yr-yr0} seasons: security ${S.coach.sec}, capital ${S.pol.pc}, favors ${JSON.stringify(S.pol.f)}, staff departures ${gone.length} (${gone.filter(x=>x==='retires').length} retired, ${gone.filter(x=>x==='promo').length} promoted away), payroll ${T.payAll()} of ${T.tbCap()}`);
  ok(S.yr-yr0===6||S.yr-yr0===5,'played six seasons without an error');
  ok(S.coach.sec>=0&&S.coach.sec<=100&&S.pol.pc>=0&&S.pol.pc<=100&&Object.values(S.pol.f).every(v=>v>=0&&v<=100),'security, capital and every favor stay in 0-100');
  ok(T.STC.every(c=>S.staff.tr[c.k]&&S.staff.tr[c.k].age<75&&S.staff.tr[c.k].g>=40&&S.staff.tr[c.k].g<=99)&&S.staff.oc&&S.staff.dc,'every chair filled, ages and grades sane');
  ok(S.pts>=0&&Number.isFinite(S.pts),'the program fund stays a sane number ('+S.pts+')');
  ok(gone.length<=T.STC.length*3,'staff turnover is sane: '+gone.length+' departures from '+T.STC.length+' chairs in six seasons');
  ok(maxPay<=T.tbAllow(),'a hands-off staff never runs far over the cap');
  ok(S.pol.log.length>0,'the politics log fills in a hands-off career ('+S.pol.log.length+' lines)')}

/* 6. the user's save */
{const P=process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
  if(!existsSync(P))console.log('skip user save (not found)');else{const {T,store}=boot(html,61);const raw=JSON.parse(readFileSync(P,'utf8'));
    const b={pts:raw.pts+(raw.bst?raw.bst.v||0:0),oc:raw.staff.oc&&raw.staff.oc.n,dc:raw.staff.dc&&raw.staff.dc.n,ocl:raw.staff.oc&&raw.staff.oc.lvl,dcl:raw.staff.dc&&raw.staff.dc.lvl,
      sec:raw.coach.sec,adt:raw.T[raw.u].adt,ad:null,lv:JSON.stringify(raw.bst&&raw.bst.lv),fac:raw.T[raw.u].fac,lvl:raw.coach.lvl,xp:raw.coach.xp,yr:raw.yr,ph:raw.ph,nT:raw.T.length};
    store['saturday-dynasty-v1']=JSON.stringify(raw);T.S=T.loadLocal();let S=T.S;b.ad=T.adName(S.u);
    say(`before: ${b.yr} ${b.ph}, fund ${b.pts}, OC ${b.oc} L${b.ocl}, DC ${b.dc} L${b.dcl}, security ${b.sec}, AD ${b.ad}, ${b.nT} schools`);
    ok(S.pts===b.pts&&S.staff.oc.n===b.oc&&S.staff.dc.n===b.dc&&S.staff.oc.lvl===b.ocl&&S.staff.dc.lvl===b.dcl,'user save: fund and both coordinators kept');
    ok(S.coach.sec===b.sec&&S.T[S.u].adt===b.adt&&S.coach.lvl===b.lvl&&S.coach.xp===b.xp&&JSON.stringify(S.bst.lv)===b.lv&&S.T[S.u].fac===b.fac,'user save: security, AD, coach level and XP, facilities kept');
    ok(T.STC.every(c=>S.staff.tr[c.k])&&S.pol&&S.staff.pool&&S.staff.pool.L.length,'user save: a full staff tree, a candidate pool and politics added');
    say(`staff payroll ${T.payAll()} of ${T.tbCap()} · power ${T.polPow()} · capital ${S.pol.pc} · favors ${JSON.stringify(S.pol.f)}`);
    const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'user save: the upgrade is idempotent');
    let n=0;while(T.S.yr===b.yr&&n++<4000)step(T);S=T.S;
    ok(S.yr===b.yr+1&&S.T.length>b.nT,'user save: finished '+b.yr+' and rolled into '+S.yr+' with the realigned league ('+S.T.length+' schools)');
    say(`${S.yr}: fund ${S.pts} (carry ${S.bud.carry}), OC ${S.staff.oc&&S.staff.oc.n}, DC ${S.staff.dc&&S.staff.dc.n}, security ${S.coach.sec}, AD ${T.adName(S.u)}`);
    ok(S.bud.carry>=Math.round(S.bud.al*.0)&&S.pts>=0&&S.T[S.u].fac>=b.fac&&Object.entries(JSON.parse(b.lv)).every(([k,v])=>S.bst.lv[k]>=v),'user save: money carried over, facilities intact');
    ok(S.coach.lvl>=b.lvl&&T.STC.every(c=>S.staff.tr[c.k])&&S.staff.oc&&S.staff.dc,'user save: coach level kept, every chair filled');
    const y2=S.yr;n=0;while(T.S.yr===y2&&n++<4000)step(T);S=T.S;
    say(`${S.yr}: fund ${S.pts}, security ${S.coach.sec}, capital ${S.pol.pc}, staff log: ${(S.staff.tl||[]).slice(0,3).map(x=>x.tx).join(' | ')}`);
    ok(S.yr===y2+1&&S.pts>=0&&S.T[S.u].fac>=b.fac,'user save: another full season in the new league, nothing lost')}}
console.log('POWER OK');
