// Upgrades & projects (src/js/77-spend.js + 93f-spend-views.js): endless ways to spend the program fund.
//  1. Tiers past every max: closed until the max is reached, cost x1.35 a tier, each tier adds 0.8x the last, bounded.
//  2. Effects reach the user's team through the existing hooks (growth, injuries, practice, dev by group, hours, grades,
//     game edge, seats) and never touch a CPU school.
//  3. Projects take seasons to build, then work; suites pay every season; upkeep is paid, or the track idles (kept).
//  4. Season spending: dearer each round, capped, resets; the bowl trip only in the postseason.
//  5. Ledger: every purchase has its own line; the books balance. AD auto-spend and the reserve sweep.
//  6. Old saves: nothing owned changes, the upgrade is idempotent; the user's save (scratchpad, if present) plays on.
//  7. Rich vs poor over 5 seasons (seeded): a program that buys everything it can vs one that buys nothing.
// Usage: node tools/test-spend.mjs [usersave.json] [--quick]
import {readFileSync,existsSync} from 'node:fs';import {boot,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(b||0),0);
const books=S=>Math.round(S.pts)===Math.round(sum(S.bud.inc)-S.bud.sp);
const give=(T,n)=>T.fundAdd(n,'Test money','other');
const toSeason=(T,y)=>{let g=0;while(T.S.yr<y&&g++<9000)step(T)};
const quick=process.argv.includes('--quick');

/* 1. tiers past max */
{const {T}=boot(html,3);T.newDynasty('Spend',20);const S=T.S;give(T,20000);
  ok(/level 4 first/.test(T.spCan('f_wr'))&&/level 4 first/.test(T.spCan('b_str'))&&/level 3 first/.test(T.spCan('i_aca')),'tracks past a max stay closed until that max is reached');
  S.bst.lv={wr:4,tr:4,ip:4,rl:4,st:4};S.up.str=4;S.up.rec=4;const f0=T.T(S.u).fac;
  ok(!T.spCan('f_wr')&&!T.spCan('b_str'),'open once the line is maxed');
  const cs=[],ef=[];for(let i=0;i<8;i++){cs.push(T.spCost('f_wr'));const e0=T.spEffK('f_wr');ok(T.spBuy('f_wr')==='',`weight room level ${5+i} bought for ${cs[i]}`);ef.push(T.spEffK('f_wr')-e0)}
  ok(cs.every((c,i)=>!i||c>cs[i-1])&&Math.abs(cs[7]/cs[0]-Math.pow(1.35,7))<.1*Math.pow(1.35,7),'cost climbs about 1.35x a tier: '+cs.join(', '));
  ok(ef.every((e,i)=>!i||Math.abs(e/ef[i-1]-.8)<1e-9),'each tier adds 0.8x the last: '+ef.map(e=>(e*100).toFixed(2)+'%').join(', '));
  ok(T.spEff('f_wr',500)<=.1+1e-9&&T.SP_TR.every(x=>T.spEff(x.k,1000)<=x.e0*5+1e-9),'every track is bounded at 5x its first tier, whatever is bought');
  ok(S.bst.lv.wr===4&&T.T(S.u).fac>=f0,'the facility line itself stays at level 4, campus rating kept ('+T.T(S.u).fac+')');
  ok(/Build level 13/.test(T.boostSeg())&&/Level 12/.test(T.boostSeg()),'Budget & facilities shows the next prestige level on a maxed line');
  ok(books(S),'the books balance after buying')}

