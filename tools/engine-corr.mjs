// Do individual player ratings drive play results? Seeded and headless.
// Usage: node tools/engine-corr.mjs [games=600] [--seed=N] [--assert] [--html=path/to/index.html]
// Every game the user's roster is re-rated at random (each player 55-99, the depth chart shuffled, the OL and the
// secondary as one level each) and the opponent gets random team ratings, then the auto callers play every snap.
// Results are read from the play text and the per-player box (g.ps), so it measures any build of the page.
// It prints rates by rating band and Pearson correlations (one row per snap, rating against outcome).
// --assert fails (exit 1) if the effects drop below the targets in TARGETS.
import {readFileSync} from 'node:fs';import {boot,rng} from './lib-seeded.mjs';
const arg=k=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):null};
const N=+(process.argv.find(x=>/^\d+$/.test(x))||600),seed=+(arg('seed')||7),assert=process.argv.includes('--assert');
const html=readFileSync(arg('html')||new URL('../index.html',import.meta.url),'utf8');
const B=boot(html,seed),T=B.T;T.newDynasty('Ratings Check',0);const S=T.S,u=S.u,rr=rng(seed*31+5),ri=(a,b)=>a+Math.floor(rr()*(b-a+1));
const ids=S.T.map(t=>t.id).filter(i=>i!==u);
// unique names so a receiver named in the play text maps back to one player
S.ros.forEach((p,k)=>{p.f='P'+k;p.l='Zz'+String.fromCharCode(97+k%26)+String.fromCharCode(97+Math.floor(k/26)%26)});
const byName=new Map(S.ros.map(p=>[p.f+' '+p.l,p]));
const PASS=new Set(['ps','pd','pa']),RUN=new Set(['ri','ro']);
const tg=[],qa=[],ru=[],sk=[],dv=[],pr=[];
const reRate=()=>{S.dc={};for(const pos of ['QB','RB','WR','TE','OL','DL','LB','CB','S']){const L=S.ros.filter(p=>p.p===pos),lvl=ri(55,99);
    for(const p of L){p.o=(pos==='OL'||pos==='CB'||pos==='S'||pos==='DL')?Math.min(99,Math.max(50,lvl+ri(-2,2))):ri(55,99);p.pt=Math.max(p.pt,p.o);p.hc=0;p.wr=0;p.wf=0;p.inj=0;p.pp=null;p.rsx=0}
    const ord=L.map(p=>p.i);for(let i=ord.length-1;i>0;i--){const j=ri(0,i);[ord[i],ord[j]]=[ord[j],ord[i]]}S.dc[pos]=ord}T.calcUR()};
const avg=pos=>{const st=T.starters(pos);return st.reduce((s,p)=>s+p.o,0)/Math.max(1,st.length)};
const t0=Date.now();
for(let gi=0;gi<N;gi++){reRate();const op=ids[ri(0,ids.length-1)],so={off:S.T[op].off,def:S.T[op].def};S.T[op].off=ri(62,90);S.T[op].def=ri(62,90);
  const qb=T.starters('QB')[0],ol=avg('OL'),db=(avg('CB')*3+avg('S')*2)/5,rush=(avg('DL')*4+avg('LB')*3)/7,home=gi%2,g=T.newGame(home?u:op,home?op:u,true);let c=0;
  while(!g.over&&c++<900){const o=g.pos,oc=T.autoOff(g),dc=T.autoDef(g),before=JSON.stringify(g.ps),py0=g.bx[o].py;T.play(g,oc,dc);
    const tx=g.lastTx||'',ps0=JSON.parse(before),dl=(id,k)=>((g.ps[id]||{})[k]||0)-((ps0[id]||{})[k]||0);
    if(o===u&&PASS.has(oc)){const sack=/sacked/.test(tx),att=dl(qb.i,'pa');if(!sack&&!att)continue;
      sk.push({x:ol-S.T[op].def,s:sack?1:0});if(sack)continue;
      const int=dl(qb.i,'pi')>0,cmp=dl(qb.i,'pc')>0,deep=oc==='pd';qa.push({q:qb.o,deep,c:cmp?1:0,i:int?1:0,od:S.T[op].def});if(int)continue;
      let rc=null;if(cmp){for(const id in g.ps)if(dl(id,'rc')>0)rc=S.ros.find(p=>p.i==id)}else{for(const [n,p] of byName)if(tx.includes(n)&&p!==qb){rc=p;break}}
      if(!rc)continue;const y=cmp?dl(rc.i,'cy'):0;tg.push({r:rc.o,pos:rc.p,deep,c:cmp?1:0,d:/drop/i.test(tx)?1:0,y,q:qb.o})}
    else if(o===u&&RUN.has(oc)){let rb=null;for(const id in g.ps)if(dl(id,'ra')>0)rb=S.ros.find(p=>p.i==id);if(!rb||rb.p!=='RB')continue;
      ru.push({r:rb.o,y:dl(rb.i,'ry'),f:/fumbles/.test(tx)?1:0,ol,od:S.T[op].def,br:/breaks|slips|bounces|spins|shakes|stiff-arm/.test(tx)?1:0})}
    else if(o!==u&&PASS.has(oc)){const sack=/sacked/.test(tx),int=/INTERCEPT|picked off/.test(tx),inc=/incomplete/.test(tx),cmp=g.bx[o].py>py0&&!sack;
      if(!(sack||int||inc||cmp))continue;pr.push({x:rush-S.T[op].off,s:sack?1:0});if(sack)continue;dv.push({x:db,c:cmp?1:0,i:int?1:0,od:S.T[op].off})}}
  S.T[op].off=so.off;S.T[op].def=so.def}
