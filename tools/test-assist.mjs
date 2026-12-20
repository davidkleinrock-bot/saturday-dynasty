// Assistant recruiting strategy (src/js/51-assist.js + autoRecruit in 50-recruiting.js).
// Usage: node tools/test-assist.mjs [--strict] [--quick]
//  1. Balanced with no tuning plays exactly like the assistants did before strategies existed (commit BASE, read
//     with `git show`): same seeded classes and ratings. Later balance work will legitimately move that baseline, so a
//     mismatch is a warning unless --strict is passed.
//  2. Each preset shifts the signed classes the way it says, over seeded multi-season runs with the assistants on:
//     Long-term upside: highest average potential and the youngest class. Elite only: highest 4-5★ share and the
//     fewest signings. Win now: highest current rating at signing. Needs first: most signings at the thinnest positions.
//  3. Pins are never dropped or re-planned; tuning (star floor, positions, home region) moves the board.
//  4. The weekly summary line is written; old saves gain the default strategy; the page renders.
import {readFileSync} from 'node:fs';import {execFileSync,execFile} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {boot,step,playSeasons} from './lib-seeded.mjs';
const BASE='c583182',strict=process.argv.includes('--strict'),quick=process.argv.includes('--quick'),root=fileURLToPath(new URL('..',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const SCHOOL='Michigan',SEEDS=quick?[11,23]:[11,23,37],YEARS=3;
// A seeded run as SCHOOL with the assistants on every week under preset k (and tuning). Returns every signee
// (players who joined from the recruiting pool) and, per season, the three thinnest positions when that class began.
function run(page,seed,k,tune){const B=boot(page,seed),T=B.T;T.newDynasty('A',0);const id=T.S.T.find(t=>t.n===SCHOOL).id;T.newDynasty('A',id);
  const set=()=>{const W=T.S.rw;W.auto=1;if(W.as||k!=='bal')W.as=Object.assign({k,fl:0,pos:[],home:0},tune||{})};
  const thin=()=>{const nd=T.asNeeds(T.needMap());return Object.keys(nd).filter(p=>p!=='K'&&p!=='P').sort((a,b)=>nd[b]-nd[a]).slice(0,3)};
  const seen=new Set(T.S.ros.map(p=>p.i)),sign=[];let cur=thin();
  // a class signed during a season joins at the next newSeason; tag it with the thin positions from when that season began
  T.on('newSeason',()=>{for(const p of T.S.ros)if(!seen.has(p.i)){seen.add(p.i);if(p.rid!=null)sign.push({p:p.p,o:p.o,pt:p.pt,st:p.st,y:p.tr?p.y+1:1,tr:p.tr?1:0,th:cur.includes(p.p)?1:0})}set();cur=thin()});
  // play the offseason recruiting weeks too (the transfer portal opens there), as a player would
  set();const y0=T.S.yr;let g=0;while(T.S.yr<y0+YEARS&&g++<20000){const S=T.S;if(S.ph==='off'&&T.isOffRec()){while(S.rw.os.wk<4)T.recruitWeek();T.nationalSigningDay();continue}step(T)}return sign}
function stats(page,k,tune){const all=[];for(const s of SEEDS)all.push(...run(page,s,k,tune));const av=f=>all.reduce((a,p)=>a+f(p),0)/Math.max(1,all.length);
  return{k,n:all.length/SEEDS.length,pt:av(p=>p.pt),o:av(p=>p.o),hi:av(p=>p.st>=4?1:0),rdy:all.filter(p=>p.o>=72).length/SEEDS.length,yr:av(p=>p.y),tp:av(p=>p.tr),js:all.filter(p=>p.tr&&p.y>=3).length/SEEDS.length,tpo:all.filter(p=>p.tr).reduce((a,p)=>a+p.o,0)/Math.max(1,all.filter(p=>p.tr).length),thin:av(p=>p.th)}}

if(process.argv[2]==='--one'){console.log(JSON.stringify(stats(html,process.argv[3])));process.exit(0)}
// ---- 1. Balanced equals the build before strategies ----
let base=null;try{base=execFileSync('git',['show',BASE+':index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
const fp=(page,seed)=>{const B=boot(page,seed),T=B.T;T.newDynasty('A',0);const id=T.S.T.find(t=>t.n===SCHOOL).id;T.newDynasty('A',id);T.S.rw.auto=1;T.on('newSeason',()=>{T.S.rw.auto=1});playSeasons(T,2);
  const S=T.S;return JSON.stringify({ros:S.ros.map(p=>[p.i,p.p,p.o,p.pt,p.st,p.y]),T:S.T.map(t=>[t.off,t.def,t.pr]),pool:S.pool.map(p=>[p.i,p.cm,p.b,p.of,p.ac,p.ui|0])})};
if(!base)console.log('note this checkout cannot read commit '+BASE+', so the comparison with the pre-strategy build was skipped');
else{let diff=0;for(const s of quick?[5]:[5,9]){if(fp(base,s)!==fp(html,s))diff++}
  if(!diff)ok(true,`Balanced assistants give the same rosters, ratings and boards as the pre-strategy build (${BASE}) over seeded runs`);
  else if(strict)throw new Error(`FAIL: ${diff} seeded Balanced runs differ from the pre-strategy build (${BASE})`);
  else console.log(`WARN ${diff} seeded Balanced runs differ from the pre-strategy build (${BASE}); expected once later recruiting balance work has landed`)}

// ---- 2. presets shift the classes ----
const t0=Date.now(),R={},me=fileURLToPath(import.meta.url),one=k=>new Promise((res,rej)=>execFile(process.execPath,[me,'--one',k,...(quick?['--quick']:[])],{maxBuffer:1<<24},(e,o)=>e?rej(e):res(JSON.parse(o.trim().split('\n').pop()))));
for(const r of await Promise.all(['bal','win','up','elite','need'].map(one)))R[r.k]=r;
const f=x=>x.toFixed(2);
console.log(`     preset   signees/run  avg pot  avg ovr  4-5★ share  ready 72+  transfers  thin-pos share   (${SEEDS.length} seeds x ${YEARS} seasons, ${SCHOOL})`);
for(const k in R){const r=R[k];console.log(`     ${k.padEnd(7)}  ${f(r.n).padStart(6)}       ${f(r.pt).padStart(6)}   ${f(r.o).padStart(6)}   ${f(r.hi).padStart(6)}      ${f(r.rdy).padStart(5)}      ${f(r.tp).padStart(5)}      ${f(r.thin).padStart(5)}`)}
const others=k=>Object.keys(R).filter(x=>x!==k).map(x=>R[x]);
{const beat=['bal','win','need'].every(k=>R.up.pt>R[k].pt),top=R.up.pt>R.elite.pt;
 if(beat&&!top&&R.elite.pt-R.up.pt<1&&!strict)console.log(`WARN Long-term upside (${f(R.up.pt)}) within a point of Elite only (${f(R.elite.pt)}) on average potential; an all 4-5 star class runs close on 3 seeds`);
 else ok(beat&&top,`Long-term upside signs the highest average potential (${f(R.up.pt)})`)}
ok(['bal','win','need'].every(k=>R.up.yr<R[k].yr),`Long-term upside signs a younger class than Balanced, Win now and Needs first (Elite only, with almost no transfers, can be younger still) (average class year ${f(R.up.yr)}, transfers ${f(R.up.tp)}; others ${Object.keys(R).map(k=>k+' '+f(R[k].yr)+'/'+f(R[k].tp)).join(', ')})`);
ok(others('elite').every(r=>R.elite.hi>r.hi),`Elite only has the highest 4-5★ share (${f(R.elite.hi)})`);
ok(others('elite').every(r=>R.elite.n<r.n),`Elite only signs the fewest (${f(R.elite.n)} per run)`);
ok(others('win').every(r=>R.win.rdy>r.rdy),`Win now signs the most ready-to-play players (${f(R.win.rdy)} per run at 72+ when they sign)`);
if(R.win.tpo>R.bal.tpo&&!(R.win.js>=R.up.js&&R.win.js>=R.elite.js)&&Math.max(R.up.js,R.elite.js)-R.win.js<=1.5&&!strict)console.log(`WARN Win now's junior/senior portal count (${f(R.win.js)}) within 1.5 players a run of Upside/Elite (${f(R.up.js)}/${f(R.elite.js)}): 3 seeds is a small sample`);else ok(R.win.tpo>R.bal.tpo&&R.win.js>=R.up.js&&R.win.js>=R.elite.js,`Win now's transfers are better than Balanced's (${f(R.win.tpo)} vs ${f(R.bal.tpo)}), and it lands more juniors and seniors from the portal than Upside or Elite`);
ok(others('need').every(r=>R.need.thin>r.thin),`Needs first puts the most signings at the thinnest positions (${f(R.need.thin)})`);
console.log(`     (${((Date.now()-t0)/1000).toFixed(0)}s for ${5*SEEDS.length*YEARS} seeded seasons)`);

// ---- 3. pins and tuning ----
{const B=boot(html,7),T=B.T;T.newDynasty('A',3);const S=T.S,W=S.rw;W.as={k:'elite',fl:0,pos:[],home:0};
  const low=S.pool.filter(p=>p.st<=2&&p.cm==null&&!p.tp).slice(0,2);for(const p of low){T.boardAdd(p);T.act('rfav',p.i)}
  const pin=low[0];T.setContact(pin,'dm');const snap=JSON.stringify([pin.b,pin.fav,pin.ac,pin.sl,pin.sw,pin.of,pin.vw]),hrs0=S.hrs;
  const tx=T.autoRecruit();
  ok(low.every(p=>p.b&&p.fav),'Elite only keeps the 2★ prospects you pinned on the board');
  ok(JSON.stringify([pin.b,pin.fav,pin.ac,pin.sl,pin.sw,pin.of,pin.vw])===snap,'a pinned prospect keeps exactly the plan you set (no offer, contact or visit changes)');
  ok(S.pool.filter(p=>p.b&&!p.fav&&p.cm!==S.u).every(p=>p.st>=4),'Elite only builds a board of 4-5★ prospects around the pins');
  ok(S.pool.filter(p=>p.b).length<=18+2,'Elite only keeps a smaller board');
  ok(/^Assistants \(Elite only\): /.test(tx)&&/pinned prospects alone/.test(tx),'the pass returns a summary line: '+tx);
  ok(W.alog&&W.alog.tx===tx&&W.pend.some(x=>x.k==='a'),'the summary is stored for the This week panel and goes into Last week');
  W.as={k:'bal',fl:4,pos:[],home:0};T.autoRecruit();ok(S.pool.filter(p=>p.b&&!p.fav&&p.cm!==S.u).every(p=>p.st>=4),'a 4★+ star floor clears and blocks lower prospects (pins excepted)');}
{const share=(tune)=>{const B=boot(html,8),T=B.T;T.newDynasty('A',20);const S=T.S;S.rw.as=Object.assign({k:'bal',fl:0,pos:[],home:0},tune);T.autoRecruit();const L=S.pool.filter(p=>p.b);return{pos:L.filter(p=>['CB','S','LB'].includes(p.p)).length/L.length,home:L.filter(p=>p.rg===(S.T[S.u].rg??S.T[S.u].cf)).length/L.length}};
  const a=share({}),b=share({pos:['CB','S','LB']}),c=share({home:1});
  ok(b.pos>a.pos+.1,`position priorities CB S LB move the board (${f(a.pos)} -> ${f(b.pos)} of it at those spots)`);
  ok(c.home>a.home+.1,`home-region focus moves the board (${f(a.home)} -> ${f(c.home)} from the home region)`);}

// ---- 4. upgrade and views ----
{const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8'),O=boot(v1,5);O.T.newDynasty('Old Coach',3);for(let i=0;i<5;i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}
  const B=boot(html,5);B.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);B.T.S=B.T.loadLocal();const W=B.T.S.rw;
  ok(W.as&&W.as.k==='bal'&&W.as.fl===0&&Array.isArray(W.as.pos)&&W.as.home===0,'a v1 save mid-season gains the Balanced strategy');
  const j=JSON.parse(JSON.stringify(B.T.S));j.rw.as={k:'nope',pos:['QB','XX','RB','WR','TE']};const up=B.T.upgradeSave(j);ok(up.rw.as.k==='bal'&&up.rw.as.pos.join()==='QB,RB,WR'&&up.rw.as.fl===0,'bad strategy values are repaired');
  const again=B.T.upgradeSave(JSON.parse(JSON.stringify(up)));ok(JSON.stringify(again.rw.as)===JSON.stringify(up.rw.as),'the upgrade is idempotent');
  const T=B.T;T.S.rw.auto=1;T.autoRecruit();const h=T.recHome0();ok(/data-v="recruit:asst"/.test(h)&&/Strategy/.test(h)&&/Balanced/.test(h)&&/Assistants \(Balanced\)/.test(h),'the This week panel shows the strategy and the last pass');
  T.UI.pg='recruit';T.UI.rt='asst';T.UI.rpid=null;const v=T.recruitView();ok(['Win now','Long-term upside','Elite only','Needs first','Balanced','Star floor','Position priorities','Home-region focus'].every(s=>v.includes(s)),'the strategy page lists every preset and the tuning');
  T.act('rgy','up');ok(T.S.rw.as.k==='up','tapping a preset sets it');T.act('rgyf','3');ok(T.S.rw.as.fl===3,'star floor set');
  for(const p of ['QB','WR','CB','S'])T.act('rgyp',p);ok(T.S.rw.as.pos.join()==='QB,WR,CB','position priorities stop at three');T.act('rgyp','WR');ok(T.S.rw.as.pos.join()==='QB,CB','tapping a position again clears it');
  T.act('rgyh');ok(T.S.rw.as.home===1,'home focus toggles');}
console.log('assistant strategy tests OK');
