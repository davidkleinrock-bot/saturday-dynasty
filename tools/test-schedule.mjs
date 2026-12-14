// Schedule builder: the validator over many random edits, game counts kept for every school, conference and
// rivalry games locked, the edit window, the offseason builder feeding the next season, v1 saves at any phase,
// and seasons that still sim to a champion after edits.
// Usage: node tools/test-schedule.mjs [edits]
import {readFileSync} from 'node:fs';import {boot,step} from './lib-seeded.mjs';
const N=+(process.argv[2]||1000);
const ok=(c,m)=>{if(!c){console.error('FAIL: '+m);process.exit(1)}};
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const key=g=>Math.min(g.h,g.a)+'-'+Math.max(g.h,g.a);
const fixed=W=>W.flatMap((wk,w)=>wk.filter(g=>g.c||g.rv).map(g=>`${w}:${g.h}-${g.a}${g.rv?'R':''}`)).sort().join();
const uG=(T,W)=>W.map(wk=>wk.find(g=>g.h===T.S.u||g.a===T.S.u)||null);

// 1. fresh calendars are sound, for many seeds
for(let s=1;s<=12;s++){const {T}=boot(html,s);T.newDynasty('Sched',(s*7)%72);ok(!T.schErrors(T.S.sch).length,'seed '+s+' genSched sound: '+T.schErrors(T.S.sch)[0]);
  const c=T.schCounts(T.S.sch);ok(Object.values(c).every(n=>n===12),'every school plays 12');ok(T.sbOpen(),'preseason window open')}

// 2. random edits from many schools' point of view: every accepted edit passes the validator and keeps counts
{const {T}=boot(html,99);T.newDynasty('Sched',12);const S=T.S,u0=S.u,base=S.sch,cnt0=T.schCounts(base),fx0=fixed(base);let W=base,acc=0,rej=0,flips=0,moves=0;
  for(let i=0;i<N;i++){S.u=(i*29+7)%72;const G=uG(T,W),r=Math.random();let res;
    const nc=G.map((g,w)=>g&&!g.c&&!g.rv?w:-1).filter(w=>w>=0),open=G.map((g,w)=>g?-1:w).filter(w=>w>=0&&w<W.length-1);
    if(r<.15){const w=nc[i%nc.length];res=T.schFlip(W,w,0);if(!res.err)flips++}
    else if(r<.35&&open.length){const wS=nc[i%nc.length],wT=open[(i>>1)%open.length],g=G[wS];res=T.schPlace(W,{wS,wT,x:g.h===S.u?g.a:g.h,uh:g.h===S.u},0);if(!res.err)moves++}
    else{const w=nc[i%nc.length],x=Math.floor(Math.random()*72);res=T.schPlace(W,{wS:w,wT:w,x,uh:Math.random()<.5},0)}
    if(res.err){rej++;continue}acc++;
    const E=T.schCheck(res.W,W,0);ok(!E.length,'edit '+i+' passes the validator: '+E[0]);
    ok(!T.schErrors(res.W).length,'edit '+i+' keeps the calendar sound');ok(JSON.stringify(T.schCounts(res.W))===JSON.stringify(cnt0),'edit '+i+' keeps every school at the same game count');
    ok(fixed(res.W)===fx0,'edit '+i+' leaves conference and rivalry games alone');
    W=res.W}
  S.u=u0;console.log(`random edits: ${acc} accepted, ${rej} refused (${flips} home/away flips, ${moves} date moves)`);ok(acc>N*.3&&flips>5&&moves>5,`enough accepted edits (${acc} ok, ${rej} refused, ${flips} flips, ${moves} moves)`);
  // home/away stays reasonable for CPU schools: nobody ends up with all home or all road games
  const sp=X=>{const H={};for(const wk of X)for(const g of wk)H[g.h]=(H[g.h]||0)+1;return Math.max(...S.T.map(t=>Math.abs((H[t.id]||0)-6)))};
  ok(sp(W)<=sp(base)+2,`home/away stays balanced: worst school ${sp(W)} off an even split (was ${sp(base)})`);
  // the validator catches broken calendars
  const bad=W.map(wk=>wk.map(g=>({...g})));bad[2].push({...bad[2][0]});ok(T.schCheck(bad,W,0).length>0,'double booking is caught');
  const bad2=W.map(wk=>wk.slice());bad2[3]=bad2[3].slice(1);ok(T.schCheck(bad2,W,0).some(e=>/games became/.test(e)),'a dropped game is caught');
  const bad3=W.map(wk=>wk.map(g=>({...g})));const cg=bad3[6].find(g=>g.c);cg.a=cg.h;ok(T.schCheck(bad3,W,0).some(e=>/itself/.test(e)),'a school playing itself is caught');
  const rw=W.length-1,bad4=W.map(wk=>wk.slice());const rg=bad4[rw][0];bad4[rw]=bad4[rw].slice(1);bad4[4]=bad4[4].concat([rg]);ok(T.schCheck(bad4,W,0).some(e=>/fixed game|double|games became/.test(e)),'a moved rivalry game is caught')}

