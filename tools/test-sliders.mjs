// League sliders (src/js/16-sliders.js). Usage: node tools/test-sliders.mjs [--strict]
//  1. At Standard, seeded runs give the same save, field for field, as the build from before the sliders existed
//     (commit BASE, read with `git show`; fields only the newer build has are ignored). Later engine work will legitimately move that old baseline, so a mismatch there is a
//     warning unless --strict is passed; check 2 is the lasting guard.
//  2. At Standard, a seeded run equals the same run with every slider bypassed (__SL.off).
//  3. Old saves gain the five keys at Standard; bad values are repaired.
//  4. "Upsets: Low" cuts unranked-over-top-10 wins by 40%+ over 5 seasons; each other slider moves its target.
import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {boot,playSeasons,step,finger} from './lib-seeded.mjs';
const BASE='29c3a50',strict=process.argv.includes('--strict'),root=fileURLToPath(new URL('..',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const KEYS=['ups','inj','riv','grow','agg'];
// A seeded run that touches everything the sliders touch: simmed weeks, a user game played snap by snap with
// the auto callers every third week, recruiting, the offseason. Returns a fingerprint that ignores the five new keys.
function seeded(page,seed,seasons,prep){const B=boot(page,seed),T=B.T;T.newDynasty('Seeded',seed%72);if(prep)prep(B);const y0=T.S.yr;let n=0,guard=0;
  while(T.S.yr<y0+seasons&&guard++<20000){const S=T.S;
    if(S.ph!=='off'&&T.uGame()&&n++%3===0){const gm=T.uGame(),g=T.newGame(gm.h,gm.a);let c=0;while(!g.over&&c++<900)T.play(g,T.autoOff(g),T.autoDef(g));T.finishUser(g)}else step(T)}
  const o=JSON.parse(JSON.stringify(T.S));delete o.at;for(const k of KEYS)delete o.set[k];return{f:finger(o),o,B}}
// First path where `now` does not hold what `old` held. Fields that only the newer build has are ignored, so
// state added by later features does not count as a change in results.
function drift(old,now,path=''){if(old===now)return null;if(typeof old!=='object'||old===null||typeof now!=='object'||now===null)return path||'(root)';
  if(Array.isArray(old)!==Array.isArray(now)||(Array.isArray(old)&&old.length!==now.length))return path+'[]';
  for(const k of Object.keys(old)){if(!(k in now))return path+'.'+k+' (missing)';const d=drift(old[k],now[k],path+'.'+k);if(d)return d}return null}
// 1 + 2
let base=null;try{base=execFileSync('git',['show',BASE+':index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
let same=0,diff=0;
for(const seed of [3,17,41]){const now=seeded(html,seed,2);
  ok(KEYS.every(k=>now.B.T.S.set[k]===2),`seed ${seed}: a new dynasty starts with every slider at Standard`);
  const off=seeded(html,seed,2,B=>{B.ctx.__SL.off=1});ok(off.f===now.f,`seed ${seed}: two seeded seasons at Standard equal the run with sliders bypassed`);
  const moved=seeded(html,seed,1,B=>{B.T.S.set.ups=0}),one=seeded(html,seed,1);ok(moved.f!==one.f,`seed ${seed}: the fingerprint does notice a moved slider`);
  if(base){const old=seeded(base,seed,2),d=drift(old.o,now.o);if(!d)same++;else{diff++;console.log(`     seed ${seed}: first difference from the pre-slider build at S${d}`)}}}
if(!base)console.log('note this checkout cannot read commit '+BASE+', so the comparison with the pre-slider build was skipped');
else if(!diff)console.log(`ok   ${same} seeded two-season runs give the same save as the pre-slider build (${BASE}), field for field`);
else if(strict)throw new Error(`FAIL: ${diff} seeded runs differ from the pre-slider build (${BASE})`);
else console.log(`WARN ${diff} seeded runs differ from the pre-slider build (${BASE}); expected once other engine work has landed`);
// 3. old saves
{const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8'),O=boot(v1,5);O.T.newDynasty('Old Coach',3);for(let i=0;i<5;i++){if(O.T.uGame())O.T.act('sim');else O.T.completeRound()}
  const B=boot(html,5);B.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);B.T.S=B.T.loadLocal();ok(B.T.S&&KEYS.every(k=>B.T.S.set[k]===2),'a v1 save mid-season gains the five sliders at Standard');
  const j=JSON.parse(JSON.stringify(B.T.S));j.set.ups=9;j.set.inj='x';delete j.set.agg;j.set.grow=4;const up=B.T.upgradeSave(j);ok(up.set.ups===2&&up.set.inj===2&&up.set.agg===2&&up.set.grow===4,'bad slider values are repaired, good ones kept');
  const again=JSON.stringify(B.T.upgradeSave(JSON.parse(JSON.stringify(up))).set);ok(again===JSON.stringify(up.set),'the upgrade is idempotent');for(let i=0;i<6;i++)step(B.T);ok(B.T.S.v===2,'the upgraded save plays on')}
// 4a. Upsets: unranked teams beating top-10 teams (ranking at kickoff), five seasons a run
function upsetRun(seed,lv){const B=boot(html,seed),T=B.T;T.newDynasty('Upsets',40);T.S.set.ups=lv;let up=0,gm=0;
  const see=(m,g)=>{const rk=T.S.rk,rh=rk[m.h],ra=rk[m.a],hw=g.s[m.h]>g.s[m.a];if(rh<=10&&ra>25){gm++;if(!hw)up++}else if(ra<=10&&rh>25){gm++;if(hw)up++}};
  T.on('quickGame',see);T.on('userGameDone',see);playSeasons(T,5);return{up,gm}}
{let s=0,l=0,sg=0,lg=0;for(const seed of [11,22,33,44,55]){const a=upsetRun(seed,2),b=upsetRun(seed,0);s+=a.up;sg+=a.gm;l+=b.up;lg+=b.gm;console.log(`     seed ${seed}, 5 seasons: Standard ${a.up}/${a.gm} upsets of top-10 teams by unranked teams, Low ${b.up}/${b.gm}`);
    ok(b.up<=a.up*.75,`seed ${seed}: Upsets Low cuts them by 25%+ over 5 seasons (${a.up} -> ${b.up}); one seed is noisy, the 40% rule is on all seeds below`)}
  ok(l/lg<=s/sg*.6,`all seeds: rate falls from ${(s/sg*100).toFixed(1)}% to ${(l/lg*100).toFixed(1)}%`);
  let h=0,hg=0;for(const seed of [11,22])({up:h,gm:hg}=(r=>({up:h+r.up,gm:hg+r.gm}))(upsetRun(seed,4)));ok(h/hg>=s/sg*1.4,`Upsets High raises the rate (${(h/hg*100).toFixed(1)}%)`)}
// 4b. Injuries and growth on the user's roster over one seeded season
function seasonStat(seed,k,lv){const B=boot(html,seed),T=B.T;T.newDynasty('Stat',20);T.S.set[k]=lv;let inj=0,ups=0;const seen=new Set();
  playSeasons(T,1,()=>{const S=T.S;if(S.ph==='off')return;for(const p of S.ros)if(p.inj>0&&!seen.has(p.i+'_'+p.injk+'_'+p.ijn)){seen.add(p.i+'_'+p.injk+'_'+p.ijn);inj++}ups=Math.max(ups,S.ros.reduce((s,p)=>s+(p.sg||0),0))});return{inj,ups}}
{const sum=(k,lv,f)=>[5,6,7,8].reduce((s,seed)=>s+seasonStat(seed,k,lv)[f],0);
  const i0=sum('inj',0,'inj'),i2=sum('inj',2,'inj'),i4=sum('inj',4,'inj');ok(i0<i2&&i2<i4,`Injuries: Low ${i0} < Standard ${i2} < High ${i4} injuries in four seasons`);
  const g0=sum('grow',0,'ups'),g2=sum('grow',2,'ups'),g4=sum('grow',4,'ups');ok(g0<g2&&g2<g4,`Player growth: Low ${g0} < Standard ${g2} < High ${g4} in-season rating points`)}
// 4c. Recruiting rivals: interest other schools hold across the prospect pool after six weeks
{const tot=lv=>[5,6].reduce((s,seed)=>{const B=boot(html,seed),T=B.T;T.newDynasty('Riv',20);T.S.set.riv=lv;for(let i=0;i<6;i++)step(T);return s+T.S.pool.reduce((a,p)=>a+Object.values(p.ci||{}).reduce((x,y)=>x+y,0),0)},0);
  const r0=tot(0),r2=tot(2),r4=tot(4);ok(r0<r2&&r2<r4,`Recruiting rivals: Low ${Math.round(r0)} < Standard ${Math.round(r2)} < High ${Math.round(r4)} rival interest`)}
// 4d. CPU aggression: fourth-down tries and deep shots by teams the user does not coach; the user's own auto caller is untouched
{const rate=lv=>{const user=0;const B=boot(html,9),T=B.T;T.newDynasty('Agg',20);T.S.set.agg=lv;const ids=T.S.T.map(t=>t.id).filter(i=>i!==T.S.u);let f=0,go=0,n=0,deep=0;
    for(let i=0;i<300;i++){const h=user?T.S.u:ids[i%ids.length],a=ids[(i*7+3)%ids.length];if(h===a)continue;const g=T.newGame(h,a,true);let c=0;
      while(!g.over&&c++<900){const mine=!user||g.pos===T.S.u,d4=g.down===4,oc=T.autoOff(g);if(mine){if(d4){f++;if(oc!=='punt'&&oc!=='fg')go++}else{n++;if(oc==='pd')deep++}}T.play(g,oc,T.autoDef(g))}}
    return{go:go/f,deep:deep/n}};
  const a0=rate(0),a2=rate(2),a4=rate(4);ok(a0.go<a2.go&&a2.go<a4.go,`CPU aggression, fourth-down tries: ${(a0.go*100).toFixed(1)}% < ${(a2.go*100).toFixed(1)}% < ${(a4.go*100).toFixed(1)}%`);
  ok(a0.deep<a2.deep&&a2.deep<a4.deep,`CPU aggression, deep shots: ${(a0.deep*100).toFixed(1)}% < ${(a2.deep*100).toFixed(1)}% < ${(a4.deep*100).toFixed(1)}%`);
  const calls=(lv,mine)=>{const B=boot(html,9),T=B.T;T.newDynasty('Agg',20);T.S.set.agg=lv;const op=T.S.T.find(t=>t.id!==T.S.u).id,g=T.newGame(T.S.u,op,true);B.reseed(77);const out=[];
    for(let i=0;i<400;i++){g.pos=mine?T.S.u:op;g.down=1+i%4;g.dist=1+i%7;g.ytg=20+(i*13)%70;out.push(T.autoOff(g))}return out.join()};
  ok(calls(2,1)===calls(4,1)&&calls(2,1)===calls(0,1),'CPU aggression leaves the user team\'s own auto play-caller alone');ok(calls(2,0)!==calls(4,0),'and does change the other sideline\'s calls')}
// the settings card renders and escapes nothing odd
{const B=boot(html,1);B.T.newDynasty('View',0);B.T.UI.tab='legacy';B.T.UI.pseg='set';const h=B.T.views().map(v=>{try{return v(B.T.recs())}catch(e){return ''}}).join('');
  ok(KEYS.every(k=>h.includes(`data-sl="${k}"`))&&(h.match(/type="range"/g)||[]).length===5,'league settings show the five sliders');
  B.T.act('set','ups:0');ok(B.T.S.set.ups===0&&JSON.parse(B.store['saturday-dynasty-v1']).set.ups===0,'moving a slider saves it')}
console.log('SLIDERS OK');
