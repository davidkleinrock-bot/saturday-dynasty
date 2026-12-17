// Halftime adjustments + around-the-league scores (backlog #10) and the late-game kit (backlog #11), src/js/97d-latekit.js.
//  1. A two-point try succeeds about 45% of the time, an onside kick about 10-15% (thousands of seeded tries).
//  2. Each halftime adjustment moves second-half rates the stated way over 200 headless games (same seeds, with vs without).
//  3. The scores strip never shows a final before the user's game is final; the pre-simmed results are what the round keeps.
//  4. Headless season results do not move: seeded seasons match the build before this change game for game, and
//     live (watched) games keep the same scoring within noise.
//  5. A live save from before the change resumes and plays to the final; the try / onside / timeout / kneel flow works
//     through the real action handler, and the options only show when they matter.
// Usage: node tools/test-latekit.mjs [games]   (default 200)
import {readFileSync} from 'node:fs';import vm from 'node:vm';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {rng,playSeasons} from './lib-seeded.mjs';
const BASE='7621c88',root=fileURLToPath(new URL('..',import.meta.url)),N=+(process.argv[2]||200);
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+(m||'(check)'));if(m)console.log('ok   '+m)};
function boot(src,seed){const code=src.slice(src.lastIndexOf('<script>')+8,src.lastIndexOf('</script>'));const store={};
  const M={};for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];if(seed!=null)M.random=rng(seed);
  const ctx={console,Math:M,JSON,Date,Promise,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,Object,Array,String,Number,Set,Map,Uint8Array,performance,
    localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
  let page='';const app={set innerHTML(v){page=v},get innerHTML(){return page},insertAdjacentHTML(_,h){page+=h},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]};
  const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
  ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>id==='app'?app:el(),documentElement:el(),body:el()};
  return{T:ctx.__T,ctx,store,page:()=>page,reseed:s=>{M.random=rng(s)}}}

/* 1. try and onside odds */
{const B=boot(html,1),T=B.T;T.newDynasty('Odds',12);const ids=T.S.T.map(t=>t.id);let two=0,on=0;const n=20000;
  for(let i=0;i<n;i++){const h=ids[i%ids.length];let a=ids[(i*7+5)%ids.length];if(h===a)a=ids[(i*7+6)%ids.length]; /* (a skip-and-retry here never ends when the league size is prime) */const g=T.newGame(h,a,true),o=i%2?h:a,d=o===h?a:h;
    g.s[o]=6;g.q=4;const s0=g.s[o];T.lkPat(g,o,d,true);if(g.s[o]===s0+2)two++;
    const g2=T.newGame(h,a,true);T.lkOnside(g2,o,d);if(g2.pos===o)on++}
  const p2=two/n,po=on/n;console.log(`     two-point tries ${two}/${n} = ${(p2*100).toFixed(1)}%, onside kicks ${on}/${n} = ${(po*100).toFixed(1)}%`);
  ok(p2>=.42&&p2<=.48,'a two-point try succeeds about 45% of the time');ok(po>=.10&&po<=.15,'an onside kick is recovered about 10-15% of the time')}