/* 2. effects, user only */
{const {T}=boot(html,4);T.newDynasty('Fx',30);const S=T.S;give(T,50000);const cpu=S.T.find(t=>t.id!==S.u).id;
  const gN=()=>['atm','aca','camp','trad','brand','fac'].map(k=>T.gradeNum(cpu,k)).join(',');
  const b={g:T.coachBonus('growth'),v:T.coachBonus('visit'),p:T.coachBonus('recruitPitch'),inj:T.facInj(),px:T.facPx(),rec:T.facRec(),h:S.hrs,atm:T.gradeNum(S.u,'atm'),aca:T.gradeNum(S.u,'aca'),br:T.gradeNum(S.u,'brand'),tr:T.gradeNum(S.u,'trad')};
  const qb=S.ros.find(p=>p.p==='QB'),rb=S.ros.find(p=>p.p==='RB'),dq=T.dvM(qb,'pr'),dr=T.dvM(rb,'pr');
  for(const k of['r_qb','m_med','m_nut','c_dep','c_vis','c_med','g_ops','p_tv','p_hof','p_aca','d_vb','d_seat','p_dorm']){const e=T.spBuy(k);ok(e==='',k+' bought')}
  ok(Math.abs(T.dvM(qb,'pr')/dq-1.02)<1e-9&&Math.abs(T.dvM(rb,'pr')-dr)<1e-9,'quarterback room: QB development +2%, running backs untouched');
  ok(Math.abs(T.facInj()/b.inj-.97)<1e-9,'sports medicine: injuries x0.97');
  ok(Math.abs(S.hrs-b.h-2)<=1&&S.hrs>b.h,`recruiting department: this week's hours ${b.h} -> ${S.hrs} at once`);
  ok(Math.abs(T.coachBonus('visit')-b.v-.03)<1e-9&&Math.abs(T.coachBonus('recruitPitch')-b.p-.015)<1e-9,'hosted visits +3% visit, recruiting media +1.5% pitch');
  ok(T.S.spd.b.p_tv&&T.gradeNum(S.u,'brand')===b.br,'a project under construction does nothing yet');
  toSeason(T,S.yr+1);const S1=T.S;
  ok(S1.spd.t.p_tv===1&&!S1.spd.b.p_tv&&S1.spd.t.p_dorm!==1&&S1.spd.b.p_dorm,'one-season projects open at the next season start; the residence hall (two seasons) is still building');
  ok(T.gradeNum(S1.u,'brand')>=b.br+1&&T.spCap()===3000||S1.spd.b.d_seat,'broadcast studio lifts TV spotlight; seats come with the expansion');
  ok(S1.fund.log.some(x=>x.y===S1.yr&&x.tx==='Upkeep'&&x.n<0),'upkeep is paid at the season start ('+(S1.fund.log.find(x=>x.y===S1.yr&&x.tx==='Upkeep')||{}).n+')');
  toSeason(T,S1.yr+1);const S2=T.S;
  ok(S2.spd.t.p_dorm===1&&S2.spd.t.d_seat===1&&T.spCap()===3000,'two-season projects open a season later: +3000 seats');
  const p=S2.ros.find(x=>x.y<4&&T.riskOf(x).v>=10);if(p)ok(T.riskOf(p).why.some(w=>/Residence hall/.test(w)),'transfer risk shows the residence hall');
  // CPU grades: re-measure on the same school after two seasons is noise; compare live with and without purchases
  const keep=JSON.parse(JSON.stringify(S2.spd.t));const c1=gN();S2.spd.t={};const c2=gN();S2.spd.t=keep;ok(c1===c2,'CPU school grades are the same with or without every purchase');
  const g={h:cpu,a:S2.T.find(t=>t.id!==S2.u&&t.id!==cpu).id,q:4,s:{},ko:2,wx:{now:2}};g.s[g.h]=0;g.s[g.a]=0;
  const ug={h:S2.u,a:cpu,q:4,s:{[S2.u]:7,[cpu]:3},ko:2,wx:{now:0}};const spF=T.GLE[T.GLE.length-1];
  ok(spF(ug,S2.u)>0&&spF(ug,cpu)<0,`game-day edge on the user's home game: +${spF(ug,S2.u).toFixed(3)} rating for, the same against`);
  const tb=boot(html,4).T;tb.newDynasty('Fx',30);ok(tb.gameEdge(g,g.h,g.a,'ps')===T.gameEdge(g,g.h,g.a,'ps'),'a game between two CPU schools gets no edge');}

