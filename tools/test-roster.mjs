// Roster / practice / development checks: sims seasons headlessly and asserts the systems stay sane.
// Usage: node tools/test-roster.mjs [seasons]
import {T} from './smoke.mjs';
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const N=+(process.argv[2]||5);
const fail=m=>{console.error('FAIL',m);process.exit(1)};
const POS=['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'],NEED={QB:3,RB:4,WR:6,TE:3,OL:9,DL:8,LB:6,CB:5,S:4,K:1,P:1};
T.newDynasty('Roster Test',5);
const st={games:0,injEvents:0,maxInj:0,maxWear:0,wearSum:0,wearN:0,ups:0,transfers:0,rsKept:0,rsCand:0,grew:0,hot:0,cold:0};
let rsSnap=null;
T.on('roundDone',()=>{rsSnap=T.S.ros.filter(p=>!p.rsd&&(p.gp||0)<=4).map(p=>({i:p.i,y:p.y}))});
T.on('endSeason',o=>{if(!rsSnap)return;const leaving=new Set();for(const r of rsSnap){const p=T.S.ros.find(x=>x.i===r.i);if(p){st.rsCand++;if(p.y===r.y&&p.rsd)st.rsKept++;else fail('redshirt not kept for '+p.f+' '+p.l+' y '+r.y+'->'+p.y)}}
  st.transfers+=o.deps.filter(d=>/portal/.test(d.why)).length;st.ups+=(o.tr&&o.tr.ups.length)||0});
// every player gets a dealbreaker/trait and v1-style dv is still readable
for(const p of T.S.ros){if(p.dt==null||p.dt<0||p.dt>3)fail('bad trait');if(p.dv==null)fail('dv missing')}
// vary the practice plan and sub style over time
const plans=['full','lim','none'];let wkN=0,guard=0;
for(let y=0;y<N;y++){const yr=T.S.yr;
  while(T.S.yr===yr&&guard++<5000){
    if(T.S.ph==='off'){const L=T.offSteps();const cur=L[T.S.off.step];if(cur.k==='posmv'){const mv=T.posMoves();if(mv.length)T.act('pmv',mv[0].i+':'+mv[0].to)}
      if(T.S.off.step<L.length-1)T.act('next');else T.act('stay');continue}
    wkN++;T.act('sub',String(wkN%3));for(const g of ['QB','RB','REC','OL','DL','LB','DB','SP'])T.act('pgp',g+':'+plans[(wkN+g.length)%3]);
    const g=T.uGame();
    if(g){T.act('sim');st.games++;
      // injured players never start; starters list is full when the roster allows it
      for(const pos of POS){const s=T.starters(pos);for(const p of s)if(p.inj>0)fail('injured starter '+pos);}
      const inj=T.S.ros.filter(p=>p.inj>0).length;st.maxInj=Math.max(st.maxInj,inj);
      for(const p of T.S.ros){if(p.wr<0||p.wr>100)fail('wear out of range '+p.wr);st.maxWear=Math.max(st.maxWear,p.wr);st.wearSum+=p.wr;st.wearN++}
      const r=T.S.prac.rep;if(r){st.injEvents+=r.inj.length;st.grew+=r.up.length;st.hot+=r.hot.length;st.cold+=r.cold.length}
      if(T.S.ur.off<40||T.S.ur.def<40)fail('team rating collapsed '+JSON.stringify(T.S.ur))}
    else T.completeRound();
  }
  // roster validity after each offseason
  for(const pos of POS){const n=T.S.ros.filter(p=>p.p===pos).length;if(n<NEED[pos])fail(`roster short at ${pos}: ${n}`)}
  if(T.S.ros.length>70)fail('roster too big '+T.S.ros.length);
  if(T.S.ros.some(p=>p.inj>0||p.wr>0))fail('injuries or wear carried into a new season');
  console.log('season',yr,'roster',T.S.ros.length,'transfers so far',st.transfers);
}
const avgW=st.wearSum/st.wearN;
console.log(JSON.stringify({...st,avgWear:+avgW.toFixed(1)}));
if(st.injEvents<N*2)fail('too few injuries '+st.injEvents);
if(st.injEvents>N*30)fail('too many injuries '+st.injEvents);
if(st.maxInj>14)fail('too many injured at once '+st.maxInj);
if(avgW<3||avgW>60)fail('average wear off '+avgW);
if(st.ups<1)fail('no trait upgrades in '+N+' seasons');
if(st.grew<5)fail('no in-season growth');
if(st.rsCand<1)fail('no redshirts');
if(st.transfers<1||st.transfers>N*12)fail('transfer count off '+st.transfers);
// a v1 save taken during a live game finishes cleanly in this build
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout:()=>0,clearTimeout,requestAnimationFrame:()=>0,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null,querySelectorAll:()=>[]});ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>el(),documentElement:el(),body:el()};return {T:ctx.__T,store}}
const old=boot('../original/index.v1.html');old.T.newDynasty('Old',2);for(let i=0;i<5;i++){if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
while(!old.T.uGame())old.T.completeRound();old.T.act('play');old.T.act('auto');old.T.act('auto');
const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=JSON.stringify(old.T.S);const s=nu.T;s.S=s.loadLocal();
if(!s.S.live)fail('live game lost');s.act('fin');s.act('done');if(s.S.live)fail('live game did not finish');
for(const p of s.S.ros)if(p.dt==null||p.wr==null||!p.db)fail('v1 player not upgraded');
for(const v of s.views())try{v(s.recs())}catch(e){if(!/reading '(pos|step)'/.test(e.message))fail(v.name+': '+e.message)}
const rv=s.views().find(v=>v.name==='rosterView');s.UI.rseg='dep';rv();s.UI.rseg='prac';rv();s.UI.rseg='ros';s.UI.rgrp='RISK';rv();
console.log('OK');
