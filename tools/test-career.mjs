// Career tests (career2): coordinators, coaching carousel, sim sliders, QA leftovers. Usage: node tools/test-career.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const offStepTo=(T,k)=>{const L=T.offSteps();const i=L.findIndex(s=>s.k===k);T.S.off.step=i;return L[i]};
const runToOff=T=>{let n=0;while(T.S.ph!=='off'&&n++<300){if(T.uGame())T.act('sim');else T.completeRound()}};
const finishOff=T=>{const S=T.S;let n=0;while(S.ph==='off'&&n++<200){if(T.isOffRec()){T.autoRecruit();T.act('rnext');if(S.rw.os.wk>=4)T.act('rnsd');continue}
  if(S.off.step<T.offSteps().length-1){T.act('next');continue}if(S.off.fired)T.act('job',String(S.off.offers[0]));else T.act('stay')}};
{ // coordinators
 const {T,ctx}=boot('../index.html'),ST=ctx.__ST;T.newDynasty('Staff Coach',24);const S=T.S,st=S.staff;
 ok(st&&st.oc&&st.dc&&st.oc.sd==='o'&&st.dc.sd==='d','default coordinators');
 st.oc.pk='air';const pv=ST.perkVal(st.oc);ok(pv>0,'perk value');S.coach.ar='rec';ok(Math.abs(T.coachBonus('gamePass')-pv)<1e-9,'coachBonus includes the OC perk: '+T.coachBonus('gamePass')+' vs '+pv);
 st.dc.pk='rzd';ok(T.coachBonus('redZoneDef')>=1,'red-zone defense perk');st.oc.pk='qb';ok(T.coachBonus('growthQB')>=.1,'QB growth perk');
 const lo={...st.oc,r:60,lvl:1},hi={...st.oc,r:90,lvl:8};ok(ST.perkVal(hi)>ST.perkVal(lo),'perk grows with rating and level');
 ok(ST.hireCoord(0)!=='','no hiring in season');
 // poaching only after 9+ wins
 st.oc.r=95;st.oc.lvl=10;st.dc.r=95;st.dc.lvl=10;let left8=0,left11=0;const keep={oc:st.oc,dc:st.dc};
 for(let i=0;i<200;i++){st.oc=keep.oc;st.dc=keep.dc;ST.staffEnd({w:8,post:''});left8+=st.left.length}
 for(let i=0;i<200;i++){st.oc={...keep.oc};st.dc={...keep.dc};ST.staffEnd({w:11,post:''});left11+=st.left.length}
 ok(left8===0,'no poaching after 8 wins ('+left8+')');ok(left11>40&&left11<300,'poaching after 11 wins with star coordinators ('+left11+'/400)');
 st.oc=keep.oc;st.dc=keep.dc;st.left=[];
 // salaries, hiring in the offseason within the staff pool
 runToOff(T);ok(S.ph==='off'&&st.cand.length===6,'six candidates in the offseason: '+st.cand.length);
 const cap=ST.staffCap();const cheap=st.cand.findIndex(c=>c.sd==='o');const pre=st.oc;ok(ST.hireCoord(cheap)===''||ST.staffSal('oc')+st.cand[cheap].sal>cap,'hire a candidate');
 if(st.oc!==pre)ok(st.log.length>0&&st.oc.yrs===0,'hire logged');
 const big=ST.mkCoord('d',95,10);big.sal=9999;st.cand.push(big);ok(/pool/.test(ST.hireCoord(st.cand.length-1)),'over-pool hire refused');st.cand.pop();
 const v=offStepTo(T,'staff');ok(v&&/coordinator/i.test(v.v(S.off,()=>'')),'staff step renders');
 T.UI.pseg='staff';ok(/Staff pool/.test(T.views()[0]()),'Program > Staff renders');
 st.oc=null;finishOff(T);ok(st.oc&&st.dc,'vacancy filled at the start of the season');ok((S.bud.by.staff||0)>0||S.pts===0,'salaries paid from the budget');
 // a raise when watched
 st.watch.dc=S.yr;const p0=ST.poachOdds(st.dc);S.pts=500;ok(ST.giveRaise('dc')===''&&ST.poachOdds(st.dc)<p0,'raise halves the odds');ok(ST.giveRaise('dc')!=='','one raise a year');
}
{ // carousel over five seasons
 const {T,ctx}=boot('../index.html'),CC=ctx.__CC;T.newDynasty('Carousel Coach',31);const S=T.S;
 ok(S.T.every(t=>t.id===S.u||S.cc2.hc[t.id]),'every CPU school has a head coach');ok(CC.ccName(S.u)===S.coach.n&&CC.ccName(0).length>3,'ccName');
 const per=[];
 for(let y=0;y<5;y++){runToOff(T);const o=S.off;const open=CC.ccVacancies().map(v=>v.id);ok(o.offers.every(id=>open.includes(id)),'offers are open jobs '+JSON.stringify([o.offers,open]));
  const st=offStepTo(T,'carousel');ok(/Open jobs/.test(st.v(o,()=>'')),'carousel board renders');
  if(open.length){T.act('ccday');ok(o.offers.every(id=>CC.ccVacancies().some(v=>v.id===id)),'offers never include a filled job')}
  const yr=S.yr;finishOff(T);ok(S.T.every(t=>t.id===S.u||S.cc2.hc[t.id])&&!S.cc2.hc[S.u],'all jobs filled after the carousel');
  per.push(S.cc2.mv.filter(m=>m.y===yr&&m.k==='hire').length)}
 console.log('coaching changes per year',per.join(', '));ok(per.every(n=>n>=3)&&per.reduce((a,b)=>a+b,0)/per.length>=6,'coaching changes: every year 3+, average 6+: '+per);
 // in-season interest: listen lowers security; fired user always has an offer
 S.cc2.int.push({id:0,y:S.yr,st:0});const s0=S.coach.sec;T.act('ccint','0:1');ok(S.cc2.int.find(i=>i.id===0&&i.y===S.yr).st===1&&S.coach.sec===Math.max(0,s0-3),'listen');
 ok(/A bigger school calls|listening/.test(T.views()[2](T.recs())),'hub shows the interest');
 S.coach.ten=4;S.set.fire=1;let n=0;while(S.ph!=='off'&&n++<300){S.coach.sec=0;if(T.uGame())T.act('sim');else T.completeRound()}
 if(S.off.fired){ok(S.off.offers.length>=1,'fired coach gets an offer');for(let d=0;d<3;d++)CC.ccDay();ok(S.off.offers.filter(id=>CC.ccVacancies().some(v=>v.id===id)).length>=1,'fired coach keeps an offer while waiting')}
 else console.log('(fire test: survived via signing day)');
}
{ // sliders: upset rate moves, defaults present, settings card
 const {T,ctx}=boot('../index.html'),SL=ctx.__SL;T.newDynasty('Slider Coach',0);const S=T.S;
 ok(['ups','inj','rrv','grw','cpa'].every(k=>S.set[k]===2),'slider defaults');ok(SL.sld('ups')===1&&SL.sld('cpa')===0,'Normal is neutral');
 const a=5,b=40;S.T[a].off=S.T[a].def=84;S.T[b].off=S.T[b].def=70;
 const fav=k=>{S.set.ups=k;let w=0;for(let i=0;i<400;i++){const gm={h:i%2?a:b,a:i%2?b:a,hs:null,as:null};SL.quickGame(gm);if((gm.h===a?gm.hs>gm.as:gm.as>gm.hs))w++}return w/400};
 const lo=fav(0),hi=fav(4);console.log('favourite wins: upsets Rare',lo,'Wild',hi);ok(lo>hi+.05,'upset slider changes results');S.set.ups=2;
 S.set.cpa=4;const bold=SL.cpuStyle(40);S.set.cpa=0;const shy=SL.cpuStyle(40);S.set.cpa=2;console.log('4th-down go rate bold',bold.go.toFixed(2),'cautious',shy.go.toFixed(2));ok(bold.go>shy.go&&bold.deep>shy.deep,'CPU aggression slider');
 T.UI.pseg='set';const html=T.views()[0]();ok(/Sim sliders/.test(html)&&/data-sl="ups"/.test(html),'slider card');ok(!/data-a="copy"/.test(html)&&/Start over/.test(html),'old save card removed, erase kept');
 T.act('slreset');ok(S.set.ups===2,'reset');
 const code=Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))),'binary').toString('base64');ctx.__XF.decodeSave(code).then(o=>ok(o&&o.T&&o.T.length===72,'old save code still imports'),e=>ok(0,'old code import '+e.message));
}
{ // v1 saves at any phase get staff and coaches
 const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',5);let mid=null,off=null;
 for(let i=0;i<40&&!off;i++){if(old.T.S.ph==='off'){off=JSON.stringify(old.T.S);break}if(i===6)mid=JSON.stringify(old.T.S);if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
 for(const j of [mid,off]){const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=j;const T=nu.T;T.S=T.loadLocal();const S=T.S;
  ok(S.staff&&S.cc2&&Object.keys(S.cc2.hc).length>=S.T.length-1,'v1 upgrade: staff and coaches ('+S.ph+')');ok(S.ph==='off'?S.staff.cand.length===6:S.staff.oc&&S.staff.dc,'v1 staff by phase');
  const again=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===again,'upgrade idempotent');
  for(let i=0;i<80&&S.yr<2029;i++){if(S.ph==='off'){if(T.isOffRec()){T.autoRecruit();T.act('rnext');if(S.rw.os.wk>=4)T.act('rnsd');continue}if(S.off.step<T.offSteps().length-1)T.act('next');else if(S.off.fired)T.act('job',String(S.off.offers[0]));else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound()}
  ok(S.T.every(t=>t.id===S.u||S.cc2.hc[t.id])&&S.staff.oc&&S.staff.dc,'v1 save plays on with a full carousel ('+S.T.length+' schools)')}
}
setTimeout(()=>{console.log(fails?'FAILED '+fails:'career OK');process.exit(fails?1:0)},50);