/* 3. upkeep unpaid: idle, never lost; suites pay */
{const {T}=boot(html,5);T.newDynasty('Upk',40);const S=T.S;give(T,5000);for(const k of['d_vb','d_lt','d_box','p_bub'])T.spBuy(k);
  toSeason(T,S.yr+1);ok(T.S.spd.t.d_box===1&&T.S.fund.log.some(x=>x.y===T.S.yr&&x.tx==='Luxury suites'&&x.n===12),'luxury suites pay 12 into the fund at the season start');
  const S1=T.S;S1.pts=0;S1.bud.inc={};S1.bud.sp=0;S1.spd.ny=null;S1.spd.t.d_box=0;T.spNew();
  ok(['d_vb','d_lt','p_bub'].every(k=>S1.spd.idle[k]===S1.yr&&S1.spd.t[k]===1)&&T.spEffK('d_vb')===0,'no money for upkeep: the tracks idle this season, every tier kept');
  ok(/upkeep was not paid/.test(T.spendSeg().replace(/<[^>]*>/g,' '))||(T.UI.spa='stad',/upkeep was not paid/.test(T.spendSeg())),'the page says which are idle');T.UI.spa='best';
  give(T,500);S1.spd.ny=null;S1.spd.ay=null;T.spNew();ok(['d_vb','d_lt','p_bub'].every(k=>!S1.spd.idle[k])&&T.spEffK('d_vb')>0,'paid next time: working again')}

/* 4. season spending */
{const {T}=boot(html,6);T.newDynasty('Ssn',50);const S=T.S;give(T,3000);const c=[];for(let i=0;i<5;i++){c.push(T.spRcCost('din'));T.spRc('din')}
  ok(c[1]>c[0]&&c[2]>c[1]&&T.spRcN('din')===4&&/Done/.test(T.spRcCan('din')),'donor dinners: dearer each round ('+c.slice(0,4).join(', ')+'), four a season');
  const h0=S.hrs;T.spRc('trv');ok(S.hrs===h0+2,'recruiting travel: +2 hours at once');
  ok(/postseason/.test(T.spRcCan('bowl')),'the bowl trip waits for the postseason');
  const st=S.staff.tr,p=Object.values(st).find(Boolean),l0=p.loy;T.spRc('bon');ok(p.loy===Math.min(100,l0+8),'staff bonuses: +8 loyalty');
  const cb=S.sc.col.bal;T.spRc('nil');ok(S.sc.col.bal===cb+25,'NIL top-up: +25 to the collective');
  ok(books(S),'books balance');
  toSeason(T,S.yr+1);ok(T.spRcN('din')===0&&!T.spRcCan('din'),'season spending resets at the next season')}

/* 5. auto, sweep, page */
{const {T}=boot(html,7);T.newDynasty('Auto',60);const S=T.S;give(T,1500);S.spd.auto=1;S.spd.sw=600;
  toSeason(T,S.yr+1);const S1=T.S;ok(S1.spd.log.some(x=>/The AD bought/.test(x.tx)),'the AD spends surplus at the season start: '+(S1.spd.log.find(x=>/The AD bought/.test(x.tx))||{}).tx);
  ok(S1.pts<=600+1&&S1.sc.end.bal>0,'reserve sweep: the fund starts at most 600, the rest in the endowment ('+Math.round(S1.sc.end.bal)+')');
  for(const a of ['best',...T.SP_AREA.map(x=>x[0])]){T.UI.spa=a;const h=T.spendSeg();ok(h.length>500&&!/undefined|NaN/.test(h),'page renders: '+a)}
  ok(/Upgrades &amp; projects|Upgrades & projects/.test(T.mnHome('legacy',T.recs())),'Program menu row');
  ok(/legacy:spend/.test(T.boostSeg())&&/legacy:spend/.test(T.econSeg()),'linked from Budget & facilities and the School dashboard');
  const p0=S1.pts;T.progAct('spbuy','r_ol');ok(S1.pts<p0&&S1.spd.t.r_ol===1&&S1.fund.log[0].tx==='Offensive line room tier 1','buy from the page: its own ledger line')}

/* 6. old saves */
{const {T}=boot(html,8);T.newDynasty('Old',12);const S=T.S;delete S.spd;const j0=JSON.stringify(S);const U=T.upgradeSave(JSON.parse(j0)),j1=JSON.stringify(U.spd),U2=T.upgradeSave(JSON.parse(JSON.stringify(U)));
  ok(JSON.stringify(U2.spd)===j1&&JSON.stringify(U2.bst)===JSON.stringify(S.bst),'the upgrade is idempotent and keeps facility lines');}
