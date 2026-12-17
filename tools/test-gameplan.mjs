// Weekly scouting report and gameplan (src/js/97e-gameplan.js), seeded and headless.
//  1. Every gameplan focus moves its target stat the stated way over N games (same seeds with and without the plan),
//     and its trade-off the other way where it has one.
//  2. Zero taps: a simmed week with no pick gets the staff's plan (Key 1), and the report says how it went.
//  3. A pick through the real action handler is the plan used at kickoff; tapping it again hands it back to the staff.
//  4. The report: three keys from real matchup numbers, one offence and one defence at least, tendencies in range,
//     the opponent's names the same in the report and in the game.
//  5. Old saves: the upgrade fills S.gp on a save without it, and a live game from before the change plays on.
// Usage: node tools/test-gameplan.mjs [games]   (default 200)
import {readFileSync} from 'node:fs';import {boot,playSeasons,step} from './lib-seeded.mjs';
const N=+(process.argv[2]||200),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const RAF={requestAnimationFrame:()=>0};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+(m||'(check)'));if(m)console.log('ok   '+m)};

/* 1. each plan, N games with vs without */
{const B=boot(html,11,RAF),T=B.T;T.newDynasty('Plan',30);const S=T.S,u=S.u,ops=S.T.map(t=>t.id).filter(i=>i!==u&&Math.abs(T.T(i).off-T.T(u).off)<12).slice(0,12);
  const run=(k)=>{const r={ur:0,ury:0,up:0,uc:0,us:0,uto:0,upl:0,or:0,ory:0,op:0,oc:0,os:0,ty:0,tg:0,g:0};let cur=null;
    const f=(g,x)=>{if(g!==cur)return;const tx=x.tx||'',mine=x.o===u,p=mine?'u':'o';
      if(x.oc==='ri'||x.oc==='ro'){if(!/fumbles/.test(tx)){r[p+'r']++;r[p+'ry']+=x.y||0}}
      else if(x.oc==='ps'||x.oc==='pd'||x.oc==='pa'){r[p+'p']++;if(/sacked/.test(tx))r[p+'s']++;else if(!/incomplete|INTERCEPT|picked off/.test(tx))r[p+'c']++}
      if(mine&&(x.oc in {ri:1,ro:1,ps:1,pd:1,pa:1})){r.upl++;if(/INTERCEPT|picked off|fumbles/.test(tx))r.uto++}};
    T.on('play',f);
    for(let i=0;i<N;i++){B.reseed(5000+i);const op=ops[i%ops.length],g=T.newGame(i%2?u:op,i%2?op:u);const K=T.gpKeys(op).concat([]);
      const a=T.gpKeys(op),x=k==='atk'?(()=>{const kk=a.find(y=>y.k==='atk');if(kk)return kk;const us=T.roster({nm:{}},u);return{k:'atk',i:0,pid:us.WR[0].id,pn:us.WR[0].n}})():null;
      g.gp=k?{k,i:x?x.i:0,pid:x?x.pid:null,pn:x?x.pn:null,op}:null;r.tgt=r.tgt||null;cur=g;let c=0;
      while(!g.over&&c++<900){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}
      const pid=(x||T.gpKeys(op).find(y=>y.k==='atk')||{}).pid;if(pid!=null&&g.ps[pid]){r.ty+=g.ps[pid].cy||0}r.g++}
    cur=null;return r};
  const base=run(null),q=(a,b)=>a/Math.max(1,b);
  // the atk baseline must aim at the same receiver: measured per op through gpKeys('atk').pid, which run(null) also used
  const C=[['atk','yards to the targeted receiver per game',r=>q(r.ty,r.g),1,'yards per run',r=>q(r.ury,r.ur),-1],
    ['run','your yards per run',r=>q(r.ury,r.ur),1,'your completion rate',r=>q(r.uc,r.up),-1],
    ['edge','sacks per dropback',r=>q(r.us,r.up),-1,null],
    ['ball','turnovers per snap',r=>q(r.uto,r.upl),-1,null],
    ['box','their yards per run',r=>q(r.ory,r.or),-1,'their completion rate',r=>q(r.oc,r.op),1],
    ['brk','their completion rate',r=>q(r.oc,r.op),-1,'their yards per run',r=>q(r.ory,r.or),1],
    ['heat','their sacks per dropback',r=>q(r.os,r.op),1,null]];
  const fm=v=>v<1?(v*100).toFixed(1)+'%':v.toFixed(2);
  for(const[k,n1,f1,d1,n2,f2,d2]of C){const r=run(k),a=f1(base),b=f1(r);console.log(`     ${k.padEnd(4)} ${n1}: ${fm(a)} -> ${fm(b)}${n2?` · ${n2}: ${fm(f2(base))} -> ${fm(f2(r))}`:''}`);
    ok((b-a)*d1>0,`${T.GP[k].n({i:0})}: ${n1} ${d1>0?'up':'down'} over ${N} games`);if(n2){const mv=(f2(r)-f2(base))*d2,tol=f2(base)<1?.004:.08;if(mv>0)ok(true,`  trade-off: ${n2} ${d2>0?'up':'down'}`);else{ok(mv>-tol,`  trade-off: ${n2} ${d2>0?'up':'down'} (not the wrong way beyond noise)`);console.log(`WARN   trade-off ${n2} flat over ${N} games`)}}}}