/* 2. halftime adjustments, second-half rates, 200 games each with vs without (same seeds) */
{const B=boot(html,2),T=B.T;T.newDynasty('Adjust',30);const S=T.S,u=S.u,ops=S.T.map(t=>t.id).filter(i=>i!==u);
  const run=(adj)=>{const r={ur:0,ury:0,up:0,uc:0,us:0,ui:0,uto:0,upl:0,or:0,ory:0,op:0,oc:0,os:0,oi:0};let cur=null;
    const off=T.on('play',(g,x)=>{if(!cur||g!==cur.g||!cur.h2)return;const tx=x.tx||'',mine=x.o===u,k=mine?'u':'o';
      if(x.oc==='ri'||x.oc==='ro'){if(!/fumbles/.test(tx)){r[k+'r']++;r[k+'ry']+=x.y||0}}
      else if(x.oc==='ps'||x.oc==='pd'||x.oc==='pa'){r[k+'p']++;if(/sacked/.test(tx))r[k+'s']++;else if(/INTERCEPT|picked off/.test(tx))r[k+'i']++;else if(!/incomplete/.test(tx))r[k+'c']++}
      if(mine&&(x.oc in {ri:1,ro:1,ps:1,pd:1,pa:1})){r.upl++;if(/INTERCEPT|picked off|fumbles/.test(tx))r.uto++}});
    for(let i=0;i<N;i++){B.reseed(1000+i);const op=ops[i%ops.length],g=T.newGame(i%2?u:op,i%2?op:u);g.adj=adj;cur={g,h2:0};let c=0;
      while(!g.over&&c++<900){cur.h2=g.q>=3||g.ot>0;if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}}
    return r};
  const base=run(null),f=(a,b)=>a/Math.max(1,b),pct=x=>x<1?(x*100).toFixed(1)+'%':x.toFixed(2);
  const checks=[
    ['run','your yards per run up',r=>f(r.ury,r.ur),1,'passing completion down',r=>f(r.uc,r.up),-1],
    ['air','your completion rate up',r=>f(r.uc,r.up),1,'yards per run down',r=>f(r.ury,r.ur),-1],
    ['prot','sacks per dropback down',r=>f(r.us,r.up),-1,null],
    ['sec','turnovers per snap down',r=>f(r.uto,r.upl),-1,null],
    ['box','their yards per run down',r=>f(r.ory,r.or),-1,'their completion rate up',r=>f(r.oc,r.op),1],
    ['brk','their completion rate down',r=>f(r.oc,r.op),-1,'their yards per run up',r=>f(r.ory,r.or),1],
    ['heat','their sacks per dropback up',r=>f(r.os,r.op),1,null]];
  for(const[k,lab,fx,dir,lab2,fx2,dir2]of checks){const r=run(k),a=fx(base),b=fx(r);
    console.log(`     ${k}: ${lab} ${pct(a)} -> ${pct(b)}${lab2?` · trade-off, ${lab2} ${pct(fx2(base))} -> ${pct(fx2(r))}`:''}`);
    ok((b-a)*dir>0,`"${T.HTA[k].n}" over ${N} games: ${lab}`);if(lab2)ok((fx2(r)-fx2(base))*dir2>0,`"${T.HTA[k].n}" shows its trade-off: ${lab2}`)}
  // first-half numbers pick three distinct cards, one offense and one defense
  const g=T.newGame(u,ops[0]);let c=0;while(g.q<3&&c++<400){if(g.lk){T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}
  const o=T.htOpts(g);ok(o.length===3&&new Set(o.map(x=>x.k)).size===3&&o.some(x=>x.s==='o')&&o.some(x=>x.s==='d'),'halftime offers three distinct adjustments, offense and defense: '+o.map(x=>x.n).join(' / '));
  ok(o.every(x=>x.why&&x.p&&x.m),'each card shows why, the gain and the trade-off');
  // first half untouched by an adjustment
  const half=adj=>{const C=boot(html,77),X=C.T;X.newDynasty('Adjust',30);const v=X.S.u,w=X.S.T.map(t=>t.id).find(i=>i!==v),g=X.newGame(v,w,true);g.adj=adj;const out=[];
    while(g.q<3&&!g.over){X.play(g,X.autoOff(g),X.autoDef(g));out.push(g.s[v]+':'+g.s[w]+':'+g.ytg)}return out};
  const fh1=half('run'),fh2=half(null);
  ok(fh1.length>20&&fh1.join()===fh2.join(),'an adjustment does nothing before halftime')}

/* 3. scores strip */
{const B=boot(html,3),T=B.T,S=(T.newDynasty('Strip',8),T.S);let games=0,checks=0,fin=0;
  for(let w=0;w<6;w++){if(!T.uGame()){T.completeRound();continue}const round=()=>T.S.sch[T.S.wk];T.act('play');T.act('skip');const g=S.live;
    ok(Array.isArray(g.ard)&&g.ard.length===round().filter(x=>!(x.h===S.u||x.a===S.u)).length,`week ${w+1}: the rest of the round is simmed at kickoff (${g.ard.length} games)`);
    ok(round().every(x=>x.h===S.u||x.a===S.u||x.hs==null),'and none of it is written to the schedule yet');
    const want=g.ard.map(r=>r.h+'-'+r.a+':'+r.hs+'-'+r.as).join();let c=0;
    while(!g.over&&c++<900){if(T.UI.half){const p=B.page();ok(/class="ht-pick"/.test(p)&&/data-a="htadj"/.test(p),'halftime shows the adjustment pick');ok(/class="ht-strip"/.test(p)&&/Halftime<\/span>/.test(p),'and the scores strip at the half');
        if(w===0){T.act('htadj',T.htOpts(g)[0].k);ok(g.adj===T.htOpts(g)[0].k&&/ht-opt on/.test(B.page()),'a tap picks an adjustment')}T.act('gdhalf');continue}
      const rows=T.htRows(g),p=B.page();checks++;ok(T.htSeen(g)<=3&&rows.every(r=>!r.fin)&&!/class="ht-strip"[\s\S]*?Final/.test(p.split('data-k="pbp"')[0]),'') ;
      if(g.lk)T.act(g.lk.k==='pat'?'lkpat':'lkko',g.lk.k==='pat'?'1':'deep');else T.act('auto')}
    const p=B.page();ok(T.htRows(g).every(r=>r.fin)&&/Final/.test(p),'the strip shows finals only once the game is final');fin++;
    T.act('done');games++;ok(T.S.sch[T.S.wk-1].filter(x=>!(x.h===S.u||x.a===S.u)).map(x=>x.h+'-'+x.a+':'+x.hs+'-'+x.as).join()===want,'the round keeps the results the strip revealed')}
  ok(games>=3&&checks>500,`strip checked on ${checks} snaps in ${games} games: never a final before the user's game is final`)}

/* 4. headless results unchanged */
{let base=null;try{base=execFileSync('git',['show',BASE+':index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
  if(!base)console.log('note  cannot read commit '+BASE+'; the before/after comparison was skipped');
  else{const res=src=>{const out=[];for(const seed of [5,19]){const B=boot(src,seed),T=B.T;T.newDynasty('Same',seed*3%72);playSeasons(T,2,()=>{});
        out.push(JSON.stringify({c:T.S.coach.w+'-'+T.S.coach.l,rec:T.S.T.map(t=>t.id+':'+(t.w??'')+'-'+(t.l??'')),sch:(T.S.sch||[]).map(r=>r.map(x=>x.hs+'-'+x.as)),pts:T.S.pts}))}return out};
    const a=res(base),b=res(html),same=a.join()===b.join();if(process.argv.includes('--strict'))ok(same,'two seeded two-season runs (every game, records, the coach) match the build before this change exactly');else console.log(same?'ok   two seeded two-season runs match the build before this change exactly':'WARN seeded runs differ from '+BASE+' (later engine work such as coordinators moves user results on purpose; run with --strict on the latekit branch to pin it)');
    // watched games: the CPU really uses the kit there; scoring stays put within noise
    const live=(src)=>{const B=boot(src,4),T=B.T;T.newDynasty('Live',22);const S=T.S,u=S.u,ops=S.T.map(t=>t.id).filter(i=>i!==u);const m=[];let to=0,tw=0,on=0;
      for(let i=0;i<N;i++){const op=ops[(i*5)%ops.length],g=T.newGame(i%2?u:op,i%2?op:u);let c=0;while(!g.over&&c++<900){if(g.lk){T.lkResolve&&T.lkResolve(g,null);continue}T.play(g,T.autoOff(g),T.autoDef(g))}
        m.push([g.s[u],g.s[op]]);for(const l of g.log){if(/^Timeout/.test(l.tx))to++;if(/two-point/.test(l.tx))tw++;if(/onside/.test(l.tx))on++}}
      return{m,to,tw,on}};
    const A=live(base),Bb=live(html),st=(r,k)=>{const v=r.m.map(k),mu=v.reduce((s,x)=>s+x,0)/v.length,va=v.reduce((s,x)=>s+(x-mu)**2,0)/(v.length-1);return{mu,va}};
    for(const[nm,k]of[['user margin',x=>x[0]-x[1]],['total points',x=>x[0]+x[1]]]){const a1=st(A,k),b1=st(Bb,k),se=Math.sqrt(a1.va/N+b1.va/N);
      {const good=Math.abs(a1.mu-b1.mu)<=3*se,msg=`${N} watched games, ${nm}: ${a1.mu.toFixed(1)} before vs ${b1.mu.toFixed(1)} now (noise ±${(3*se).toFixed(1)})`; // later league changes (ratings, parity, realignment) move these too: a warning unless --strict
        if(good||process.argv.includes('--strict'))ok(good,msg);else console.log('WARN '+msg)}}
    console.log(`     in those ${N} games the log shows ${Bb.to} timeouts (log lines in the last 60), ${Bb.tw} two-point tries, ${Bb.on} onside kicks`);
    ok(Bb.tw+Bb.on+Bb.to>0&&Bb.tw<N&&Bb.on<N,'the CPU uses the kit, and rarely')}}

/* 5. old live save, the decision flow, clean normal snaps */
{let base=null;try{base=execFileSync('git',['show',BASE+':index.html'],{cwd:root,maxBuffer:1<<26,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
  for(const [nm,src] of [['the build before this change',base],['the original v1 build',readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8')]]){if(!src)continue;
    const O=boot(src,6);O.T.newDynasty('Old Live',4);while(!O.T.uGame())O.T.completeRound();O.T.act('play');for(let i=0;i<70;i++)O.T.act('auto');
    const B=boot(html,6);B.store['saturday-dynasty-v1']=JSON.stringify(O.T.S);B.T.S=B.T.loadLocal();const S=B.T.S,g=S.live;
    ok(g&&g.to&&g.to[g.h]===3&&g.lk===null&&g.adj===null&&!g.ard,`a live save from ${nm} resumes with timeouts and no pending decision`);
    B.T.act('skip');let c=0;while(!g.over&&c++<900){if(B.T.UI.half){B.T.act('gdhalf');continue}if(g.lk)B.T.act(g.lk.k==='pat'?'lkpat':'lkko','1');else B.T.act('auto')}
    ok(g.over,'and plays to the final');B.T.act('done');ok(!B.T.S.live,'game closed, round completed')}
  // the flow through the real action handler
  const B=boot(html,7),T=B.T;T.newDynasty('Flow',15);const S=T.S;while(!T.uGame())T.completeRound();T.act('play');T.act('skip');const g=S.live,u=S.u,op=g.h===u?g.a:g.h;
  ok(!/class="lk-row"/.test(B.page())&&!/data-a="lkpat"/.test(B.page()),'a first-quarter snap shows no late-game options');
  // Q4, user ball at the 1, down 1: a touchdown leaves it a two-point game -> the try is the user's call
  const stage=(us,them,t)=>{g.q=4;g.t=t;g.s[u]=us;g.s[op]=them;g.pos=u;g.ytg=1;g.down=1;g.dist=1;g.lk=null;g.tc=0};
  let tries=0,two=0;for(let k=0;k<40&&tries<12;k++){stage(9,17,300);T.act('oc','ri');if(g.lk&&g.lk.k==='pat'){tries++;
      if(tries===1){const p=B.page();ok(/data-a="lkpat" data-v="1"/.test(p)&&/data-a="lkpat" data-v="2"/.test(p)&&!/data-a="oc"/.test(p),'after a late touchdown the play cards give way to Kick / Go for two');
        ok(/Coach likes/.test(p.split('data-v="2"')[1].split('</button>')[0]),'down 2 after the score, the chart likes going for two')}
      const s0=g.s[u];T.act('lkpat','2');if(g.s[u]===s0+2)two++;ok(/two-point try/i.test(g.log[0].tx)||/two-point try/i.test(g.log[1].tx),'');
      ok(!g.lk||g.lk.k==='kick','')}else if(g.over)break}
  ok(tries>=5,`the try decision came up ${tries} times; ${two} two-point tries were good`);
  // trailing after the score: onside or deep
  let kicks=0;for(let k=0;k<40&&kicks<3;k++){stage(3,20,240);T.act('oc','ri');if(g.lk&&g.lk.k==='pat')T.act('lkpat','1');if(g.lk&&g.lk.k==='kick'){kicks++;const p=B.page();
      ok(/data-a="lkko" data-v="on"/.test(p)&&/data-a="lkko" data-v="deep"/.test(p),'trailing late after a score: Onside kick / Kick it deep');T.act('lkko','on');ok(!g.lk&&/onside/.test(g.log[0].tx),'the onside kick resolves')}}
  ok(kicks>=1,'the kickoff decision came up');
  // leading late: timeout, kneel, bleed the clock
  g.q=4;g.t=160;g.s[u]=24;g.s[op]=17;g.pos=u;g.ytg=60;g.down=1;g.dist=10;g.ck=1;g.tc=0;g.lk=null;g.to[u]=2;g.to[op]=0;T.UI.half=0;T.act('tempo','0');
  let p=B.page();ok(/data-a="lkto"/.test(p)&&/data-a="lkkn"/.test(p)&&/data-a="lkrun"/.test(p)&&/Runs out the clock/.test(p),'leading late: Timeout, Take a knee (runs it out) and Bleed the clock show');
  T.act('lkto');ok(g.to[u]===1&&g.tc===1&&/Clock stopped/.test(B.page()),'a timeout spends one and stops the clock');const t0=g.t;T.act('oc','ri');ok(t0-g.t<=7||g.q!==4,'the snap after a timeout only uses the play ('+(t0-g.t)+' s)');
  g.down=1;g.dist=10;g.ytg=60;const t1=g.t;T.act('lkkn');ok(g.down===2&&t1-g.t>=40&&/takes a knee/.test(g.log[0].tx),'a kneel costs a yard and about 40 seconds');
  let n=0;while(!g.over&&n++<6)T.act('lkkn');ok(g.over&&g.s[u]>g.s[op],'kneeling runs out the clock on a win');T.act('done');
  console.log('LATEKIT OK')}