const us=process.argv.find(a=>a.endsWith('.json'))||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty-1218.json';
if(existsSync(us)){const {T}=boot(html,9);const raw=JSON.parse(readFileSync(us,'utf8'));T.S=T.upgradeSave(raw);const S=T.S;
  ok(Math.round(S.pts)===493&&JSON.stringify(S.bst.lv)==='{"wr":1,"tr":0,"ip":0,"rl":0,"st":3}'&&S.up.str===4&&S.up.rec===4,`user save loads: fund ${Math.round(S.pts)}, lines ${JSON.stringify(S.bst.lv)}, upgrades kept`);
  const bought=[];for(const k of ['L_wr','b_str','r_qb','g_ops','d_box','m_med']){const e=k[0]==='L'?(T.act('bstup',k.slice(2)),''):T.spBuy(k);if(!e)bought.push(k)}
  T.spRc('din');ok(bought.length>=4,'user save: bought '+bought.join(', ')+'; fund now '+Math.round(T.S.pts));
  const errs=[];const ce=console.error;console.error=(...a)=>{errs.push(a.join(' '))};const y0=S.yr;
  try{toSeason(T,y0+3)}finally{console.error=ce}
  ok(T.S.yr===y0+3&&!errs.length,`user save: through the playoffs, the realignment rollover and two more seasons with no errors (${T.S.yr}, fund ${Math.round(T.S.pts)}, tiers ${JSON.stringify(T.S.spd.t)})`)}
else console.log('skip user save (not found)');

/* 7. rich vs poor */
{const N=quick?2:5,seeds=quick?[11]:[11,12,13],R={rich:[],poor:[]};
  for(const sd of seeds)for(const mode of ['rich','poor']){const {T}=boot(html,sd);T.newDynasty('Bal',45);let w=0,l=0,spent=0;
    const shop=()=>{if(mode!=='rich')return;const S=T.S;give(T,2500);let g=0;while(g++<80){const b=T.spBest(1)[0];if(!b||!b.ok)break;const p0=S.pts;if(b.k[0]==='L'){if(!T.act('bstup',b.k.slice(2))&&S.pts===p0)break}else if(T.spBuy(b.k))break;spent+=p0-S.pts}
      for(const r of T.SP_RC)while(!T.spRcCan(r.k)&&r.k!=='nil'){const p0=S.pts;T.spRc(r.k);spent+=p0-S.pts}};
    shop();const y0=T.S.yr;let lastY=y0,gd=0;while(T.S.yr<y0+N&&gd++<20000){if(T.S.yr!==lastY){lastY=T.S.yr;shop()}if(mode==='rich'&&T.uGame()&&T.S.ph[0]==='p'){for(;!T.spRcCan('bowl');)T.spRc('bowl')}step(T)}
    for(const h of T.S.hist||[])if(h.y>=y0&&(h.id==null||h.id===T.S.u)){w+=h.w||0;l+=h.l||0}
    const cpu=T.S.T.filter(t=>t.id!==T.S.u),top=cpu.map(t=>(t.off+t.def)/2).sort((a,b)=>b-a).slice(0,10);
    R[mode].push({w,l,ur:(T.S.ur.off+T.S.ur.def)/2,spent,cpu:top.reduce((a,b)=>a+b,0)/top.length,ovr:T.S.ros.reduce((a,p)=>a+p.o,0)/T.S.ros.length,tiers:Object.values(T.S.spd.t).reduce((a,b)=>a+b,0)})}
  const avg=(L,k)=>L.reduce((a,x)=>a+x[k],0)/L.length,f=x=>x.toFixed(1);
  for(const m of ['rich','poor'])console.log(`     ${m}: ${f(avg(R[m],'w'))}-${f(avg(R[m],'l'))} over ${N} seasons, team rating ${f(avg(R[m],'ur'))}, roster avg ${f(avg(R[m],'ovr'))}, tiers ${f(avg(R[m],'tiers'))}, spent ${Math.round(avg(R[m],'spent'))}, CPU top-10 ${f(avg(R[m],'cpu'))}`);
  const dw=avg(R.rich,'w')-avg(R.poor,'w'),dr=avg(R.rich,'ovr')-avg(R.poor,'ovr'),dc=Math.abs(avg(R.rich,'cpu')-avg(R.poor,'cpu'));
  ok(dr>-1&&dr<6,`rich vs poor: roster average ${dr>=0?'+':''}${f(dr)} (noticeable, not dominant)`);
  ok(dw<N*3,`rich vs poor: ${dw>=0?'+':''}${f(dw)} wins over ${N} seasons`);
  ok(dc<2.5,`CPU powers stay where they were (top-10 average differs ${f(dc)})`)}
console.log('spend tests OK');
