// Big Moments and sim to quarter / half (backlog #1, src/js/97b-moments.js).
// - From kickoff, Big Moments hands the user the first snap only at a trigger, and every snap the user calls is at one.
// - The 3D layer gets a 'play' emit only for snaps that are shown (none from the auto-sim).
// - Over 50 games, Big Moments (coach's pick at each moment) matches the full-sim score distribution within noise.
// - Sim to end of quarter / Sim to half stop where they say; an old v1 live game takes the option.
// Usage: node tools/test-moments.mjs [games]
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 let html2='';const app={set innerHTML(v){html2=v},get innerHTML(){return html2},insertAdjacentHTML(_,h){html2+=h},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]};
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
 ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>id==='app'?app:el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store,page:()=>html2}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const N=+(process.argv[2]||50);
const f=boot('../index.html'),T=f.T;T.newDynasty('Moments Coach',9);const S=T.S;
ok(S.opt.moments===0,'option created off by onUpgrade');
while(!T.uGame())T.completeRound();
const gm=T.uGame(),u=S.u,op=gm.h===u?gm.a:gm.h;
let emits=0;T.on('play',()=>emits++);
T.act('gdopt','moments');ok(S.opt.moments===1,'option toggles on');
// one Big Moments game played through the real action handler
function bigGame(check){const e0=emits;T.act('play');const g=S.live;ok(g,'live game');T.act('skip');
  ok(emits===e0,'no play emits from the kickoff auto-sim');
  ok(g.over||T.mmTrig(g),'first snap shown to the user is at a trigger (q'+g.q+' '+g.t+' ytg '+g.ytg+')');
  if(check&&!g.over)ok(/class="mm-ban/.test(f.page())&&/Big moment:/.test(f.page()),'banner renders at the first moment');
  let shown=0,gos=0,n=0,first=g.bx[g.h].pl+g.bx[g.a].pl;ok(first>0||T.mmTrig(g),'kickoff auto-sim ran');
  while(!g.over&&n++<900){
    if(T.UI.half){T.act('gdhalf');continue}
    if(/data-a="mmgo"/.test(f.page())){ok(!T.mmTrig(g),'gate only shows with no trigger');const e=emits;T.act('mmgo');gos++;ok(emits===e,'no emits while simming to the next moment');continue}
    ok(T.mmTrig(g),'user only calls snaps at a trigger');const e=emits;T.act('auto');shown++;ok(emits-e<=1,'at most one emit per shown snap')}
  ok(g.over,'game finished');const r={us:g.s[u],them:g.s[op],shown,gos};S.live=null;return r}
const g1=bigGame(true);
console.log(`first Big Moments game: ${g1.us}-${g1.them}, ${g1.shown} snaps called, ${g1.gos} sims to the next moment`);
// distribution check against the full sim of the same matchup
const big=[],full=[];
for(let i=0;i<N;i++){big.push(bigGame(false))}
for(let i=0;i<N;i++){const g=T.simGame(T.newGame(gm.h,gm.a,true));full.push({us:g.s[u],them:g.s[op]})}
const stat=(a,k)=>{const v=a.map(k),m=v.reduce((s,x)=>s+x,0)/v.length,va=v.reduce((s,x)=>s+(x-m)**2,0)/(v.length-1);return{m,va}};
for(const[nm,k]of[['margin',r=>r.us-r.them],['total points',r=>r.us+r.them],['user points',r=>r.us]]){const a=stat(big,k),b=stat(full,k),se=Math.sqrt(a.va/N+b.va/N);
  console.log(`${nm}: big moments ${a.m.toFixed(1)} vs full sim ${b.m.toFixed(1)} (diff ${(a.m-b.m).toFixed(1)}, noise ±${(3.5*se).toFixed(1)})`);
  ok(Math.abs(a.m-b.m)<=3.5*se,nm+' within noise')}
const shownAvg=big.reduce((s,r)=>s+r.shown,0)/N;ok(shownAvg>3&&shownAvg<120,'a sensible number of called snaps per game: '+shownAvg.toFixed(1));
// sim to end of quarter / half, Big Moments off
T.act('gdopt','moments');ok(S.opt.moments===0,'option toggles off');
T.act('play');T.act('skip');const g=S.live;let e=emits;
ok(/data-a="mmq"/.test(f.page())&&/data-a="mmh"/.test(f.page()),'Q1 shows both buttons');
T.act('mmq');ok(g.q===2&&!g.over,'sim to end of Q1 stops in Q2');ok(emits===e,'no emits from sim to quarter');
ok(/data-a="mmh"/.test(f.page())&&!/data-a="mmq"/.test(f.page()),'Q2 shows Sim to half only');
T.act('mmh');ok(g.q===3&&T.UI.half===1&&/Halftime report/.test(f.page()),'sim to half lands on the halftime report');T.act('gdhalf');
ok(/data-a="mmq"/.test(f.page())&&!/data-a="mmh"/.test(f.page()),'second half shows Sim to end of quarter only');
T.act('mmq');ok(g.q===4,'sim to end of Q3');T.act('mmq');ok(g.over||g.ot,'sim to end of Q4 ends regulation');
if(!g.over){ok(!/data-a="mmq"/.test(f.page()),'no quarter buttons in overtime');T.act('fin')}
ok(emits===e,'still no emits (Sim to end included)');ok(g.over,'game over');T.act('done');ok(!S.live,'game closed');
// an old v1 save caught in a live game takes the option
const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',5);old.T.act('play');for(let i=0;i<15;i++)old.T.act('auto');
const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=JSON.stringify(old.T.S);nu.T.S=nu.T.loadLocal();const S2=nu.T.S;
ok(S2.live&&S2.opt.moments===0,'v1 live save upgraded with the option');nu.T.act('skip');nu.T.act('gdopt','moments');
let k=0;while(!S2.live.over&&k++<400){if(nu.T.UI.half){nu.T.act('gdhalf');continue}if(/data-a="mmgo"/.test(nu.page()))nu.T.act('mmgo');else nu.T.act('auto')}
ok(S2.live.over,'v1 live game finishes under Big Moments');nu.T.act('done');ok(!S2.live,'v1 game closed');
console.log(`moments OK: ${N} Big Moments games vs ${N} full sims, ${shownAvg.toFixed(1)} called snaps per game; quarter/half sims and v1 live save fine`);