// 3. the user's own rules: conference and rivalry games, conference opponents, repeat opponents
{const {T}=boot(html,5);T.newDynasty('Sched',20);const S=T.S,W=S.sch,G=uG(T,W);
  const cw=G.findIndex(g=>g&&g.c&&!g.rv),rw=G.findIndex(g=>g&&g.rv),nw=G.findIndex(g=>g&&!g.c);
  ok(T.schPlace(W,{wS:cw,wT:cw,x:(S.u+30)%72,uh:true},0).err,'a conference game cannot be replaced');
  ok(T.schPlace(W,{wS:rw,wT:rw,x:(S.u+30)%72,uh:true},0).err,'the rivalry game is locked');ok(T.schFlip(W,rw,0).err,'rivalry home/away is locked');
  const mate=S.T.find(t=>t.cf===S.T[S.u].cf&&t.id!==S.u).id;ok(/Conference/.test(T.schPlace(W,{wS:nw,wT:nw,x:mate,uh:true},0).err||''),'conference mates cannot be added as non-conference games');
  const other=G.find((g,w)=>g&&!g.c&&w!==nw),ox=other.h===S.u?other.a:other.h;ok(/already/.test(T.schPlace(W,{wS:nw,wT:nw,x:ox,uh:true},0).err||''),'no opponent twice');
  ok(T.schPlace(W,{wS:nw,wT:nw,x:S.u,uh:true},0).err,'cannot play yourself');
  // through the UI actions, in the preseason
  T.act('sbgo');ok(T.UI.hk==='sbld','Coach Central > Schedule > Edit schedule opens the builder');ok(/Open date|Wk/.test(T.sbView()),'builder lists the weeks');
  T.act('sbwk',String(nw));const view=T.sbView();ok(/Pick an opponent/.test(view)&&/data-a="sbpick"/.test(view),'week page lists opponents');
  const x=+view.match(/data-a="sbpick" data-v="(\d+)"/)[1],before=JSON.stringify(T.schCounts(S.sch));T.act('sbpick',String(x));
  const g=S.sch[nw].find(g=>g.h===S.u||g.a===S.u);ok(g&&(g.h===x||g.a===x),'the pick lands in that week');ok(JSON.stringify(T.schCounts(S.sch))===before,'counts kept through act');
  T.act('sbundo');ok(!S.sch[nw].some(g=>(g.h===S.u&&g.a===x)||(g.a===S.u&&g.h===x)),'undo puts it back');
  // play week 0: the window closes
  T.act('sbpick',String(x));const snap=JSON.stringify(S.sch);while(S.wk===0)step(T);ok(!T.sbOpen(),'window closes once results exist');
  const wk=S.sch.findIndex((w2,i)=>i>S.wk&&w2.some(g=>(g.h===S.u||g.a===S.u)&&!g.c));if(wk>0){T.UI.sbw=wk;T.act('sbpick',String((x+1)%72))}
  ok(JSON.stringify(S.sch.map(w2=>w2.map(g=>key(g))))===JSON.stringify(JSON.parse(snap).map(w2=>w2.map(g=>key(g)))),'no edits after kickoff');
  // the edited season sims through polls, playoff and bowls to a champion
  const y=S.yr,ch=S.champs.length;let n=0;while(S.yr===y&&n++<400)step(T);ok(S.champs.length===ch+1&&S.yr===y+1,'edited season sims to a champion')}

