// Pro draft night (src/js/97g-draft.js), seeded and headless.
//  1. A season ends with a draft: 7 rounds of 32 picks, invented clubs only, the user's picks and totals line up.
//  2. Early entrants: juniors who declare wait for draft night; a pitch keeps one at about the shown chance;
//     the rest leave on Next and show up in Departures; the roster stays legal.
//  3. Several seasons: a strong program sends several players a year, round-one picks happen, counts are sane.
//  4. Pro pipeline: it moves the 'pro' grade with drafted players, gives a small capped pitch bonus, shows on the hub.
//  5. Old saves: an offseason save without S.dr upgrades and walks through; the default loop never stalls.
import {readFileSync} from 'node:fs';import {boot,playSeasons,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),RAF={requestAnimationFrame:()=>0};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+(m||'(check)'));if(m)console.log('ok   '+m)};
const toOff=T=>{let n=0;while(T.S.ph!=='off'&&n++<5000)step(T)};
const REAL=/\b(Cardinals|Falcons|Ravens|Bills|Panthers|Bears|Bengals|Browns|Cowboys|Broncos|Lions|Packers|Texans|Colts|Jaguars|Chiefs|Raiders|Chargers|Rams|Dolphins|Vikings|Patriots|Saints|Giants|Jets|Eagles|Steelers|49ers|Seahawks|Buccaneers|Titans|Commanders|NFL)\b/;

/* 1 + 2 */
{const B=boot(html,21,RAF),T=B.T;T.newDynasty('Draft',12);const S=T.S;toOff(T);const c=S.dr.cur;
  ok(c&&c.y===S.yr,'the season ends with a draft waiting for '+S.yr);
  ok(T.DR_CLUBS.length===32&&new Set(T.DR_CLUBS).size===32&&!T.DR_CLUBS.some(n=>REAL.test(n)),'32 invented pro clubs, no real names');
  ok(T.offSteps().some(s=>s.k==='draft'),'Draft night is an offseason step');
  const dec=c.dec.slice();console.log(`     ${dec.length} declared: ${dec.map(d=>d.p+' '+d.o+' ('+Math.round(d.ch*100)+'%)').join(', ')}`);
  ok(dec.every(d=>S.ros.some(p=>p.i===d.i)),'declared juniors are still on the roster until draft night');
  ok(dec.every(d=>d.ch>=.08&&d.ch<=.7),'every pitch shows a chance between 8% and 70%');
  if(dec.length){const st=T.drPitch(dec[0].i);ok(st===1||st===2,'a pitch has an answer');ok(T.drPitch(dec[0].i)===null,'one pitch per player')}
  // walk to the draft step and press Next: the rest go, the draft runs
  while(T.offSteps()[S.off.step].k!=='draft')T.act('next');const deps0=S.off.deps.length;T.act('next');
  ok(c.done,'Next on draft night settles it and runs the draft');
  const gone=dec.filter(d=>d.st===3),kept=dec.filter(d=>d.st===1);
  ok(gone.every(d=>!S.ros.some(p=>p.i===d.i))&&kept.every(d=>S.ros.some(p=>p.i===d.i)),`those who said yes stay (${kept.length}), the rest are gone (${gone.length})`);
  ok(S.off.deps.length===deps0+gone.length&&S.off.deps.filter(d=>d.why==='Left early for the pros').length===gone.length,'early entrants show up in Departures');
  const cnt={};for(const p of S.ros)cnt[p.p]=(cnt[p.p]||0)+1;ok(['QB','OL','DL','CB'].every(p=>cnt[p]>=3),'positions are still filled');
  const P=c.P;ok(P.length===c.n&&P.every(x=>x[1]>=1&&x[1]<=7&&x[2]>=1&&x[2]<=32&&x[0]===(x[1]-1)*32+x[2]),`the user's picks are numbered round, pick, overall (${c.n} drafted, ${c.r1} in round 1, ${c.ud} undrafted)`);
  ok(c.R1.length===32&&new Set(c.R1.map(x=>x[0])).size===32,'round one: 32 picks, one per club');
  const h=S.dr.h[0];ok(Object.values(h.c).reduce((a,b)=>a+b,0)===224,'224 players drafted in all');
  ok(c.top.length===5&&c.top[0][1]>=c.top[4][1],'most-drafted schools listed');
  // the show: one card per pick, skippable in one tap
  T.UI.drv=0;let v=T.drStepView(S.off,()=>'<NEXT>');if(P.length){ok(/dr-card/.test(v)&&v.includes(T.DR_CLUBS[P[0][3]].replace(/&/g,'&amp;')),'the show opens on the first pick card with the club');
    T.act('drskip');v=T.drStepView(S.off,()=>'<NEXT>');ok(!/dr-card/.test(v)&&/Your picks/.test(v)&&v.includes('<NEXT>'),'one tap skips to the results')}
  ok(new RegExp(`had ${c.n} player${c.n===1?'':'s'} drafted`).test(v),'totals: "'+(v.match(/had \d+ players? drafted[^.<]*/)||[''])[0]+'"');
  ok(S.news.some(n=>/drafted|pro draft/.test(n)),'the draft makes the news');
  let n=0;while(S.ph==='off'&&n++<50)step(T);ok(S.ph==='reg'&&S.dr.cur.done,'the offseason finishes into a new season')}

