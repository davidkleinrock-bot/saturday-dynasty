// Headless tests: new dynasties over several seasons, every view renders, and every v1 save fixture migrates and keeps playing.
// Usage: node tools/test.js [seasons]
const {load}=require('./harness');const fs=require('fs'),path=require('path');
const FILE=path.join(__dirname,'..','index.html');const SEASONS=+process.argv[2]||3;
let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.error('FAIL:',m)}};
function renderAll(T,tag){const rc=T.recs();for(const v of T.views()){try{if(v.name==='offView'&&!T.S.off)continue;const h=v.name==='gameView'?(T.S.live?v():''):v(rc);ok(typeof h==='string',tag+' '+v.name+' returns string');ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/data-[a-z]+="[^"]*"/g,'')),tag+' '+v.name+' has no undefined/NaN: '+((h.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)||[])[0]))}catch(e){ok(false,tag+' '+v.name+' threw '+e.stack.split('\n').slice(0,3).join(' | '))}}}
function simWeek(T){if(T.S.live){T.simGame(T.S.live);T.finishUser(T.S.live);return}const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a,true);T.simGame(g);T.finishUser(g)}else T.completeRound()}
function playSeason(T,tag){let n=0;const y=T.S.yr;while(T.S.ph!=='off'&&n++<80){simWeek(T);if(n%4===0)renderAll(T,tag+' y'+y+' n'+n)}ok(T.S.ph==='off',tag+' season '+y+' reached offseason (ph='+T.S.ph+')');renderAll(T,tag+' offseason '+y);
  if(T.S.off){const n=(T.offSteps?T.offSteps():5);for(let i=0;i<n&&T.S.off;i++){T.S.off.step=i;renderAll(T,tag+' offstep'+i)}}
  T.nextYear();ok(T.S.ph==='reg'&&T.S.yr===y+1,tag+' advanced to '+(y+1));}
function sanity(T,tag){const S=T.S;ok(S.v===T.SAVE_V,tag+' save version '+S.v);ok(S.ros.length>=30,tag+' roster size '+S.ros.length);ok(Array.isArray(S.T)&&S.T.length>=40,tag+' teams');
  for(const t of S.T){ok(typeof t.n==='string'&&t.n.length>0,tag+' team name');}
  const js=JSON.stringify(S);ok(js.length<4.5e6,tag+' save size '+js.length);ok(!/NaN/.test(js.replace(/"[^"]*NaN[^"]*"/g,'')),tag+' no NaN in save');}
// 1) fresh dynasties
for(const [seed,team] of [[101,0],[202,17],[303,39],[404,71]]){const T=load(FILE,seed);T.newDynasty('Test Coach',team,null);sanity(T,'new'+seed);renderAll(T,'new'+seed);
  for(let s=0;s<SEASONS;s++)playSeason(T,'new'+seed);sanity(T,'new'+seed+' end');
  // live game played snap by snap
  const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a);T.S.live=g;let k=0;while(!g.over&&k++<400){T.play(g,T.autoOff(g),T.autoDef(g));if(k%25===0)renderAll(T,'live'+seed)}ok(g.over,'live game finishes');T.finishUser(g)}
  // round-trip through JSON (what localStorage does)
  const T2=load(FILE,seed+1);T2.S=T2.migrate(JSON.parse(JSON.stringify(T.S)));ok(!!T2.S,'roundtrip migrate');renderAll(T2,'roundtrip'+seed);simWeek(T2);}
// 2) v1 fixtures from the original game
const FX=path.join(__dirname,'..','tests','fixtures');
for(const f of fs.readdirSync(FX).filter(f=>f.endsWith('.json'))){const raw=JSON.parse(fs.readFileSync(path.join(FX,f),'utf8'));const T=load(FILE,5);
  ok(T.okSave(raw),f+' accepted');const S=T.migrate(raw);T.S=S;ok(!!S,f+' migrated');if(!S)continue;sanity(T,f);renderAll(T,f);
  // also via localStorage boot path
  const T3=load(FILE,6);T3.__store[T3.KEY]=JSON.stringify(JSON.parse(fs.readFileSync(path.join(FX,f),'utf8')));const L=T3.loadLocal();ok(L&&L.v===T3.SAVE_V,f+' loadLocal migrates');
  if(S.ph==='off'){T.nextYear()}playSeason(T,f);playSeason(T,f+'#2');sanity(T,f+' after');}
require('./test-league')(ok,load,FILE);
require('./test-players')(ok,load,FILE);
// 3) recruiting: a simple bot recruits for the user; check budgets, board cap, signing for user and CPU teams, v1 board migration.
function bot(T){const S=T.S;if(S.ph==='off')return;const u=S.u,ps=Math.round((S.T[u].pr-46)/9);
  for(const p of T.board())if(p.lo||(p.cm!=null&&p.cm!==u&&!T.plist(p).some(x=>x.id===u)))T.rcRemove(p);
  for(const p of S.pool.filter(p=>!p.b&&!p.lo&&p.cm==null&&p.st<=ps+1&&p.st>=ps-1).sort((a,b)=>T.rMult(b)-T.rMult(a))){if(T.board().length>=T.RBOARD)break;T.rcAdd(p)}
  const B=T.board().filter(p=>!p.lo&&p.stg<5).sort((a,b)=>b.st-a.st);
  B.forEach((p,i)=>{if(p.sc<2)T.rcScout(p);T.rcOffer(p);if(!p.nr)T.rcNil(p,1);if(p.mo&&p.stg>=1)p.pk=p.mo[0];T.rcPlan(p,i<6?2:1,i<6&&p.stg>=1?1:0);if(i<4&&T.visitOpen())T.rcVisit(p)})}
