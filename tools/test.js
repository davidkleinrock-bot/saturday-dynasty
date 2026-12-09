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
require('./test-program')(ok,load,FILE);
console.log(`${checks-fails}/${checks} checks passed`);process.exit(fails?1:0);