// 4. offseason: build next season's slate, it becomes the new S.sch
{const {T}=boot(html,8);T.newDynasty('Sched',33);const S=T.S;let n=0;while(S.ph!=='off'&&n++<400)step(T);ok(S.ph==='off','reached the offseason');
  ok(T.offSteps().some(s=>s.k==='nsched'),'offseason has a schedule step');ok(!T.sbW(),'no next-season calendar until asked');
  T.act('sbgo');ok(T.offSteps()[S.off.step].k==='nsched','Team > Schedule jumps to the schedule step');T.act('sbgen');ok(T.sbW()&&S.nsch.yr===S.yr+1,'next season built on demand');
  const W=T.sbW(),G=uG(T,W),nw=G.findIndex(g=>g&&!g.c);T.act('sbwk',String(nw));const m=T.sbView().match(/data-a="sbpick" data-v="(\d+)"/);ok(m,'offseason picker offers opponents');const x=+m[1];T.act('sbpick',String(x));
  ok(T.schCheck(T.sbW(),W,0).length===0,'offseason edit valid');const want=JSON.stringify(T.sbW().map(wk=>wk.map(key)));
  while(S.ph==='off'&&n++<500)step(T);ok(S.ph==='reg'&&S.wk===0,'new season');ok(JSON.stringify(S.sch.map(wk=>wk.map(key)))===want,'the built schedule is the season schedule');ok(S.nsch===null,'S.nsch consumed');
  ok(S.sch[nw].some(g=>(g.h===S.u&&g.a===x)||(g.a===S.u&&g.h===x)),'the picked opponent is on it');
  const y=S.yr,ch=S.champs.length;n=0;while(S.yr===y&&n++<400)step(T);ok(S.champs.length===ch+1,'that season sims to a champion')}

// 5. v1 saves at any phase: the loaded calendar validates against itself, upgrades are idempotent, play on
{const v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8');const old=boot(v1,3);old.T.newDynasty('Old',3);const snaps=[];let last='';
  for(let i=0;i<60;i++){const ph=old.T.S.ph;if(ph!==last){snaps.push(JSON.stringify(old.T.S));last=ph}if(ph==='off'){old.T.act('stay');continue}if(old.T.uGame())old.T.act('sim');else old.T.completeRound();if(i%9===0)snaps.push(JSON.stringify(old.T.S))}
  let k=0,ed=0;for(const j of snaps){const nu=boot(html,k+50);nu.store['saturday-dynasty-v1']=j;const T=nu.T;T.S=T.loadLocal();const S=T.S;ok(S&&S.nsch===null&&Array.isArray(S.cutL),'v1 save upgraded ('+S.ph+')');
    const once=JSON.stringify(S);T.upgradeSave(S);ok(JSON.stringify(S)===once,'upgrade idempotent ('+S.ph+')');
    ok(T.schCheck(S.sch,S.sch,0).length===0,'v1 calendar passes the validator ('+S.ph+')');
    if(T.sbOpen()&&S.ph==='reg'){const G=uG(T,S.sch),nw=G.findIndex(g=>g&&!g.c&&!g.rv);if(nw>=0){let done=0;for(let x=0;x<S.T.length&&!done;x++){const r=T.schPlace(S.sch,{wS:nw,wT:nw,x,uh:true},0);if(!r.err){ok(!T.schCheck(r.W,S.sch,0).length,'v1 edit valid');T.sbApply(r);done=1;ed++}}}}
    if(S.ph==='off')ok(!T.sbOffOk(),'a 40-team v1 league builds no next calendar before expansion');
    const y=S.yr;let n=0;while(S.yr===y&&n++<300)step(T);ok(S.yr===y+1&&S.sch.length===14&&!T.schErrors(S.sch).length,'v1 save plays into a sound new calendar');k++}
  console.log('v1 snapshots checked:',k,'· preseason edits on v1 calendars:',ed)}
console.log('schedule tests OK');
