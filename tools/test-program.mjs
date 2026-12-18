// Coach / program / job security tests (workstream B). Usage: node tools/test-program.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const step=T=>{const S=T.S;if(S.ph==='off'){if(S.off.step<4)T.act('next');else if(S.off.fired)T.act('job',String(S.off.offers[0]));else T.act('stay');return}if(T.uGame())T.act('sim');else T.completeRound()};
const views=T=>{for(const s of ['coach','staff','school','hist','set']){T.UI.pseg=s;T.views()[0]()}T.views()[2](T.recs());};
{ // new dynasty defaults
 const {T}=boot('../index.html');T.newDynasty('Test Coach',3);const S=T.S,c=S.coach;
 ok(c.ar&&c.unl.length===3&&c.lvl>=1&&c.xp>=0,'coach defaults');ok(S.set&&S.set.fire===1&&S.set.diff===1,'settings defaults');
 ok(S.ad&&S.ad.g.length===3&&S.ad.g.some(g=>g.f),'AD goals: '+JSON.stringify(S.ad&&S.ad.g));ok(T.budget().left>0&&T.budget().yearly>0,'budget');
 ok(S.T.every(t=>t.adt>=0&&t.adt<=2),'AD temperament on every school');
 const b=T.budget().left;ok(T.spendBudget('nil',10)&&T.budget().left===b-10&&T.budget().spent===10,'spendBudget');ok(!T.spendBudget('nil',1e6),'overspend refused');
 c.ar='tac';ok(Math.abs(T.coachBonus0('gameOff')-.8)<1e-9,'tactician bonus');
 // coordinators (16-staff.js): the head coach's bonus plus the staff's, through the same call
 ok(S.staff&&S.staff.oc&&S.staff.dc&&S.staff.oc.ar==='call','new dynasty has two coordinators');
 ok(Math.abs(T.staffBonus('gameOff')-.4)<1e-9&&Math.abs(T.coachBonus('gameOff')-1.2)<1e-9,'coachBonus(gameOff) includes the OC perk: '+T.coachBonus('gameOff'));
 {const oc=S.staff.oc;S.staff.oc=null;ok(Math.abs(T.coachBonus('gameOff')-.8)<1e-9,'an empty OC chair adds nothing');S.staff.oc=oc}c.cp=1;ok(T.buyAbility('ground')&&c.ab.ground===1&&c.cp===0,'buy ability');ok(!T.buyAbility('ground'),'no points');
 c.ar='rec';const h=T.coachBonus('recruitHours');ok(h>=8,'recruiter hours');
 // XP accrues over a season, goals evaluate at season end
 const x0=c.xp;let n=0;while(S.ph!=='off'&&n++<200)step(T);
 ok(c.xp>x0,'XP accrued');ok(S.off.ad&&S.off.ad.res.length===3&&S.off.ad.res.every(r=>r.st===1||r.st===-1),'AD goals evaluated: '+JSON.stringify(S.off.ad));
 ok(S.gh.some(h=>h.y===S.yr),'grade snapshot stored');ok(S.off.fired===false,'first-year coach not fired');views(T);
 // firing respects the setting and tenure
 const pol0=S.pol;S.pol=null; // politics can move security (75-power.js); hold it neutral for the base rule
 c.sec=0;c.ten=3;S.set.fire=0;ok(!T.adReview(-6,false,false,60).fired,'firing off');c.sec=0;S.set.fire=1;ok(T.adReview(-6,false,false,60).fired,'firing on');
 c.sec=0;c.ten=1;ok(!T.adReview(-6,false,false,60).fired,'first season protected');S.pol=pol0;
 // next season: new goals and budget
 c.sec=60;c.ten=1;T.act('stay');ok(S.ad.y===S.yr&&S.ad.g.every(g=>g.r==null),'new goals next season');ok(S.bud.y===S.yr,'new budget');
 for(let i=0;i<400&&S.yr<2031;i++)step(T);views(T);console.log('program: 4 seasons, coach level',c.lvl,'xp',c.xp,'sec',c.sec);
 // settings edits between games
 T.act('set','diff:3');ok(S.set.diff===3,'settings edit');
}
{ // setup flow
 const {T}=boot('../index.html');T.S=null;T.views()[1]();T.act('su','st:1');T.act('su','cf:1');T.act('su','sel:12');T.act('su','st:2');T.act('su','ar:tac');T.act('sus','diff:2');T.act('sus','fire:0');T.views()[1]();T.act('start');
 const S=T.S;ok(S&&S.u===12&&S.coach.ar==='tac'&&S.set.diff===2&&S.set.fire===0,'setup flow');ok(S.ros.length>40&&S.ad.sid===12,'setup roster + AD');views(T);
}
{ // v1 saves: everything arrives through upgrades, at any phase
 const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',5);let mid=null,off=null;
 for(let i=0;i<40&&!off;i++){if(old.T.S.ph==='off'){off=JSON.stringify(old.T.S);break}if(i===6)mid=JSON.stringify(old.T.S);if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
 for(const j of [mid,off]){const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=j;const T=nu.T;T.S=T.loadLocal();const S=T.S;
  ok(S.staff&&S.staff.oc&&S.staff.dc&&S.staff.oc.lvl===1&&S.staff.dc.sal===5,'v1 save gets two default coordinators');
  ok(S.coach.xp>=0&&S.coach.lvl>=1&&S.coach.ar&&S.set&&S.bud&&S.ad&&S.gh.length,'v1 upgrade fields '+JSON.stringify([S.coach,!!S.set,!!S.bud,!!S.ad,S.gh]));ok(S.ph==='off'?S.ad.g.length===0:S.ad.g.length===3,'v1 goals by phase');
  const again=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===again,'upgrade idempotent');views(T);
  for(let i=0;i<60;i++)step(T);ok(S.ad.g.length===3&&S.T.every(t=>t.adt>=0),'v1 save plays into a new season with goals, every school has an AD');views(T)}
}
console.log('program tests OK');