const ms=Date.now()-t0;
// ---------- report ----------
const pear=(a,fx,fy)=>{const n=a.length;if(n<3)return 0;let sx=0,sy=0;for(const r of a){sx+=fx(r);sy+=fy(r)}const mx=sx/n,my=sy/n;let c=0,vx=0,vy=0;for(const r of a){const dx=fx(r)-mx,dy=fy(r)-my;c+=dx*dy;vx+=dx*dx;vy+=dy*dy}return vx&&vy?c/Math.sqrt(vx*vy):0};
const BANDS=[['55-69',55,69],['70-79',70,79],['80-89',80,89],['90-99',90,99]];
const band=(a,f,lo,hi)=>a.filter(r=>f(r)>=lo&&f(r)<=hi);
const pc=(n,d)=>d?(100*n/d).toFixed(1).padStart(6)+'%':'    n/a';const nm=(v)=>(isFinite(v)?v.toFixed(2):'n/a').padStart(7);
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
const row=(lab,cells)=>console.log(lab.padEnd(34)+cells.join(''));
const hdr=t=>{console.log('\n'+t);row('',BANDS.map(b=>b[0].padStart(9)).concat(['   r']))};
const out={};
console.log(`engine-corr: ${N} games (seed ${seed}), ${tg.length} targets, ${qa.length} pass attempts, ${ru.length} carries, ${sk.length+pr.length} dropbacks, ${ms} ms`);
// receivers
hdr('Receivers: rating of the targeted player');const W=tg.filter(r=>r.pos==='WR');
const catchB=BANDS.map(([,lo,hi])=>{const a=band(W,r=>r.r,lo,hi);return{n:a.length,c:sum(a,r=>r.c),d:sum(a,r=>r.d),y:sum(a,r=>r.y)}});
row('WR catch rate per target',catchB.map(b=>'  '+pc(b.c,b.n)).concat([nm(out.rCatch=pear(W,r=>r.r,r=>r.c))]));
row('WR drop rate (of catchable balls)',catchB.map(b=>'  '+pc(b.d,b.c+b.d)).concat([nm(out.rDrop=pear(W,r=>r.r,r=>r.d))]));
row('WR yards per catch',catchB.map(b=>'  '+nm(b.c?b.y/b.c:NaN)).concat([nm(pear(W.filter(r=>r.c),r=>r.r,r=>r.y))]));
row('WR targets (share of all targets)',catchB.map(b=>'  '+pc(b.n,W.length)));
const allB=BANDS.map(([,lo,hi])=>{const a=band(tg,r=>r.r,lo,hi);return{n:a.length,c:sum(a,r=>r.c)}});
row('All receivers catch rate per target',allB.map(b=>'  '+pc(b.c,b.n)).concat([nm(out.rCatchAll=pear(tg,r=>r.r,r=>r.c))]));
// target selection: how often the best of the three starting WRs is the WR targeted is not visible here, so show
// targets per WR rating band against the band's share of starting WRs
// quarterbacks
hdr('Quarterbacks: rating of the passer');
for(const [lab,f] of [['short/play action',r=>!r.deep],['deep shots',r=>r.deep]]){const a=qa.filter(f),B2=BANDS.map(([,lo,hi])=>{const x=band(a,r=>r.q,lo,hi);return{n:x.length,c:sum(x,r=>r.c),i:sum(x,r=>r.i)}});
  row(`completion % (${lab})`,B2.map(b=>'  '+pc(b.c,b.n)).concat([nm(pear(a,r=>r.q,r=>r.c))]));
  row(`INT % (${lab})`,B2.map(b=>'  '+pc(b.i,b.n)).concat([nm(pear(a,r=>r.q,r=>r.i))]));
  if(lab==='deep shots'){out.deepLo=B2[0].c/Math.max(1,B2[0].n);out.deepHi=B2[3].c/Math.max(1,B2[3].n);out.intLo=B2[0].i/Math.max(1,B2[0].n);out.intHi=B2[3].i/Math.max(1,B2[3].n);out.rDeep=pear(a,r=>r.q,r=>r.c)}}
{const B2=BANDS.map(([,lo,hi])=>{const x=band(qa,r=>r.q,lo,hi);return{n:x.length,i:sum(x,r=>r.i)}});row('INT % (all passes)',B2.map(b=>'  '+pc(b.i,b.n)).concat([nm(out.rInt=pear(qa,r=>r.q,r=>r.i))]));out.intAllLo=B2[0].i/Math.max(1,B2[0].n);out.intAllHi=B2[3].i/Math.max(1,B2[3].n)}
// running backs
hdr('Running backs: rating of the ball carrier');
{const B2=BANDS.map(([,lo,hi])=>{const x=band(ru,r=>r.r,lo,hi);return{n:x.length,y:sum(x,r=>r.y),f:sum(x,r=>r.f),br:sum(x,r=>r.br),b10:x.filter(r=>r.y>=10).length}});
  row('yards per carry',B2.map(b=>'  '+nm(b.n?b.y/b.n:NaN)).concat([nm(out.rYpc=pear(ru,r=>r.r,r=>r.y))]));
  row('runs of 10+ yards',B2.map(b=>'  '+pc(b.b10,b.n)).concat([nm(pear(ru,r=>r.r,r=>r.y>=10?1:0))]));
  row('broken tackles (in the play text)',B2.map(b=>'  '+pc(b.br,b.n)).concat([nm(pear(ru,r=>r.r,r=>r.br))]));
  row('fumbles',B2.map(b=>'  '+pc(b.f,b.n)).concat([nm(pear(ru,r=>r.r,r=>r.f))]));out.ypcLo=B2[0].y/Math.max(1,B2[0].n);out.ypcHi=B2[3].y/Math.max(1,B2[3].n)}
{const OB=[['OL-def <-10',-99,-10.01],['-10..0',-10,0],['0..10',.01,10],['>10',10.01,99]];
  console.log('\nOffensive line minus opponent defense rating');row('',OB.map(b=>b[0].padStart(12)).concat(['   r']));
  const B2=OB.map(([,lo,hi])=>{const x=band(ru,r=>r.ol-r.od,lo,hi);return{n:x.length,y:sum(x,r=>r.y)}});row('yards per carry',B2.map(b=>'     '+nm(b.n?b.y/b.n:NaN)).concat([nm(out.rOlRun=pear(ru,r=>r.ol-r.od,r=>r.y))]));
  const B3=OB.map(([,lo,hi])=>{const x=band(sk,r=>r.x,lo,hi);return{n:x.length,s:sum(x,r=>r.s)}});row('sack rate per dropback (your OL)',B3.map(b=>'     '+pc(b.s,b.n)).concat([nm(out.rSack=-pear(sk,r=>r.x,r=>r.s))]));
  out.sackLo=B3[0].s/Math.max(1,B3[0].n);out.sackHi=B3[3].s/Math.max(1,B3[3].n);
  console.log('\nYour pass rush (DL/LB) minus opponent offense rating');row('',OB.map(b=>b[0].replace('OL-def','rush-off').padStart(12)).concat(['   r']));
  const B4=OB.map(([,lo,hi])=>{const x=band(pr,r=>r.x,lo,hi);return{n:x.length,s:sum(x,r=>r.s)}});row('sack rate per dropback (your rush)',B4.map(b=>'     '+pc(b.s,b.n)).concat([nm(out.rRush=pear(pr,r=>r.x,r=>r.s))]))}