function rcCheck(T,tag){const S=T.S;ok(T.board().length<=T.RBOARD,tag+' board <= '+T.RBOARD+' ('+T.board().length+')');ok(S.hrs>=0,tag+' hours not negative ('+S.hrs+')');
  ok(S.pool.every(p=>(p.hw|0)<=T.RCAP),tag+' per-player weekly cap');ok(T.nilUsed()<=S.rcx.nb+1,tag+' NIL within budget')}
for(const [seed,team] of [[404,3],[505,25]]){const T=load(FILE,seed);T.newDynasty('Bot',team,null);const tag='bot'+seed;
  ok(T.S.pool.length>=Math.round(T.S.T.length*4),tag+' pool scales with teams ('+T.S.pool.length+')');
  for(let s=0;s<2;s++){let n=0,y=T.S.yr;while(T.S.ph!=='off'&&n++<80){bot(T);rcCheck(T,tag+' y'+y+' n'+n);if(n%5===0)renderAll(T,tag+' y'+y+' n'+n);
      for(const p of T.board().slice(0,3)){const h=T.prospectSheet(p.i);ok(!/undefined|NaN/.test(h),tag+' sheet ok '+((h.match(/.{0,60}(undefined|NaN).{0,40}/)||[])[0]))}simWeek(T)}
    const o=T.S.off,cr=T.classRanks();ok(o&&o.cls.length>=3&&o.cls.length<=40,tag+' user class size '+(o&&o.cls.length));
    ok(cr.filter(x=>x.n>0).length>=T.S.T.length*.75,tag+' CPU classes signed ('+cr.filter(x=>x.n>0).length+' teams)');
    ok(T.S.pool.filter(p=>!p.tr).every(p=>p.cm!=null&&p.stg===5),tag+' every HS prospect signed somewhere');
    ok(T.S.rcx.esd&&T.S.rcx.nsd,tag+' early and national signing days ran');ok(o.crk&&o.crk.length===10,tag+' class rankings');
    ok(T.S.pool.some(p=>p.tr),tag+' transfer portal opened');const own=T.S.pool.filter(p=>p.tr&&p.fr===T.S.u);
    ok(own.every(p=>p.cm===T.S.u||!T.S.ros.some(x=>x.i===p.rid)),tag+' own portal players leave unless won back ('+own.length+')');console.log(tag,'year',y,'class',o.cls.length,'rank',o.clsRank,'open',T.openSpots(),'portal',T.S.pool.filter(p=>p.tr&&p.cm===T.S.u).length);
    T.nextYear()}}
// v1 board survives migration
{const FX=path.join(__dirname,'..','tests','fixtures');const raw=JSON.parse(fs.readFileSync(path.join(FX,'v1-midseason.json'),'utf8'));const pool=raw.pool;for(let i=0;i<20;i++){const p=pool[i];p.b=1;p.ui=10+i*3;if(i<12)p.of=1;if(i<5)p.sc=1}
  pool[0].cm=raw.u;pool[1].cm=raw.u;pool[2].cm=(raw.u+1)%raw.T.length;pool[3].vs=1;const keep=pool.slice(0,20).map(p=>({i:p.i,ui:p.ui,of:p.of,cm:p.cm}));
  const T=load(FILE,9);const S=T.migrate(raw);T.S=S;const B=T.board();ok(B.length===20,'v1 board kept ('+B.length+')');
  ok(keep.every(k=>{const p=S.pool.find(x=>x.i===k.i);return p&&p.b&&p.ui===k.ui&&p.of===k.of&&p.cm===k.cm}),'v1 board interest/offers/commits kept');
  ok(S.pool.every(p=>p.mo.length===3&&p.db&&p.h&&p.tw&&p.stg!=null),'v1 prospects upgraded');ok(S.pool[0].stg===4&&S.pool[0].sc===3,'v1 commit is a hard commit, scouted kept');ok(S.pool[3].ov===1,'v1 booked visit kept');
  ok(S.hrs>50&&S.rcx.hb===S.hrs,'v1 hours rescaled ('+S.hrs+')');renderAll(T,'v1board');T.migrate(S);ok(T.board().length===20&&S.pool[0].cm===S.u,'migration idempotent');
  const mine=[pool[0].i,pool[1].i];let n=0;while(T.S.ph!=='off'&&n++<80){rcCheck(T,'v1board n'+n);simWeek(T)}
  ok(T.S.off.cls.length>=2,'v1 commits signed at NSD ('+T.S.off.cls.length+')');ok(mine.every(i=>T.S.pool.find(p=>p.i===i).cm===T.S.u),'v1 hard commits held');
  const js=JSON.stringify(T.S);ok(js.length<600000,'save size with recruiting '+js.length);console.log('save size',js.length)}
require('./test-program')(ok,load,FILE);
console.log(`${checks-fails}/${checks} checks passed`);process.exit(fails?1:0);
