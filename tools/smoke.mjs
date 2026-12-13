// Headless smoke test: runs the game's script in Node (no DOM) via the globalThis.__T test hook.
// Usage: node tools/smoke.mjs [seasons]
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
const store={};
const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Object,Array,String,Number,Set,Map,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};
ctx.globalThis=ctx;ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(code,ctx);
// After boot (which took the no-DOM path), give render() a tiny inert DOM.
const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};
const T=ctx.__T;if(!T)throw new Error('no __T hook');
export {T,ctx,store};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
// League shape and calendar checks for the season that just started.
function checkSchedule(S){
  ok(S.T.length===72,'72 schools');const cs=T.confs();ok(cs.length===6,'6 conferences');
  for(const c of cs)ok(S.T.filter(t=>t.cf===c).length===12,'12 per conference');
  ok(S.T.every(t=>!t.m),'no mascots');ok(S.T.every(t=>t.riv!=null&&S.T[t.riv].riv===t.id&&t.tr),'every school has a rival + trophy');
  ok(S.sch.length===14,'Week 0 + weeks 1-13');
  const cnt={},conf={},nc={},seen=new Set();
  S.sch.forEach((wk,w)=>{const inWk=new Set();for(const g of wk){for(const id of [g.h,g.a]){ok(!inWk.has(id),'one game per team per week');inWk.add(id);cnt[id]=(cnt[id]||0)+1;if(g.c)conf[id]=(conf[id]||0)+1;else nc[id]=(nc[id]||0)+1}
    const k=Math.min(g.h,g.a)+'_'+Math.max(g.h,g.a);ok(!seen.has(k),'no repeat pairings');seen.add(k);ok(!!g.c===(S.T[g.h].cf===S.T[g.a].cf),'conf flag');if(w===13)ok(S.T[g.h].riv===g.a&&g.rv,'week 13 is rivalry week')}});
  for(const t of S.T){ok(cnt[t.id]===12,'12 games for '+t.n+' got '+cnt[t.id]);ok(conf[t.id]===8&&nc[t.id]===4,'8 conf + 4 non-conf');
    const off=S.sch.slice(1).filter(wk=>!wk.some(g=>g.h===t.id||g.a===t.id)).length+(S.sch[0].some(g=>g.h===t.id||g.a===t.id)?-1:0);ok(off===1,'one bye in weeks 1-13 for non-week-0 teams ('+t.n+' '+off+')')}
  ok(S.sch[0].length>0,'week 0 games');
}
function checkPost(S){
  ok(S.seed.length===12&&new Set(S.seed).size===12,'12-team field');ok(S.po[0].length===4,'4 first-round games');
  const champs=S.cch,cr=S.cr;ok(Object.keys(cr).length===72,'committee ranking published');
  const sortedCh=[...champs].sort((a,b)=>cr[a]-cr[b]);ok(sortedCh.slice(0,5).every(id=>S.seed.includes(id)),'five best champions in');
  ok(S.seed.slice(0,4).every(id=>champs.includes(id)),'byes go to champions');
  for(let i=0;i<4;i++){const g=S.po[0][i],hi=S.seed[4+i];ok(g.h===hi&&g.a===S.seed[11-i],'first round at higher seed')}
  const rc=T.recs();ok(S.bowls.length>=8,'bowls for eligible teams ('+S.bowls.length+')');
  const ids=new Set();for(const g of [...S.po[0],...S.bowls]){for(const id of [g.h,g.a]){ok(!ids.has(id),'one postseason game');ids.add(id)}}
  for(const g of S.bowls){ok(rc[g.h].w>=6&&rc[g.a].w>=6,'bowl teams have 6+ wins');ok(!S.seed.includes(g.h)&&!S.seed.includes(g.a),'bowl teams not in playoff');ok(g.n,'named bowl')}
  if(rc[S.u].w>=6&&!S.seed.includes(S.u))ok(S.bowls.some(g=>g.h===S.u||g.a===S.u),'eligible user gets a bowl');
}
function playSeason(tag){const S0=T.S,yr=S0.yr;let rkW=0,rkDrop=0,guard=0,maxMs=0,weeks=0,sawPost=false,userPO=0,userBowl=0;
  checkSchedule(T.S);
  while(T.S.yr===yr&&guard++<5000){const S=T.S;
    if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}
    if(S.ph==='p1'&&!sawPost){sawPost=true;checkPost(S);if(T.seedOf(S.u))userPO=1;if(T.uBowl())userBowl=1;for(const v of T.views())if(!/^(offView|gameView)$/.test(v.name))v(T.recs())}
    const reg=S.ph==='reg',t0=performance.now(),rk0={...S.rk},rc0=reg?T.recs():null;
    const g=T.uGame();if(g)T.act('sim');else T.completeRound();
    if(reg){maxMs=Math.max(maxMs,performance.now()-t0);weeks++;const rc1=T.recs();for(const t of T.S.T)if(rk0[t.id]<=25&&rc1[t.id].w>rc0[t.id].w){rkW++;if(T.S.rk[t.id]-rk0[t.id]>=3)rkDrop++}}
  }
  ok(sawPost,'postseason happened');const h=T.S.hist[0];
  console.log(`${tag} season ${yr}: ${h.w}-${h.l} ${h.post}; champ ${T.S.champs[0].n}; ${weeks} weeks, slowest week ${maxMs.toFixed(0)}ms`);
  ok(rkDrop/rkW<.06,'ranked winners rarely fall 3+ spots ('+rkDrop+'/'+rkW+')');
  ok(maxMs<400,'week sim fast enough ('+maxMs.toFixed(0)+'ms)');
  return{userPO,userBowl};
}
if(import.meta.url===`file://${process.argv[1]}`){
  const n=+(process.argv[2]||3);
  T.newDynasty('Test Coach',0);
  for(let y=0;y<n;y++)playSeason('');
  for(const v of T.views()){try{v(T.recs())}catch(e){if(!/live|g is|reading '(pos|step)'/.test(e.message))throw new Error('view error '+v.name+': '+e.message)}}
  // A stacked user team should reach the playoff and play in it.
  T.newDynasty('Stacked',24);for(const p of T.S.ros){p.o=97;p.pt=99}T.calcUR();
  const r=playSeason('stacked');ok(r.userPO,'stacked user team makes the 12-team playoff');
  ok(/National champions|Lost in the/.test(T.S.hist[0].post),'user played in the playoff: '+T.S.hist[0].post);
  console.log('OK');
  await import('./test-program.mjs');
}
