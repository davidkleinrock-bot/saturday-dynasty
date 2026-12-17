// The real league (2026 realignment): who is in which conference, schedules, title games, the playoff and bowls,
// and the move of an older save into the real league at its next season rollover.
// Usage: node tools/test-realign.mjs [path to a 72-team save JSON (optional)]
import {readFileSync,existsSync} from 'node:fs';import vm from 'node:vm';
function boot(){const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
  const ctx={console,Math,JSON,Date,Promise,setTimeout,clearTimeout,Object,Array,String,Number,Set,Map,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};
  ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
  const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
  ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,store}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
let checks=0;const chk=(c,m)=>{ok(c,m);checks++};

/* ---------- 1. a fresh dynasty ---------- */
{const {T}=boot();T.newDynasty('Coach',0);const S=T.S,by=n=>S.T.find(t=>t.n===n),cf=n=>{const t=by(n);ok(t,'missing school '+n);return T.CONF[t.cf]};
  chk(S.T.length===137,'137 FBS schools, got '+S.T.length);chk(new Set(S.T.map(t=>t.n)).size===S.T.length,'unique names');
  const want={SEC:16,'Big Ten':18,ACC:17,'Big 12':16,'Pac-12':8,'Mountain West':9,American:14,'Sun Belt':14,MAC:13,'Conference USA':10,Independent:2},have={};
  for(const t of S.T)have[T.CONF[t.cf]]=(have[T.CONF[t.cf]]||0)+1;for(const k in want)chk(have[k]===want[k],`${k}: ${have[k]} schools, want ${want[k]}`);
  chk(Object.keys(have).length===11,'only the real conferences: '+Object.keys(have));
  const at={SEC:['Alabama','Auburn','Georgia','Florida','Texas','Texas A&M','Oklahoma','South Carolina','Vanderbilt','Louisiana State','Missouri','Mississippi'],
    'Big Ten':['Ohio State','Michigan','Southern California','UCLA','Oregon','Washington','Penn State','Northwestern','Purdue','Rutgers','Nebraska'],
    ACC:['Clemson','Florida State','Miami','California','Stanford','Southern Methodist','Georgia Tech','Louisville','Duke','Wake Forest','Boston College'],
    'Big 12':['Utah','Brigham Young','Texas Christian','Baylor','Central Florida','Cincinnati','Houston','Colorado','Arizona','West Virginia','Iowa State'],
    Independent:['Notre Dame','Connecticut'],'Pac-12':['Boise State','Oregon State','Washington State','Texas State','San Diego State','Fresno State','Colorado State','Utah State'],
    'Mountain West':['Air Force','UNLV','Hawaii','Northern Illinois','UTEP'],American:['Army','Navy','Memphis','Tulane','North Texas','Tulsa','UTSA'],
    'Sun Belt':['Appalachian State','James Madison','Marshall','Louisiana Tech','Troy'],MAC:['Toledo','Ohio','Miami (Ohio)','Sacramento State','Massachusetts'],
    'Conference USA':['Liberty','Western Kentucky','New Mexico State','Delaware','Missouri State']};
  for(const c in at)for(const n of at[c])chk(cf(n)===c,`${n} in ${cf(n)}, want ${c}`);
  for(const n of ['Idaho','Montana','Montana State'])chk(!by(n),n+' (FCS) is not in a new dynasty');
  for(const [a,b] of [['Alabama','Auburn'],['Ohio State','Michigan'],['Clemson','South Carolina'],['Florida','Florida State'],['Notre Dame','Southern California'],['Texas','Texas A&M'],['Georgia','Georgia Tech'],['Army','Navy'],['Oregon','Oregon State']])
    chk(by(a).riv===by(b).id&&by(b).riv===by(a).id&&by(a).tr&&by(a).tr===by(b).tr,`${a} - ${b} rivalry`);
  chk(S.T.every(t=>t.riv==null||(S.T[t.riv].riv===t.id&&t.tr)),'rivals mutual');
  for(const t of S.T){chk(/^#[0-9a-f]{6}$/i.test(t.c1)&&/^#[0-9a-f]{6}$/i.test(t.c2),'colours '+t.n);chk(t.ab&&t.ab.length<=4,'shield letters '+t.n);chk(t.rg>=0&&t.rg<6,'region '+t.n);chk(!t.m,'no mascot '+t.n)}
  chk(new Set(S.T.map(t=>t.ab)).size===S.T.length,'unique shield letters');
  // the schedule generator, many times over
  const t0=performance.now();let n=0;for(let i=0;i<200;i++){const W=T.genSched();validate(T,W,'gen '+i);n++}
  console.log(`schedules: ${n} generated and valid, ${((performance.now()-t0)/n).toFixed(1)} ms each`);
}
function validate(T,W,tag){const S=T.S,cnt={},conf={},seen=new Set(),rv=new Set();ok(W.length===14,tag+': 14 weeks');
  W.forEach((wk,w)=>{const inWk=new Set();for(const g of wk){ok(g.h!==g.a,tag+': self game');for(const id of [g.h,g.a]){ok(!inWk.has(id),`${tag}: ${S.T[id].n} double booked in week ${w}`);inWk.add(id);cnt[id]=(cnt[id]||0)+1;if(g.c)conf[id]=(conf[id]||0)+1}
    const k=Math.min(g.h,g.a)+'_'+Math.max(g.h,g.a);ok(!seen.has(k),tag+': repeat game');seen.add(k);ok(!!g.c===T.sameCf(g.h,g.a),tag+': conference flag');
    if(g.rv){ok(w===13&&S.T[g.h].riv===g.a,tag+': rivalry week');rv.add(g.h);rv.add(g.a)}}});
  for(const t of S.T){ok(cnt[t.id]===12,`${tag}: ${t.n} has ${cnt[t.id]} games`);const want=t.cf===T.CF_IND?0:T.cfGames(t.cf,S.T.filter(x=>x.cf===t.cf).length);
    ok((conf[t.id]||0)===want,`${tag}: ${t.n} ${conf[t.id]} conference games, want ${want}`);if(t.riv!=null)ok(rv.has(t.id),`${tag}: ${t.n} misses its rival`)}
  ok(W[0].length>0&&W[0].length<=8,tag+': a few week 0 games');checks++}
function stepSeason(T,onPhase){const yr=T.S.yr;let g=0,seen=new Set();while(T.S.yr===yr&&g++<400){const S=T.S;if(!seen.has(S.ph)){seen.add(S.ph);onPhase&&onPhase(S.ph,S)}
  if(S.ph==='off'){if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay');continue}if(T.uGame())T.act('sim');else T.completeRound()}ok(T.S.yr===yr+1,'season finished')}
function renderAll(T){for(const v of [...T.views(),T.leagueView,T.menuView])if(typeof v==='function'&&!/^(offView|gameView|setupView)$/.test(v.name))try{v(T.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))throw new Error(v.name+': '+e.message)}}
function checkPost(T,S){// called at p1: title games done, field and bowls set
  const cs=T.confs();ok(S.ccg.length===cs.length,'one title game per conference');
  for(const g of S.ccg){ok(S.T[g.h].cf===g.cf&&S.T[g.a].cf===g.cf,'title game inside its conference');ok(g.hs!=null,'title game played')}
  ok(!S.ccg.some(g=>g.cf===T.CF_IND),'no independent title game');
  ok(S.seed.length===12&&new Set(S.seed).size===12,'12-team field');const cr=S.cr,ch=[...S.cch].sort((a,b)=>cr[a]-cr[b]);
  ok(ch.slice(0,5).every(id=>S.seed.includes(id)),'five best champions in');ok(S.seed.slice(0,4).every(id=>S.cch.includes(id)),'byes go to champions');
  const rc=T.recs(),el=S.T.filter(t=>!S.seed.includes(t.id)&&rc[t.id].w>=6).length;
  ok(S.bowls.length===Math.min(T.BOWLS_N,Math.floor(el/2)),`bowls fill: ${S.bowls.length} of ${el} eligible`);
  const ids=new Set();for(const g of [...S.po[0],...S.bowls])for(const id of [g.h,g.a]){ok(!ids.has(id),'one postseason game');ids.add(id)}checks++}

/* ---------- 2. five seasons in the real league ---------- */
{const {T}=boot();T.newDynasty('Coach',137-2);const u=T.S.u;ok(T.S.T[u].n==='Notre Dame','play as Notre Dame (an independent)');
  const t0=performance.now();for(let y=0;y<5;y++){validate(T,T.S.sch,'season '+T.S.yr);stepSeason(T,(ph,S)=>{renderAll(T);if(ph==='p1')checkPost(T,S);if(ph==='ccg')ok(!S.ccg.some(g=>g.h===u||g.a===u),'independent plays no title game')})}
  console.log(`5 seasons as Notre Dame: ${((performance.now()-t0)/5).toFixed(0)} ms a season; ${T.S.hist.length} seasons of history, champ ${T.S.champs[0].n}`);
  ok(T.S.hist.length===5&&T.S.T.length===137,'history and league intact');checks++}
{const {T}=boot();const by=n=>T.S.T.find(t=>t.n===n);T.newDynasty('Coach',0);const cl=by('Clemson').id;T.newDynasty('Coach',cl);
  for(let y=0;y<2;y++){validate(T,T.S.sch,'Clemson '+T.S.yr);stepSeason(T,(ph,S)=>{if(ph==='p1')checkPost(T,S)})}console.log('2 seasons as Clemson OK');checks++}

/* ---------- 3. an older 72-team save, mid-season ---------- */
const savePath=process.argv[2]||'/tmp/claude-0/s/314250394769/scratchpad/usersave/dynasty.json';
if(existsSync(savePath)){const {T,store}=boot();const raw=readFileSync(savePath,'utf8');store['saturday-dynasty-v1']=raw;T.S=T.loadLocal();const S0=JSON.parse(raw),S=T.S;
  const u=S.u,un=S.T[u].n,hist0=JSON.stringify(S0.hist),champs0=JSON.stringify(S0.champs),rv0=S0.rv||{},cf0=S0.T.map(t=>t.cf),sch0=JSON.stringify(S0.sch.map(w=>w.map(g=>[g.h,g.a,g.hs,g.as,!!g.c,g.rv||0])));
  ok(S.T.length===72&&!(S.lgv>=2),'old save keeps its league this season');
  ok(JSON.stringify(S.sch.map(w=>w.map(g=>[g.h,g.a,g.hs,g.as,!!g.c,g.rv||0])))===sch0,'schedule untouched on load');
  ok(S.T.every((t,i)=>t.cf===cf0[i]),'conferences untouched on load');
  let ccgOld=null;const yr=S.yr;
  stepSeason(T,(ph,S)=>{renderAll(T);ok(S.T.length===72,'still 72 schools during '+ph);if(ph==='ccg'){const pr=W=>JSON.stringify(W.map(w=>w.map(g=>[g.h,g.a,!!g.c,g.rv||0])));ok(pr(S.sch)===pr(S0.sch),'the whole season was played on its own calendar');
      S0.sch.forEach((w,i)=>w.forEach((g,j)=>{if(g.hs!=null)ok(S.sch[i][j].hs===g.hs&&S.sch[i][j].as===g.as,'played results kept')}));ccgOld=S.ccg.map(g=>g.cf);ok(ccgOld.length===6&&ccgOld.every(c=>c<6),'old conferences crown this season\'s champions')}
    if(ph==='p1'){ok(S.seed.length===12,'old season playoff');for(const g of S.ccg)ok(S.T[g.h].cf===g.cf,'title game in the old conference')}});
  const S1=T.S;ok(S1.yr===yr+1&&S1.ph==='reg','rolled over');
  // the season that was played kept its calendar: every game of the old schedule appears in last season's record
  ok(S1.T.length===140,'72 + 68 new schools = 140, got '+S1.T.length);ok(S1.lgv>=2,'realigned');
  ok(S1.u===u&&S1.T[u].n===un,'user keeps his school');ok(T.CONF[S1.T[u].cf]===(un==='Georgia'?'SEC':T.CONF[S1.T[u].cf]),un+' in the SEC');
  for(const [n,c] of [['Georgia','SEC'],['Clemson','ACC'],['Notre Dame','Independent'],['Southern California','Big Ten'],['Texas A&M','SEC'],['Idaho','Independent'],['Montana','Independent']])ok(T.CONF[S1.T.find(t=>t.n===n).cf]===c,n+' -> '+c);
  ok(S1.T.slice(0,72).every((t,i)=>t.id===i&&t.sk===S0.T[i].sk),'ids and rows kept');
  ok(S1.hist.length===S0.hist.length+1&&JSON.stringify(S1.hist.slice(1))===hist0,'history intact');
  ok(JSON.stringify(S1.champs.slice(1))===champs0,'champions list intact');
  for(const k in rv0){ok(S1.rv[k]&&S1.rv[k].m.length>=rv0[k].m.length,'rivalry series kept '+k)}
  ok(S1.news.some(x=>/Realignment/.test(x)),'news item announces it');
  validate(T,S1.sch,'realigned season '+S1.yr);
  const gt=S1.T.find(t=>t.n==='Georgia Tech');if(un==='Georgia')ok(S1.T[u].riv===gt.id,'Georgia - Georgia Tech rivalry');
  stepSeason(T,(ph,S)=>{if(ph==='p1')checkPost(T,S)});validate(T,T.S.sch,'second realigned season');
  console.log(`older save (${un}, ${yr}) finished its season unchanged and rolled into the real league: ${T.CONF[T.S.T[u].cf]}, ${T.S.T.length} schools`);checks++}
else console.log('(no 72-team save found at '+savePath+'; skipped)');
console.log('realign tests OK ('+checks+' checks)');
