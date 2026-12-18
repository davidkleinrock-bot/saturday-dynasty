// Coordinators lite (backlog #15, src/js/16-staff.js): seeded, headless. Usage: node tools/test-coords.mjs
import {readFileSync} from 'node:fs';
import {boot,playSeasons,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const near=(a,b)=>Math.abs(a-b)<1e-9;
const KEYS=['recruitHours','visit','recruitPitch','growth','growthYoung','gameOff','gameRun','gamePass','gameDef','gameDefRun','gameDefPass','composure','rivalry','post'];
const toOff=T=>{let g=0;while(T.S.ph!=='off'&&g++<400)step(T)};
{ // defaults, the coachBonus wrap, levels
  const {T}=boot(html,11);T.newDynasty('Coords',20);const S=T.S,st=S.staff;
  ok(st&&st.oc&&st.dc&&st.oc.n!==st.dc.n&&st.oc.lvl===1&&st.oc.pk.length===2&&st.dc.pk.length===2,'a new dynasty has a named OC and DC with an archetype and two perks');
  for(const k in T.STF_PK)ok(Object.keys(T.STF_PK[k].fx).every(x=>KEYS.includes(x)),'perk '+k+' feeds a coachBonus key the game reads');
  for(const k of KEYS)ok(near(T.coachBonus(k),T.coachBonus0(k)+T.staffBonus(k)+(T.tbBonus?T.tbBonus(k):0)),'coachBonus('+k+') = head coach + coordinators + support staff');
  ok(near(T.staffBonus('gameOff'),.4)&&T.coachBonus('gameOff')>=T.coachBonus0('gameOff')+.4-1e-9,"coachBonus('gameOff') includes the OC's play-caller perk");
  ok(T.staffBonus('nope')===0&&T.coachBonus('nope')===0,'unknown keys stay 0');
  const h0=S.hrs,r0=T.staffBonus('recruitHours');for(let i=0;i<8;i++)T.stfWin();
  ok(st.oc.lvl===2&&st.dc.lvl===2&&near(T.staffBonus('gameOff'),.46),'eight wins: both reach level 2 and the perks grow 15%');
  ok(S.hrs-h0===T.staffBonus('recruitHours')-r0,'recruiting hours follow the staff');
  for(let i=0;i<200;i++)T.stfWin();ok(st.oc.lvl===5&&st.dc.lvl===5,'level is capped at 5');
  ok(S.news.some(n=>/reaches level/.test(n)),'a level-up reaches the news');
  T.UI.pseg='staff';const v=T.views()[0](T.recs());ok(v.includes(st.oc.n)&&v.includes('Coaching tree')&&v.includes('rating on offense'),'the Staff segment shows both coordinators and every perk');
  ok(!T.stfHire('oc',0),'no hiring outside the offseason');
}
{ // poaching: only after 9+ wins; the carousel and the coaching tree
  const {T}=boot(html,23);T.newDynasty('Coords',24);toOff(T);const S0=T.S;
  ok(S0.staff.cand&&S0.staff.cand.y===S0.yr&&S0.staff.cand.oc.length===3&&S0.staff.cand.dc.length===3,'season end: three candidates per chair');
  for(const sd of['oc','dc']){const L=S0.staff.cand[sd];ok(new Set(L.map(c=>c.ar)).size===3&&L.every(c=>c.pk.length===2&&c.sal>0&&T.stfFx(c,sd).length===3),sd+' candidates: three archetypes, two perks each, a salary, nothing hidden')}
  if(!S0.staff.oc)S0.staff.oc=T.stfDefault('oc',S0.u);if(!S0.staff.dc)S0.staff.dc=T.stfDefault('dc',S0.u);S0.staff.gone=[];
  const snap=JSON.stringify(S0);let lo=0,hi=0;
  for(let w=0;w<=8;w++)for(const lvl of[1,5]){ok(T.stfPoachP({lvl},{w,champ:S0.u})===0,`poach odds are 0 after ${w} wins (level ${lvl})`);if(w<7)w=7}
  for(let i=0;i<150;i++){T.S=JSON.parse(snap);if(T.stfPoach({...T.S.off,w:8}))lo++}
  for(let i=0;i<150;i++){T.S=JSON.parse(snap);if(T.stfPoach({...T.S.off,w:12}))hi++}
  ok(lo===0,'150 tries after an 8-win season: nobody is hired away');ok(hi>20&&hi<150,'150 tries after a 12-win season: hired away sometimes ('+hi+')');
  T.S=JSON.parse(snap);const S=T.S,st=S.staff,C=S.cc2,nm=st.oc.n,rep0=S.coach.rep,of0=S.off.offers.slice();S.staff.tree=[];const sp0=T.staffBonus('recruitPitch'),ocP=T.stfFx(st.oc,'oc').filter(f=>f[0]==='recruitPitch').reduce((x,f)=>x+f[1],0);
  const r=T.stfLeave('oc');
  ok(r&&r.n===nm&&st.oc===null&&st.gone.length===1&&st.tree[0].n===nm,'the OC leaves: chair open, coaching tree grows');
  ok(r.t!=null&&C.hc[r.t].n===nm&&C.bd.j.find(j=>j.id===r.t).st===1&&C.bd.j.find(j=>j.id===r.t).by===nm,'he fills a job on the carousel board: '+S.T[r.t].n);
  ok(r.t!==S.u&&!of0.includes(r.t)&&!S.off.offers.includes(r.t),'he never takes a job that was offered to you');
  ok(near(T.staffBonus('recruitPitch')-sp0,.02-ocP),'coaching tree: +2% recruiting pitches');
  ok(S.coach.rep===Math.min(100,rep0+2),'coaching tree: +2 reputation');ok(/^Carousel: .+ hire .+coaching tree grows/.test(S.news[0])&&S.news[0].includes(nm),'the move is in the news as a carousel hire');
  ok(T.coachBonus('gameOff')===T.coachBonus0('gameOff'),'an empty OC chair adds nothing on offense');
  // the offseason step
  const ix=T.offSteps().findIndex(s=>s.k==='staff'),cx=T.offSteps().findIndex(s=>s.k==='carousel');ok(ix>=0&&ix===cx-1,'the Coordinators step sits just before the carousel');
  const view=T.stfStepView(S.off,()=>'<NX>');ok(view.includes('Hired away')&&view.includes('<NX>')&&st.cand.oc.every(c=>view.includes(c.n)),'step: shows who left, all three candidates and the Next button');
  for(const c of st.cand.oc)for(const f of T.stfFx(c,'oc'))ok(view.includes(f[2]),'step shows '+c.n+"'s "+f[2]);
  ok((view.match(/data-a="stfhire"/g)||[]).length===3,'three Hire buttons');
  const cap=T.stfCap(),star=st.cand.oc.find(c=>c.lvl>=3);star.sal=cap+1;ok(!T.stfHire('oc',st.cand.oc.indexOf(star)),'a hire over the payroll cap is refused');
  const pick=st.cand.oc.find(c=>c!==star),pn=pick.n;T.act('stfhire','oc:'+st.cand.oc.indexOf(pick));
  ok(st.oc&&st.oc.n===pn&&st.cand.oc.length===2&&T.stfPayroll()<=cap,'hire: '+pn+' takes the chair, payroll '+T.stfPayroll()+' of '+cap);
  T.act('stay');const S2=T.S;ok(S2.staff.paid===S2.yr&&S2.bud.by.coord===T.stfPayroll()&&S2.staff.cand===null&&S2.staff.gone.length===0,'next season: salaries ('+S2.bud.by.coord+') come out of the budget once');
  const b=S2.pts;T.upgradeSave(S2);ok(S2.pts===b,'reloading does not charge again');
}
{ // an open chair is filled from within when the season starts; natural seasons obey the 9-win rule
  let moves=0,seasons=0;
  for(const seed of[5,31,77]){const {T}=boot(html,seed);T.newDynasty('Coords',[12,24,36][seed%3]);
    for(let y=0;y<4;y++){toOff(T);const S=T.S;seasons++;
      if(S.staff.gone.length){moves++;ok(S.off.w>=9,`seed ${seed} ${S.yr}: ${S.staff.gone[0].n} was hired away after a ${S.off.w}-win season`);ok(S.staff.gone.length===1,'one a year at most')}
      T.stfStepView(S.off,()=>'');T.act('stay'); // skip the step entirely
      ok(T.S.staff.oc&&T.S.staff.dc,`seed ${seed} ${T.S.yr}: both chairs are filled when the season starts`)}}
  console.log(`     ${moves} coordinators hired away in ${seasons} seeded seasons`);
}
{ // v1 saves, mid-season and in the offseason
  const old=boot(v1,7);old.T.newDynasty('Old Coach',5);let mid=null,off=null;
  for(let i=0;i<60&&!off;i++){if(old.T.S.ph==='off'){off=JSON.stringify(old.T.S);break}if(i===6)mid=JSON.stringify(old.T.S);if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
  ok(mid&&off&&!JSON.parse(mid).staff,'v1 saves made (no staff in them)');
  for(const [tag,j] of [['mid-season',mid],['offseason',off]]){const B=boot(html,9);B.store['saturday-dynasty-v1']=j;const T=B.T;T.S=T.loadLocal();const S=T.S,st=S.staff;
    ok(st.oc&&st.dc&&st.oc.lvl===1&&st.oc.sal===5&&st.tree.length===0,`v1 ${tag}: two default coordinators`);
    ok(tag==='offseason'?!!(st.cand&&st.cand.oc.length===3):st.cand===null,`v1 ${tag}: candidates ${tag==='offseason'?'ready for the step':'wait for season end'}`);
    const a=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===a,`v1 ${tag}: upgrade is idempotent`);
    const B2=boot(html,99);B2.store['saturday-dynasty-v1']=j;const S3=B2.T.loadLocal();ok(S3.staff.oc.n===st.oc.n&&S3.staff.dc.n===st.dc.n,`v1 ${tag}: the same two names on every load`);
    if(tag==='offseason')ok(T.stfStepView(S.off,()=>'').includes('Candidates'),'v1 offseason: the step renders');
    playSeasons(T,2);ok(T.S.staff.oc&&T.S.staff.dc&&T.S.staff.paid===T.S.yr,`v1 ${tag}: plays on two seasons with a paid staff`)}
}
console.log('coordinator tests OK');
