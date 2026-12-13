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
ok(g.tos&&g.tos[g.h]===3&&g.lx,'live game got timeouts');ok(g.wx&&typeof g.wx.t==='number'&&g.qs&&g.drv&&g.mom===0&&g.tempo===0&&g.bx[g.h].pl===0,'live game got weather, line score, drives, momentum, tempo');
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

// 3. late-game levers, sim options, Big Moments, halftime adjustments, ticker, road rattle, booth
{const L=boot('../index.html'),X=L.T;X.newDynasty('Lever Coach',12);while(!X.uGame())X.act('adv');const S=X.S,u=S.u,ev={};
  for(const k of['timeout','halftime','bigMoment','gameEnd','play'])X.on(k,()=>{ev[k]=(ev[k]||0)+1});
  const fresh=()=>{if(S.live){S.live=null}X.act('play');X.act('skip');return S.live};
  // two-point try: the user chooses; about 45% convert
  let g=fresh();const op=g.h===u?g.a:g.h;let tw=0,N=1500;
  for(let i=0;i<N;i++){g.over=false;g.q=1;g.t=600;g.ot=0;g.s[u]=6;g.s[op]=0;g.pat={o:u,d:op,sec:5};X.play(g,'two',null);if(g.s[u]===8)tw++;ok(!g.pat&&g.pos===op,'try resolved, kickoff to them')}
  ok(tw/N>.34&&tw/N<.56,'two-point rate '+(tw/N*100).toFixed(1)+'%');
  // onside kick: about 10-15%
  let os=0;for(let i=0;i<N;i++){g.q=4;g.t=100;g.s[u]=10;g.s[op]=17;g.kick={k:u,r:op};X.play(g,'onside',null);if(g.pos===u)os++}
  ok(os/N>=.08&&os/N<=.17,'onside recovery '+(os/N*100).toFixed(1)+'%');
  // a touchdown in a live game stops for the try; the choice screen shows the coach's chart
  g=fresh();g.pos=u;g.ytg=1;g.down=1;g.dist=1;g.q=4;g.t=400;const o2=g.h===u?g.a:g.h;g.s[u]=8;g.s[o2]=16;let k2=0;
  while(!g.pat&&k2++<20){if(g.pos!==u){g.pos=u;g.ytg=1;g.down=1;g.dist=1}X.act('oc','ri')}
  ok(g.pat,'touchdown waits for the try');ok(/lvcs/.test(L.page())&&/Go for two/.test(L.page())&&/Coach likes/.test(L.page())&&/chart/i.test(L.page()),'try screen with chart hint');
  ok(!!X.lvChart(g,u).go===(g.s[u]-g.s[o2]===-2),'chart says two when down 2 '+g.s[u]+'-'+g.s[o2]+' q'+g.q+' '+JSON.stringify(X.lvChart(g,u)));
  const t0=g.t;X.act('oc','xp');ok(!g.pat,'extra point taken');ok(g.t<=t0,'clock ran after the try');
  // kickoff choice when trailing late
  if(g.kick){ok(/Onside kick/.test(L.page()),'kickoff choice shows');X.act('oc','kd');ok(!g.kick&&g.pos===o2,'kicked deep')}
  // kneel runs out the clock; spike stops it
  g=fresh();const o3=g.h===u?g.a:g.h;g.pos=u;g.ytg=60;g.down=1;g.dist=10;g.q=4;g.t=80;g.s[u]=21;g.s[o3]=14;g.tos[o3]=0;g.cmp={[g.h]:0,[g.a]:0};
  X.act('skip');ok(/data-v="kneel"/.test(L.page())&&/Runs it out/.test(L.page()),'kneel offered when leading late');ok(X.lvCanKill(g,u),'can kill the clock');
  let kn=0;while(!g.over&&kn++<5)X.act('oc','kneel');ok(g.over&&g.s[u]===21,'kneels end the game ('+kn+')');
  g=fresh();const o4=g.h===u?g.a:g.h;g.pos=u;g.ytg=40;g.down=1;g.dist=10;g.q=4;g.t=90;g.s[u]=10;g.s[o4]=14;g.lr=20;X.act('skip');
  ok(/data-v="spike"/.test(L.page())&&/data-a="gdto"/.test(L.page()),'spike and timeout offered in the two-minute drill');
  const tt=g.t;X.act('gdto');ok(g.tos[u]===2&&g.t===tt+20&&ev.timeout>=1,'timeout stops the clock and gives the runoff back');
  g.lr=10;const dn0=g.down,t1=g.t;X.act('oc','spike');ok(g.down===dn0+1&&t1-g.t<=6,'spike costs a down and almost no time');
  // CPU timeouts: trailing late, the CPU stops the user's clock-killing runs
  g=fresh();const o5=g.h===u?g.a:g.h;g.pos=u;g.ytg=70;g.down=1;g.dist=10;g.q=4;g.t=200;g.s[u]=24;g.s[o5]=20;let rr=0;while(g.pos===u&&!g.over&&rr++<6)X.act('oc','ri');
  ok(g.tos[o5]<3,'CPU called a timeout to save clock ('+g.tos[o5]+' left)');
  // sim to half, halftime menu, ticker, then sim to the fourth
  g=fresh();X.act('sim2h');ok(g.q===3&&X.UI.half&&ev.halftime>=1,'sim to half stops at the halftime sheet');ok(g.tos[g.h]===3&&g.tos[g.a]===3,'fresh timeouts at the half');
  const pg=L.page();ok(/Halftime adjustment/.test(pg)&&(pg.match(/data-a="adj"/g)||[]).length===3,'three adjustments');ok(/Around the league/.test(pg),'around the league on the halftime sheet');
  const ao=X.lvAdjOpts(g);X.act('adj',ao[0].k);ok(g.adj===ao[0].k,'adjustment picked');X.act('gdhalf');
  const lgs=X.lvLeague(g);const oth3=X.S.sch[X.S.wk].filter(x=>x.h!==u&&x.a!==u).length;ok(lgs.length>=Math.min(8,oth3),'ticker games '+lgs.length+' of '+oth3);ok(lgs.every(x=>X.lvLgAt(x,3).p<=3),'ticker never shows a final');
  X.act('sim4q');ok(g.q===4||g.over,'sim to the fourth');ok(/disabled/.test(L.page())||g.over,'spent sim options are disabled');
  X.act('fin');ok(g.over&&ev.gameEnd>=1,'sim to end + gameEnd event');X.act('done');
  const rg=S.sch[S.wk-1]||[];let same=0;for(const x of lgs){const m=rg.find(y=>y.h===x.h&&y.a===x.a);if(m&&m.hs===x.hs&&m.as===x.as)same++}ok(same===lgs.length,'round results match the ticker ('+same+'/'+lgs.length+')');
  // Big Moments: from kickoff, the user is only handed snaps that are big moments
  let games=0,snaps=0,bad=0,waits=0,rep=0,ctxl=0,al=0;X.UI.show=null;
  while(games<12&&S.ph!=='off'){if(!X.uGame()){X.act('adv');X.UI.show=null;continue}g=fresh();games++;const seen=new Set();let lastCur=null;X.act('bm');let c=0;
    while(!g.over&&c++<400){if(X.UI.half){X.act('gdhalf');continue}if(g.bmw){waits++;X.act('bmgo');continue}
      if(!X.lvBig(g)){bad++;if(bad<6)console.log('notbig',g.q,g.t,g.ot,g.pos===u,g.ytg,g.down,g.s[g.h],g.s[g.a],!!g.pat,!!g.kick,g.log[0].tx,'|',g.log[1].tx)}snaps++;const pg2=L.page();const lines=[...pg2.matchAll(/<div class="bl (pb|an)[^"]*"><i[^>]*>\w+<\/i><span>([^<]*)<\/span>/g)];
      for(const m of lines){if(!m[2])continue;if(m[1]==='an'){al++;if(/\d|[A-Z]{2,}|[A-Z][a-z]+ [A-Z]/.test(m[2]))ctxl++}}
      X.act(g.pat||g.kick?'oc':g.pos===u?'oc':'dc',g.pat?'xp':g.kick?'kd':g.pos===u?X.sugOff(g):X.sugDef(g));
      const cu=g.bth&&g.bth.cur;if(cu&&cu!==lastCur){lastCur=cu;for(const t of cu){if(seen.has(t[1])){rep++;console.log('rep',t[1])}seen.add(t[1])}}}
    ok(g.over,'big-moments game finished');X.act('done');X.UI.show=null}
  ok(bad===0,'every snap handed back was a big moment ('+snaps+' snaps, '+waits+' auto sims)');ok(ev.bigMoment>=games,'bigMoment events '+ev.bigMoment);
  ok(rep===0,'no booth line repeated inside a game');ok(al>20&&ctxl/al>=.25,'analyst lines with context '+(ctxl/Math.max(1,al)*100).toFixed(0)+'%');
  // road rattle: rattled on the road hides the hint and blurs the glance; at home it never shows
  while(S.ph!=='off'&&!(X.uGame()&&X.uGame().h!==u&&!X.uGame().n&&X.uGame().cf==null)){if(X.uGame())X.act('sim');else X.act('adv');X.UI.show=null}
  if(X.uGame()){g=fresh();if(g.cn>0){g.cmp[u]=-80;X.act('gdinfo');const p3=L.page();ok(/rtlc/.test(p3)&&/lvvis rtl/.test(p3)&&!/<span class="cl">/.test(p3),'road rattle shows');g.cmp[u]=0;X.act('gdinfo');ok(!/lvvis rtl/.test(L.page())&&/Settled/.test(L.page()),'rattle clears when settled')}}
  console.log(`levers OK: two-point ${(tw/N*100).toFixed(0)}%, onside ${(os/N*100).toFixed(0)}%, big moments ${games} games / ${snaps} snaps handed back / ${waits} auto sims, analyst context ${(ctxl/Math.max(1,al)*100).toFixed(0)}%, events ${JSON.stringify(ev)}`)}
// 4. final screen: a forced record-setting game shows the school-record banner
{const R=boot('../index.html'),X=R.T;X.newDynasty('Record Coach',20);while(!X.uGame())X.act('adv');X.act('play');X.act('skip');const g=X.S.live,qb=X.starters('QB')[0];
  X.act('fin');if(qb&&X.S.rb){g.ps[qb.i]={...(g.ps[qb.i]||{}),py:900};X.act('gdinfo');ok(/School record/.test(R.page())&&/900 passing yards/.test(R.page()),'school record banner on the final screen')}
  console.log('record banner OK')}
