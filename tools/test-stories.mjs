// Storylines tests (backlog #8), seeded and headless. Usage: node tools/test-stories.mjs [-v]
// Proves: over a simmed season at least 3 arcs open and close; no headline template repeats inside a season;
// the cards ride the first recap page (no new recap step, so no extra taps); old saves upgrade and play on.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const V=process.argv.includes('-v');
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function boot(file,seed){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const M=Object.create(Math);M.random=rng(seed);
 const ctx={console,Math:M,JSON,Date,Promise,setTimeout,clearTimeout,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[],insertAdjacentHTML(){}});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const STEPS=new Set(['res','ups','grd','rec','t25','pic']);
const strip=s=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
// Play one season the way the phone does: sim, then look at the recap (which renders the cards) and the hub.
function season(T,tag){const S=()=>T.S,yr=S().yr;let n=0,shown=[],weeksWith=0,rounds=0,hubLines=0,closed=null;
 while(S().yr===yr&&n++<400){const s=S();
  if(s.ph==='off'){if(!closed)closed=s.st.d.slice();if(s.off.step<T.offSteps().length-1)T.act('next');else if(s.off.fired)T.act('job',String(s.off.offers[0]));else T.act('stay');continue}
  if(T.uGame())T.act('sim');else T.completeRound();rounds++;
  const sh=T.UI.show;ok(sh,'recap built after each round');
  const res=T.gdShowView();ok(sh.steps.every(k=>STEPS.has(k)),'no extra recap step: '+sh.steps.join(','));
  const cards=S().st.wk&&S().st.wk.c||[];
  if(cards.length){weeksWith++;ok(cards.length<=4,'at most 4 cards ('+cards.length+')');ok(cards.filter(c=>c.ph!=='p').length<=2,'at most 2 open/build cards a week');
   ok(sh.steps[0]==='res'&&res.includes('st-cs'),'cards on the first recap page');for(const c of cards)ok(res.includes(c.h),'card text rendered');
   for(const c of cards)if(!shown.some(x=>x===c))shown.push(c)}
  if(T.stHub())hubLines++;
  for(const v of T.views())if(!/^(offView|gameView)$/.test(v.name))v(T.recs());
  T.UI.show=null}
 ok(closed,'reached the offseason');
 // template ids and headline text never repeat inside the season
 const ids=shown.map(c=>c.tid),txt=shown.map(c=>c.h);ok(new Set(ids).size===ids.length,'template repeated in '+yr+': '+ids.filter((x,i)=>ids.indexOf(x)!==i));
 ok(new Set(txt).size===txt.length,'headline repeated');
 // arcs that showed an opening card and a payoff card
 const full=closed.filter(d=>d.h&&d.s>=2),kinds=new Set(full.map(d=>d.k));
 ok(full.length>=3,`at least 3 arcs open and close in ${yr} (${full.length}: ${full.map(d=>d.k).join(',')})`);
 ok(shown.every(c=>c.h&&c.s&&!/undefined|NaN|null|\[object/.test(c.h+c.s)),'no broken facts');
 ok(shown.every(c=>!/\b(EA|NCAA|College Football)\b/.test(strip(c.h+' '+c.s))),'original names only');
 if(V){console.log(`--- ${tag} ${yr}`);for(const c of shown)console.log(`  [${c.k}/${c.ph}${c.stg}] ${strip(c.h)} | ${strip(c.s)}`)}
 console.log(`${tag} ${yr}: ${shown.length} cards in ${weeksWith}/${rounds} rounds, ${full.length} arcs opened and paid off (${[...kinds].join(', ')}), hub line ${hubLines} rounds`);
 return{shown,full,kinds}}
const allKinds=new Set();
for(const [seed,uid] of [[11,14],[27,30],[4242,46]]){const {T}=boot('../index.html',seed);T.newDynasty('Story Coach',uid);T.S.rw.auto=1; // assistants run recruiting, as a simming player wouldok(T.S.st&&Array.isArray(T.S.st.a),'S.st created by onUpgrade');
 const j=JSON.stringify(T.S);T.upgradeSave(T.S);ok(JSON.stringify(T.S)===j,'upgrade idempotent');
 let prev=null;for(let y=0;y<2;y++){const r=season(T,'seed '+seed);for(const k of r.kinds)allKinds.add(k);
  if(prev){const a=new Set(prev.shown.map(c=>c.tid)),b=r.shown.map(c=>c.tid),rep=b.filter(x=>a.has(x)).length;if(V)console.log('  templates reused from last season:',rep,'of',b.length)}prev=r}}
ok(allKinds.size>=4,'several arc kinds pay off across runs ('+[...allKinds].join(',')+')');
{ // the template bank is clean: each template produces text from a full set of facts
 const {T}=boot('../index.html',1);let n=0;for(const k in T.STT)for(const ph in T.STT[k])n+=T.STT[k][ph].length;ok(n>=120,'template bank size '+n);console.log('template bank:',n,'templates over',Object.keys(T.STT).length,'arc kinds')}
{ // v1 saves at every phase upgrade cleanly and grow storylines
 const old=boot('../original/index.v1.html',5);old.T.newDynasty('Old Coach',7);const snaps=[];
 for(let i=0;i<60;i++){const ph=old.T.S.ph;if(i===5||(ph!=='reg'&&!snaps.some(s=>s.ph===ph)))snaps.push({ph,j:JSON.stringify(old.T.S)});if(ph==='off')break;if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
 for(const sn of snaps){const nu=boot('../index.html',9);nu.store['saturday-dynasty-v1']=sn.j;const T=nu.T;T.S=T.loadLocal();const S=T.S;
  ok(S.st&&S.st.y===S.yr&&Array.isArray(S.st.a),'v1 '+sn.ph+': S.st filled');const j=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===j,'v1 upgrade idempotent '+sn.ph);T.stHub();
  let n=0,cards=0;const y0=S.yr;while(T.S.yr===y0&&n++<400){if(T.S.ph==='off'){if(T.S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound();if(T.UI.show){T.gdShowView();cards+=(T.S.st.wk&&T.S.st.wk.c.length)||0;T.UI.show=null}}
  const r=season(T,'v1 '+sn.ph+' next');console.log(`v1 save from ${sn.ph}: ${cards} cards to finish that season, ok`)}}
console.log('stories tests OK');
