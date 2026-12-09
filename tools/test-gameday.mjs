// Game day checks: an old v1 save caught in the middle of a LIVE game loads and plays on with weather,
// momentum, tempo and the stat sheets; the weekly results show renders every step all season long.
import {readFileSync} from 'node:fs';import vm from 'node:vm';
function boot(file){const html=readFileSync(new URL(file,import.meta.url),'utf8');const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));const store={};
 const ctx={console,Math,JSON,Date,Promise,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}};ctx.globalThis=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);
 let html2='';const app={set innerHTML(v){html2=v},get innerHTML(){return html2},insertAdjacentHTML(_,h){html2+=h},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]};
 const el=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]});
 ctx.document={querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>id==='app'?app:el(),documentElement:el(),body:el()};return {T:ctx.__T,ctx,store,page:()=>html2}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
// 1. v1 save in a live game
const old=boot('../original/index.v1.html');old.T.newDynasty('Old Coach',5);
old.T.act('play');for(let i=0;i<25;i++)old.T.act('auto');
const live=JSON.stringify(old.T.S);ok(JSON.parse(live).live&&!JSON.parse(live).live.wx,'v1 snapshot is in a live game without game-day fields');
const nu=boot('../index.html');nu.store['saturday-dynasty-v1']=live;const T=nu.T;T.S=T.loadLocal();const S=T.S;
ok(S&&S.live,'live game survived the upgrade');const g=S.live;
ok(g.wx&&typeof g.wx.t==='number'&&g.qs&&g.drv&&g.mom===0&&g.tempo===0&&g.bx[g.h].pl===0,'live game got weather, line score, drives, momentum, tempo');
ok(S.opt&&S.opt.skipIntro===0,'options created');
T.act('skip');ok(/class="gm"/.test(nu.page())&&/momb/.test(nu.page()),'game screen renders for the old live game');
let n=0,sawHalf=0;
while(!g.over&&n++<400){if(T.UI.half){sawHalf=1;ok(/Halftime report/.test(nu.page()),'halftime sheet shows');T.act('gdhalf');continue}
  if(g.pos===S.u){if(n%7===0)T.act('tempo',String(n%3));T.act('oc',['ri','ro','ps','pd','pa'][n%5])}else T.act('dc',['rs','bl','bz','cv'][n%4]);
  if(n%11===0)T.act('gdinfo');ok(nu.page().length>2000,'renders after play '+n)}
ok(g.over,'game finished');ok(/Team stats/.test(nu.page())&&/Continue/.test(nu.page()),'final box score renders');
ok(g.drv.length>4&&g.bx[g.h].pl+g.bx[g.a].pl>40,'drives and plays tracked');
T.act('done');ok(!S.live,'game closed');
ok(T.UI.show&&T.UI.show.gs.length>5,'weekly show queued');let steps=0;
while(T.UI.show&&steps++<9){ok(/class="show/.test(nu.page()),'show step renders');T.act('shnext');if(T.UI.show&&T.UI.show.fast)T.act('shnext')}
ok(!T.UI.show&&steps>=2,'show finishes ('+steps+' steps)');
// 2. new dynasty: every week's show renders each step; hub strip and entrance render for every user game
const f=boot('../index.html'),F=f.T;F.newDynasty('Show Coach',7);const kinds=new Set();let shows=0,games=0,guard=0;const yr=F.S.yr;
while(F.S.yr===yr&&F.S.ph!=='off'&&guard++<80){const gm=F.uGame();
  if(gm){games++;ok(/gdk/.test(F.gdHubStrip(gm)),'hub strip');ok(gm.wx&&gm.ko!=null,'forecast stored on the scheduled game');
    F.act('play');const lg=F.S.live;ok(lg.wx.t===gm.wx.t&&lg.ko===gm.ko,'live game uses the forecast');ok(/class="intro t[012] k[012]/.test(f.page()),'entrance renders');
    F.act('skip');for(let i=0;i<6;i++)F.act('auto');F.act('fin');ok(lg.over,'sim to end');F.act('done')}
  else F.act('adv');
  const sh=F.UI.show;ok(sh,'show after round '+guard);shows++;let k=0;
  while(F.UI.show&&k++<9){const m=/class="show s-(\w+)/.exec(f.page());ok(m,'show renders');kinds.add(m[1]);F.act('shnext');if(F.UI.show&&F.UI.show.fast)F.act('shnext')}
  ok(!F.UI.show,'show closes')}
ok(kinds.has('res')&&kinds.has('t25')&&kinds.has('pic'),'result, Top 25 and playoff picture steps all appeared: '+[...kinds]);
F.act('gdopt','skipShow');F.act(F.uGame()?'sim':'adv');ok(!F.UI.show,'skipShow turns the show off');
console.log(`game day OK: v1 live game finished in ${n} calls${sawHalf?' (halftime sheet seen)':''}; ${shows} weekly shows, ${games} entrances, steps ${[...kinds].join('/')}`);