/* pitch odds */
{const B=boot(html,22,RAF),T=B.T;T.newDynasty('Odds',12);const S=T.S;let st=0,ex=0;const p=S.ros.find(x=>x.y===3)||S.ros[0];
  for(let i=0;i<3000;i++){S.dr.cur={y:S.yr,dec:[{i:p.i,n:'X',p:p.p,o:86,ch:.4,st:0}],done:0};if(T.drPitch(p.i)===1)st++;ex+=.4}
  console.log(`     pitches kept ${st} of 3000 at a 40% chance`);ok(Math.abs(st/3000-.4)<.03,'a pitch lands at about the chance it shows');
  const pr=T.drStayP({...p,o:84,hist:[{gs:12}]}),bench=T.drStayP({...p,o:84,hist:[{gs:0}]}),star=T.drStayP({...p,o:93,hist:[{gs:12}]});
  ok(pr>bench&&pr>star,`playing time helps (${pr} vs ${bench}), a sure first-rounder is harder to keep (${star})`)}

/* 3 + 4: several seasons at a top program */
{const B=boot(html,23,RAF),T=B.T;T.newDynasty('Pipe',24);const S=T.S,u=S.u;const per=[],r1=[];
  const g0=T.gradeNum(u,'pro');for(let y=0;y<4;y++){toOff(T);let n=0;while(!S.dr.cur.done&&n++<30)T.act('next');per.push(S.dr.cur.n);r1.push(S.dr.cur.r1);n=0;while(S.ph==='off'&&n++<50)step(T)}
  console.log(`     ${T.T(u).n}: drafted per year ${per.join(', ')} · round one ${r1.join(', ')} · pipeline ${T.drPipe(u)} (league avg ${T.drAvg().toFixed(1)})`);
  ok(per.reduce((a,b)=>a+b,0)>=12&&Math.max(...per)<=20,'a top program sends several players a year, not the whole roster');
  ok(r1.reduce((a,b)=>a+b,0)>=1,'and some go in round one');
  const lo=S.T.map(t=>t.id).sort((a,b)=>T.drPipe(a)-T.drPipe(b))[0];
  ok(T.gradeNum(u,'pro')-T.gradeNum(lo,'pro')>0,`the pipeline lifts Path to the pros (${T.gradeNum(u,'pro')} here, ${T.gradeNum(lo,'pro')} at ${T.T(lo).n})`);
  const b=T.drBonus();ok(b>0&&b<=.05,`a small pitch bonus: +${Math.round(b*100)}%`);ok(Math.abs(T.coachBonus('recruitPitch')-T.coachBonus0('recruitPitch')-T.staffBonus('recruitPitch')-(T.tbBonus?T.tbBonus('recruitPitch'):0)-b)<1e-9,'it reaches recruiting through coachBonus');
  const f=T.drFeat();ok(f&&/Pro pipeline/.test(f.k)&&/drafted/.test(f.t),'the Recruiting hub shows the pipeline: '+f.t);
  ok(S.dr.h.length===4,'four drafts are kept')}

/* 5: old saves */
{const B=boot(html,24,RAF),T=B.T;T.newDynasty('Old',40);toOff(T);const s=JSON.parse(JSON.stringify(T.S));delete s.dr;s.off.step=0;
  T.S=T.upgradeSave(s);ok(T.S.dr&&T.S.dr.cur===null&&Array.isArray(T.S.dr.h),'an offseason save without S.dr gets one');
  ok(!T.offSteps().some(x=>x.k==='draft'),'no draft step for a season that ended before the change');let n=0;while(T.S.ph==='off'&&n++<50)step(T);ok(T.S.ph==='reg','and the offseason walks through');
  T.S._drd=[1];const s2=JSON.parse(JSON.stringify(T.S));T.S=T.upgradeSave(s2);ok(true,'scratch fields do not break a load');
  const before=T.S.yr;playSeasons(T,2);ok(T.S.yr===before+2,'two more seasons play through with drafts')}
console.log('all draft checks passed');
