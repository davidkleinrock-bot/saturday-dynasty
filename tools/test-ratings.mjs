// Player ratings in the play engine (src/js/31-ratings.js). Usage: node tools/test-ratings.mjs
//  1. Every name on the field carries a rating; CPU ratings sit around the team's off/def and hold all season.
//  2. The user's players move with the team rating when a test or a job change sets it away from the roster.
//  3. A live game saved by the build before player ratings (commit BASE) resumes and finishes, snap by snap.
//  4. Play text: drops, break-ups and brilliant grabs name the players, and every incompletion says "incomplete".
// The size of the effects is measured by tools/engine-corr.mjs --assert.
import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {boot} from './lib-seeded.mjs';
const BASE='436d225',root=fileURLToPath(new URL('..',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
// 1
{const B=boot(html,4),T=B.T;T.newDynasty('Ratings',4);const S=T.S,u=S.u,op=(u+7)%72,g=T.newGame(u,op,true),c=T.roster(g,op),me=T.roster(g,u);
  const all=r=>[r.QB,...r.RB,...r.WR,r.TE,...r.D];
  ok(all(c).every(x=>x.r>=40&&x.r<=99)&&all(me).every(x=>x.r>=30&&x.r<=99),'every player on both sidelines has a rating');
  ok(c.ol>0&&c.pr>0&&c.cv>0&&me.ol>0&&me.pr>0&&me.cv>0,'both teams have line, pass rush and coverage ratings');
  const t=S.T[op];ok(Math.abs(c.QB.r-t.off)<=4&&Math.abs(c.D[0].r-t.def-3)<=4,'CPU ratings sit around the team ratings');
  ok(c.WR[0].r>c.WR[2].r-3,'CPU WR1 is not far below WR3');
  const g2=T.newGame(op,u,true),c2=T.roster(g2,op);ok(c2.QB.r===c.QB.r&&c2.WR.map(x=>x.r).join()===c.WR.map(x=>x.r).join(),'a CPU team keeps its pecking order from game to game in a season');
  const qb=T.starters('QB')[0];ok(me.QB.id===qb.i&&me.QB.r===Math.round(T.effOvr(qb)),"the user's QB rating is his effective overall");
  // 2
  const was=me.QB.r;S.T[u].off+=10;const me2=T.roster(g,u);ok(me2.QB.r===Math.min(99,was+10),"players move with the team rating when it is set away from the roster");S.T[u].off-=10}
// 3
let base=null;try{base=execFileSync('git',['show',BASE+':index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
if(!base)console.log('note this checkout cannot read commit '+BASE+', so the old live game check was skipped');
else{const O=boot(base,8);O.T.newDynasty('Old Live',9);let k=0;while(!O.T.uGame()&&k++<20)O.T.completeRound();const gm=O.T.uGame(),g=O.T.newGame(gm.h,gm.a);O.T.S.live=g;
  for(let i=0;i<60&&!g.over;i++)O.T.play(g,O.T.autoOff(g),O.T.autoDef(g));ok(!g.over&&Object.keys(g.nm).length===1&&!('r' in Object.values(g.nm)[0].QB),'old build: a live game is under way, its CPU names have no ratings');
  const B=boot(html,8);B.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);const S=B.T.S=B.T.loadLocal();ok(S&&S.live&&S.live.bx,'new build: the save loads with the game live');
  const L=S.live,s0=L.s[L.h]+L.s[L.a];let n=0;while(!L.over&&n++<900)B.T.play(L,B.T.autoOff(L),B.T.autoDef(L));
  const op=L.h===S.u?L.a:L.h;ok(L.over&&L.nm[op].QB.r>0&&L.nm[op].cv>0,`the old live game plays to the end (${s0} points at the save, ${L.s[L.h]+L.s[L.a]} at the final), CPU ratings filled in`);
  B.T.act('fin');B.T.act('done');ok(!B.T.S.live,'and it closes like any other game')}
// 4
{const B=boot(html,12),T=B.T;T.newDynasty('Text',12);const S=T.S,u=S.u,ids=S.T.map(t=>t.id).filter(i=>i!==u);let drop=0,brk=0,grab=0,inc=0,bad=0,tk=0;
  for(let i=0;i<120;i++){const g=T.newGame(u,ids[i%ids.length],true);let c=0;while(!g.over&&c++<900){const oc=T.autoOff(g);T.play(g,oc,T.autoDef(g));const tx=g.lastTx||'';
    if(/drops it/.test(tx))drop++;if(/broken up by/.test(tx))brk++;if(/brilliant grab/.test(tx))grab++;if(/breaks a tackle|spins out of a tackle|through a tackle/.test(tx))tk++;
    if(/drops it|broken up|falls incomplete|sails out of reach/.test(tx)){inc++;if(!/incomplete/.test(tx))bad++}}}
  ok(drop>20&&brk>20&&grab>5&&tk>20,`the play text shows drops (${drop}), break-ups (${brk}), brilliant grabs (${grab}) and broken tackles (${tk})`);
  ok(inc>0&&!bad,'every incompletion says "incomplete" (the clock, the 3D view and the booth read it)');
  ok(T.bthWho("Al Bee's pass for Cy Dee is right on target, and he drops it. Pass incomplete.").b==='Cy Dee','the booth reads the receiver from a drop')}
console.log('RATINGS OK');