hdr('Your secondary (CB/S average): opponent passing');
{const B2=BANDS.map(([,lo,hi])=>{const x=band(dv,r=>r.x,lo,hi);return{n:x.length,c:sum(x,r=>r.c),i:sum(x,r=>r.i)}});
  row('completion % allowed',B2.map(b=>'  '+pc(b.c,b.n)).concat([nm(out.rCov=-pear(dv,r=>r.x,r=>r.c))]));row('INT % (defense)',B2.map(b=>'  '+pc(b.i,b.n)).concat([nm(pear(dv,r=>r.x,r=>r.i))]))}
const hi=catchB[3],lo=catchB[0];out.catchHi=hi.c/Math.max(1,hi.n);out.catchLo=lo.c/Math.max(1,lo.n);out.dropHi=hi.d/Math.max(1,hi.c+hi.d);out.dropLo=lo.d/Math.max(1,lo.c+lo.d);
console.log(`\nheadline: WR 90+ catch ${(out.catchHi*100).toFixed(1)}% v 55-69 ${(out.catchLo*100).toFixed(1)}% · drops ${(out.dropHi*100).toFixed(1)}% v ${(out.dropLo*100).toFixed(1)}% · deep completion QB 90+ ${(out.deepHi*100).toFixed(1)}% v 55-69 ${(out.deepLo*100).toFixed(1)}% (x${(out.deepHi/Math.max(.001,out.deepLo)).toFixed(2)}) · deep INT ${(out.intHi*100).toFixed(1)}% v ${(out.intLo*100).toFixed(1)}% · YPC RB 90+ ${out.ypcHi.toFixed(2)} v ${out.ypcLo.toFixed(2)} · sacks OL +10 ${(out.sackHi*100).toFixed(1)}% v -10 ${(out.sackLo*100).toFixed(1)}%`);
// ---------- targets ----------
const TARGETS=[['WR 90+ catch rate per target >= 66%',out.catchHi>=.66],['WR 55-69 catch rate per target <= 56%',out.catchLo<=.56],['WR catch rate gap 90+ v 55-69 >= 15 points',out.catchHi-out.catchLo>=.15],
  ['WR drop rate 55-69 at least 2.5x the 90+ rate',out.dropLo>=out.dropHi*2.5&&out.dropLo>0],['receiver rating v catch r >= 0.12',out.rCatch>=.12],
  ['deep completion QB 90+ >= 1.8x QB 55-69',out.deepHi>=out.deepLo*1.8],['deep INT rate QB 55-69 >= 1.6x QB 90+',out.intLo>=out.intHi*1.6],['QB rating v deep completion r >= 0.15',out.rDeep>=.15],
  ['RB 90+ gains 1.0+ more yards per carry than 55-69',out.ypcHi-out.ypcLo>=1],['RB rating v run yards r >= 0.06',out.rYpc>=.06],
  ['sack rate with OL 10+ worse at least 1.8x the rate with OL 10+ better',out.sackLo>=out.sackHi*1.8],['OL edge v sacks r >= 0.04',out.rSack>=.04],
  ['your pass rush v sacks r >= 0.04',out.rRush>=.04],['your secondary v completions allowed r >= 0.05',out.rCov>=.05]];
if(assert){let f=0;console.log('');for(const [m,okk] of TARGETS){console.log((okk?'ok   ':'FAIL ')+m);if(!okk)f++}if(f){console.log(f+' target(s) missed');process.exit(1)}console.log('CORR OK')}
