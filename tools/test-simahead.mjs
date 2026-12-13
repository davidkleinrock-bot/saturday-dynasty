// Sim ahead with smart stops (backlog #2, src/js/96b-simahead.js).
// - "Sim to end of regular season" from Week 0 takes 3 taps when nothing needs you; the recap lists every result.
// - Forced stops: starter injured 3+ weeks, commit flip, AD hot seat, visit decision, costly weekly event.
// - Every target (next big game, first committee ranking, signing day) ends where it says.
// - A full unmuted season of "Sim to…" reaches the end with every result accounted for; a v1 save takes it too.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 let html2='';const app={set innerHTML(v){html2=v},get innerHTML(){return html2},insertAdjacentHTML(_,h){html2+=h},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]};
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
 ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>id==='app'?app:el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store,page:()=>html2}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const ALL=['ev','flip','inj','ad','visit'],but=k=>ALL.filter(x=>x!==k);
const userGames=S=>S.sch.map(wk=>wk.find(g=>g.h===S.u||g.a===S.u)).filter(Boolean);
// 1. three taps, nothing important happens
{const f=boot('../index.html'),T=f.T;T.newDynasty('Away Coach',11);const S=T.S;T.UI.saMute=ALL;T.act('tab','home');
  ok(/data-a="sa"/.test(f.page()),'hub shows the Sim to button');const ks=T.saTargets().map(t=>t.k);ok(ks.includes('reg')&&ks.includes('cr')&&ks.includes('sign'),'targets offered: '+ks);
  let taps=0;T.act('sa');taps++;ok(/class="psheet sa-sh/.test(f.page())&&/data-a="sago" data-v="reg"/.test(f.page()),'sheet opens with the targets');
  T.act('sago','reg');taps++;ok(S.ph==='ccg','reached the end of the regular season: '+S.ph);ok(!T.UI.show&&!/class="show/.test(f.page()),'weekly shows folded away');
  const r=T.UI.saRec,pg=f.page();ok(r&&r.reached&&!r.stop,'no stop');ok(/class="psheet sa-rec/.test(pg)&&/While you were away/.test(pg),'combined recap renders');
  const ug=userGames(S);ok(ug.every(g=>g.hs!=null),'every regular season game played');ok(r.res.length===S.sch.length,'one recap row per week ('+r.res.length+')');
  ok(r.res.filter(x=>!x.bye).length===ug.length,'every result listed');for(const g of ug){const op=g.h===S.u?g.a:g.h;ok(pg.includes(S.T[op].n.replace(/&/g,'&amp;')),'recap names '+S.T[op].n)}
  ok((pg.match(/class="sa-r /g)||[]).length===S.sch.length,'recap rows render');
  T.act('sadone');taps++;ok(!T.UI.saRec&&!/sa-rec/.test(f.page()),'recap closes');ok(taps<=3,'taps '+taps);
  console.log(`3 taps: Week 0 to title week, ${r.r0} -> ${r.r1}, ${r.res.length} weeks, ${r.news.length} headlines`)}
// 2. forced stops, one kind at a time (the others muted so the forced one is the first)
function forced(kind,arm){const f=boot('../index.html'),T=f.T;T.newDynasty('Stop Coach',20+ALL.indexOf(kind));const S=T.S;while(T.S.wk<2)T.completeRound();
  T.UI.saMute=but(kind);let fired=0;const fire=arm(T,S);T.on('roundDone',()=>{if(!fired&&S.wk===3){fired=1;fire()}});
  T.act('tab','home');T.act('sa');T.act('sago','reg');const r=T.UI.saRec;ok(r&&r.stop,kind+': stopped');ok(r.stop.k===kind,kind+': stop kind '+r.stop.k+' ('+r.stop.s+')');
  ok(S.ph==='reg','stopped in the regular season');ok(r.res.length<=2,kind+': stopped by the forced week ('+r.res.length+' weeks)');ok(/Needs you/.test(f.page())&&/data-a="sajump"/.test(f.page()),kind+': recap shows the stop and a jump');
  T.act('sajump',r.stop.go);ok(!T.UI.saRec,'jump closes the recap');console.log(`stop ${kind}: after ${r.res.length} week(s): ${r.stop.t}. ${r.stop.s.replace(/<[^>]+>/g,'').slice(0,90)}`);return {T,S,r}}
forced('inj',(T,S)=>{const qb=T.starters('QB')[0];return()=>{qb.inj=6;qb.ijn='Knee';qb.injk=S.wkey}});
forced('flip',(T,S)=>{const p=S.pool.find(x=>x.cm==null&&!x.tp);p.b=1;p.of=1;p.cm=S.u;const other=S.T.find(t=>t.id!==S.u).id;return()=>{p.cm=other}});
forced('ad',(T,S)=>()=>{S.ad.warn=1});
{const f=boot('../index.html'),T=f.T;T.newDynasty('Visit Coach',33);const S=T.S;while(S.wk<2)T.completeRound();T.UI.saMute=but('visit');
  // book a visit for next week's game: done on the first roundDone of the run, so the snapshot of week 3 sees it
  const p=S.pool.find(x=>x.cm==null&&!x.tp);p.b=1;p.of=1;let st=0;T.on('roundDone',()=>{if(st===0){st=1;p.vw=S.rw.w+1}else if(st===1){st=2;p.cm=S.u}});
  T.act('sa');T.act('sago','reg');const r=T.UI.saRec;ok(r.stop&&r.stop.k==='visit','visit decision stops: '+(r.stop&&r.stop.k));console.log(`stop visit (booked): after ${r.res.length} weeks: ${r.stop.s.replace(/<[^>]+>/g,'').slice(0,80)}`)}
// costly event: rivalry week always brings one, so with only 'ev' live the run stops before the end
{const f=boot('../index.html'),T=f.T;T.newDynasty('Event Coach',40);const S=T.S;T.UI.saMute=but('ev');T.act('sa');T.act('sago','reg');const r=T.UI.saRec;
  ok(r.stop&&r.stop.k==='ev'&&S.ev&&['injury','rival'].includes(S.ev.k),'costly event stops');ok(/Decision this week/.test((T.act('sadone'),f.page())),'the decision is waiting on the hub');console.log(`stop ev: after ${r.res.length} weeks: ${r.stop.t}`)}
// 3. the other targets
{const f=boot('../index.html'),T=f.T;T.newDynasty('Target Coach',14);const S=T.S;T.UI.saMute=ALL;
  const big=T.saTargets().find(t=>t.k==='big');if(big){const r=T.saRun('big');const gm=T.uGame(),op=gm&&(gm.h===S.u?gm.a:gm.h);ok(gm&&(gm.rv||(S.rk[op]||99)<=25),'next big game reached: '+big.s);console.log(`next big game: ${r.res.length} weeks -> ${S.T[op].n}${gm.rv?' (rivalry)':' #'+S.rk[op]}`)}
  const r2=T.saRun('cr');ok(T.crPub()&&S.ph==='reg','first committee ranking reached after '+r2.res.length+' weeks');ok(!T.saTargets().some(t=>t.k==='cr'),'committee target gone once published');
  const r3=T.saRun('sign');ok(S.rw.esd&&T.isPost(),'early signing day reached: '+S.ph);ok(!T.saTargets().length||!T.saTargets().some(t=>t.k==='sign'),'signing target gone');console.log(`committee after ${r2.res.length} weeks, signing day after ${r3.res.length} more (${S.ph})`)}
// 4. a whole season unmuted: tap Sim to end of regular season until it gets there
{const f=boot('../index.html'),T=f.T;T.newDynasty('Real Coach',7);const S=T.S;let runs=0,weeks=0;const why={};
  while(S.ph==='reg'&&runs<30){T.act('sa');T.act('sago','reg');const r=T.UI.saRec;runs++;weeks+=r.res.length;if(r.stop)why[r.stop.k]=(why[r.stop.k]||0)+1;ok(r.res.length>=1,'every run plays at least one week');T.act('sadone')}
  ok(S.ph==='ccg'&&weeks===S.sch.length,'season finished with every week in a recap ('+weeks+')');console.log(`unmuted season: ${runs} runs, stops ${JSON.stringify(why)}`)}
// 5. v1 save mid-season
{const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',5);for(let i=0;i<4;i++){if(old.T.uGame())old.T.act('sim');else old.T.act('adv')}
  const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=JSON.stringify(old.T.S);nu.T.S=nu.T.loadLocal();const S=nu.T.S;ok(S&&S.ph==='reg','v1 save loaded mid-season');nu.T.UI.saMute=ALL;
  nu.T.act('tab','home');nu.T.act('sa');nu.T.act('sago','reg');ok(S.ph==='ccg'&&nu.T.UI.saRec&&!nu.T.UI.saRec.stop,'v1 save sims to the end of the regular season');console.log('v1 save: '+nu.T.UI.saRec.res.length+' weeks')}
console.log('sim ahead OK');