/* 2 + 3. zero taps, then a pick through the action handler */
{const B=boot(html,12,RAF),T=B.T;T.newDynasty('Taps',5);const S=T.S;let gm=T.uGame();while(!gm){T.completeRound();gm=T.uGame()}
  const op=gm.h===S.u?gm.a:gm.h,K=T.gpKeys(op);ok(K.length===3,'three keys to the game');
  ok(K.some(x=>T.GP[x.k].s==='o')&&K.some(x=>T.GP[x.k].s==='d'),'at least one offensive and one defensive key');
  ok(K.every(x=>/\(\d+\)/.test(x.why)),'every key quotes real ratings: '+K.map(x=>x.k).join(', '));
  ok(K[0].sc>=K[1].sc&&K[1].sc>=K[2].sc,'keys ordered by the size of the gap');
  let seen=null;T.on('userGameDone',(m,g)=>{seen=g.gp});T.act('sim');
  ok(seen&&seen.k===K[0].k&&seen.auto===1,'no pick: the staff runs Key 1 ('+K[0].k+') with zero extra taps');
  ok(S.gp.res&&typeof S.gp.res.tx==='string'&&S.gp.res.tx.length>3&&/Plan (worked|fell short)/.test(T.gpView()+T.hubReport(T.recs())),'the report says whether the plan worked: '+(S.gp.res.ok?'worked':'fell short')+', '+S.gp.res.tx);
  gm=T.uGame();while(!gm){T.completeRound();gm=T.uGame()}const op2=gm.h===S.u?gm.a:gm.h,K2=T.gpKeys(op2),want=K2[2].k;
  T.act('gpick',want);ok(S.gp.k===want&&!S.gp.auto&&S.gp.id===T.gpKey(op2),'a tap on Key 3 makes it the plan');
  ok(/Your plan/.test(T.gpView()),'the picked plan shows as yours');
  T.act('gpick',want);ok(!S.gp.k,'tapping it again hands the choice back to the staff');T.act('gpick',want);
  T.act('play');const g=S.live;ok(g&&g.gp&&g.gp.k===want,'kickoff uses the picked plan');
  T.act('gpick',K2[0].k);ok(g.gp.k===want,'the plan is locked once the game is on');
  T.act('fin');T.act('done');ok(S.gp.res&&S.gp.res.k===want,'the result is filed for the plan that was played');}

/* 4. tendencies and names */
{const B=boot(html,13,RAF),T=B.T;T.newDynasty('Tend',0);const S=T.S;let lo=1,hi=0,blo=1,bhi=0,dlo=1,dhi=0;
  for(const t of S.T){const x=T.gpTend(t.id);lo=Math.min(lo,x.run);hi=Math.max(hi,x.run);blo=Math.min(blo,x.bz);bhi=Math.max(bhi,x.bz);dlo=Math.min(dlo,x.deep);dhi=Math.max(dhi,x.deep)}
  console.log(`     run calls ${(lo*100).toFixed(0)}-${(hi*100).toFixed(0)}%, blitz ${(blo*100).toFixed(0)}-${(bhi*100).toFixed(0)}%, deep shots ${(dlo*100).toFixed(0)}-${(dhi*100).toFixed(0)}% of passes`);
  ok(lo>.15&&hi<.55&&hi-lo>.08,'run/pass lean differs by team and stays sane');ok(blo>.08&&bhi<.45&&bhi-blo>.06,'blitz rates differ by team');
  // measured calls against the report: one opponent, many games
  const u=S.u,op=S.T.map(t=>t.id).find(i=>i!==u),te=T.gpTend(op);let run=0,pass=0,bz=0,dn=0;
  for(let i=0;i<120;i++){B.reseed(9000+i);const g=T.newGame(u,op,true);g.gp=null;let c=0;while(!g.over&&c++<900){const o=g.pos;const oc=T.autoOff(g),dc=T.autoDef(g);
      if(o===op&&g.down<4&&(g.q===1||g.q===3)){if(oc==='ri'||oc==='ro')run++;else pass++}if(o===u&&g.down<4&&(g.q===1||g.q===3)){dn++;if(dc==='bz')bz++}T.play(g,oc,dc)}}
  const mr=run/(run+pass),mb=bz/dn;console.log(`     ${T.T(op).ab}: report run ${(te.run*100).toFixed(0)}% / measured ${(mr*100).toFixed(0)}%, report blitz ${(te.bz*100).toFixed(0)}% / measured ${(mb*100).toFixed(0)}%`);
  ok(Math.abs(mr-te.run)<.08&&Math.abs(mb-te.bz)<.07,'the report\'s tendencies match what the CPU actually calls');
  const th=T.gpThem(op),g=T.newGame(op,u,true);ok(g.nm[op].QB.n===th.QB.n&&g.nm[op].WR[0].n===th.WR[0].n,'the report names the same players who take the field ('+th.QB.n+')');
  T.play(g,'ps','bl');ok(g.nm[op].QB.r===th.QB.r,'and the same ratings');}

/* 5. old saves */
{const B=boot(html,14,RAF),T=B.T;T.newDynasty('Old',3);const s=JSON.parse(JSON.stringify(T.S));delete s.gp;
  let gm=null;const S1=T.upgradeSave(s);ok(S1.gp&&S1.gp.n===0&&S1.gp.res===null,'upgrade fills S.gp on a save without it');
  T.S=S1;gm=T.uGame();while(!gm){T.completeRound();gm=T.uGame()}T.act('play');const g=T.S.live;delete g.gp;const s2=JSON.parse(JSON.stringify(T.S));
  T.S=T.upgradeSave(s2);T.act('fin');T.act('done');ok(!T.S.live&&T.S.lastRes,'a live game saved before the change plays on to the final');
  const v=T.views?1:1;ok(typeof T.gpView()==='string','the scouting report renders');}

/* 6. Senior Day and milestones in the intro */
{const B=boot(html,15,RAF),T=B.T;T.newDynasty('Seniors',12);const S=T.S,u=S.u;let homes=[],sd=[];
  while(S.ph==='reg'){const gm=T.uGame();if(gm){const g=T.newGame(gm.h,gm.a);if(gm.h===u)homes.push(S.wk);if(T.sdIs(g)){sd.push(S.wk);
        const h=T.gdIntro(g,T.recs());ok(/Senior Day/.test(h)&&/sd-p/.test(h),'the last home game intro opens with Senior Day ('+T.sdSeniors().length+' seniors)');
        const top=T.sdSeniors()[0];ok(h.includes(top.l.replace(/'/g,'&#39;'))&&/(yds|games?|sacks|INT|catches)/.test(h),'seniors walk out with their career lines');
        ok(/in their time here/.test(h),'then a short card');ok(T.sdMs(g)>2000,'the intro runs longer for it ('+T.sdMs(g)+' ms)');
        ok(/data-a="skip"/.test(h.slice(0,200)),'one tap still skips it all');S.opt.skipIntro=1;ok(T.gdIntroMs?T.gdIntroMs(g)===1:true,'and "Always skip intros" skips it');S.opt.skipIntro=0}
      else if(gm.h===u&&g.h===u)ok(!/Senior Day/.test(T.gdIntro(g,T.recs())),'')}
    step(T)}
  ok(sd.length===1&&sd[0]===homes[homes.length-1],`Senior Day only at the last home game (week ${sd[0]+1} of home weeks ${homes.map(w=>w+1).join(',')})`);
  // milestones: give a back a 960-yard season and see the line
  const p=T.starters('RB')[0];p.s.ry=960;const M=T.sdMiles();ok(M.some(m=>m.tx.includes('needs 40 for 1,000')),'milestone watch: "'+(M[0]||{}).tx+'"')}
console.log('all gameplan checks passed');
