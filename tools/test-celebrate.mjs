// Celebrations (backlog #13, src/js/97d-celebrate.js): seeded, headless. Usage: node tools/test-celebrate.mjs
import {readFileSync} from 'node:fs';
import {boot,step} from './lib-seeded.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),v1=readFileSync(new URL('../original/index.v1.html',import.meta.url),'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok   '+m)};
const neutral=gm=>!!(gm.n||gm.b||gm.neu||gm.cf!=null||gm.po>=3);
// Stage the user's next game as a finished live game with the score we want.
function stage(T,won){const S=T.S,gm=T.uGame(),g=T.newGame(gm.h,gm.a,true),op=gm.h===S.u?gm.a:gm.h;g.lab=T.gLabel(gm);T.simGame(g);g.quiet=false;
  g.s[S.u]=won?31:17;g.s[op]=won?27:24;g.over=true;S.live=g;T.UI.prevX=null;T.UI.show=null;return{gm,g,op}}
const homeWeek=T=>{let n=0;while(n++<40){const gm=T.uGame();if(gm&&gm.h===T.S.u&&!gm.rv&&T.S.ph==='reg')return gm;step(T)}throw new Error('no home game found')};
{ // the storm's exact condition
  const {T}=boot(html,4);T.newDynasty('Party',45);const S=T.S,u=S.u,gm=homeWeek(T),op=gm.a,lab=T.gLabel(gm);
  const c=(ru,ro,won=true,g=gm)=>{S.rk[u]=ru;S.rk[op]=ro;return T.celCalc(g,won,lab)};
  ok(c(40,3)&&c(40,3).storm&&c(40,3).storm.rk===3,'unranked at home over #3: field storm');
  ok(c(12,10)&&!!c(12,10).storm,'#12 at home over #10: field storm');
  ok(!c(40,11),'the visitor is #11: no storm');ok(!c(2,5),'#2 beats #5 at home: not an upset, no storm');ok(!c(10,10.5)&&!c(7,7),'equal or better rank: no storm');
  ok(c(40,3,false)===null,'a loss: nothing');
  ok(!T.celCalc({...gm,h:op,a:u},true,lab),'the same win on the road: no storm');
  for(const k of['n','b','neu'])ok(!T.celCalc({...gm,[k]:k==='n'?'Canyon Bowl':1},true,lab),'neutral site ('+k+'): no storm');
  ok(!(T.celCalc({...gm,cf:0},true,lab)||{}).storm,'conference title game: no storm');ok(!(T.celCalc({...gm,po:3},true,lab)||{}).storm,'semifinal: no storm');
  S.rk[u]=40;S.rk[op]=3;
  // rivalry trophy
  const rv=S.T[u].riv,r0=T.rivalryRec(u,rv),me0=u===r0.a?r0.wa:r0.wb,th0=u===r0.a?r0.wb:r0.wa,h=T.celCalc({h:u,a:rv,rv:1,hs:null,as:null},true,'x').hoist;
  ok(h&&h.tr===S.T[u].tr&&h.me===me0+1&&h.them===th0,'rivalry win: the '+h.tr+', series '+h.me+'-'+h.them+' counts this game');
  ok(h.stk>=1&&(h.kept===1)===(r0.m[0].w===u),'streak and holder come from the series');
  ok(!T.celCalc({h:u,a:rv,rv:1},false,'x'),'rivalry loss: nothing');
  // titles
  const t=T.celCalc(gm,true,'Evergreen Bowl');S.rk[op]=30;ok(T.celCalc(gm,true,'Evergreen Bowl').title.t==='Evergreen Bowl champions'&&!T.celCalc(gm,true,'Evergreen Bowl').title.nat,'bowl win: champions');
  ok(!T.celCalc(gm,true,'Playoff · First round')&&!T.celCalc(gm,true,lab),'an ordinary win: nothing');
  const ph=S.ph;S.ph='p4';ok(T.celCalc(gm,true,'National championship').title.nat===1,'title game: national champions');S.ph=ph;
  // the final screen: storm overlay, one tap clears it, Continue never waits
  S.rk[u]=40;S.rk[op]=3;stage(T,true);let v=T.gdGameView();
  ok(v.includes('class="cel-f')&&v.includes('Field storm')&&v.includes('cel-cr')&&v.includes('data-a="celskip"')&&v.includes('data-a="done"'),'final screen: crowd on the field, a storm card, skippable, Continue is there');
  ok((v.match(/class="cel-fig/g)||[]).length===3&&new Set(v.match(/cel-fig p-\w+/g)).size>=2,'three players in celebration poses');
  T.act('celskip');v=T.gdGameView();ok(!v.includes('class="cel-f')&&!v.includes('cel-sc')&&!v.includes('cel-cr')&&v.includes('Field storm')&&v.includes('still'),'one tap clears the celebration and keeps the headline');
  T.act('done');ok(!S.live&&S.lastRes.cel&&S.lastRes.cel.storm&&S.lastRes.cel.storm.rk===3,'Continue: the storm is noted on the result');
  ok(T.UI.show&&T.gdShowView().includes('cel-sh')&&T.gdShowView().includes('Field storm'),'the weekly show carries it');T.UI.show=null;
  ok(T.hubReport(T.recs()).includes('cel-rc'),'the hub result card (Coach Central > Weekly report) carries it');
  // a loss shows nothing, and a plain win shows nothing
  const g2=homeWeek(T);S.rk[u]=40;S.rk[g2.a]=3;stage(T,false);v=T.gdGameView();ok(!v.includes('cel-f')&&!v.includes('celc'),'a home loss to #3: no celebration');T.act('done');ok(!S.lastRes.cel,'nothing noted after a loss');
  const g3=homeWeek(T);S.rk[u]=40;S.rk[g3.a]=30;stage(T,true);v=T.gdGameView();ok(!v.includes('cel-f')&&!v.includes('celc'),'a plain home win: no celebration');T.act('done');
  // rivalry week on the final screen
  let n=0;while(n++<40&&!(T.uGame()&&T.uGame().rv))step(T);const rg=T.uGame();ok(rg&&rg.rv,'reached rivalry week');S.rk[u]=40;S.rk[rv]=30;stage(T,true);v=T.gdGameView();
  ok(v.includes('celc k-hoist')&&v.includes(S.T[u].tr)&&/Series \d+-\d+/.test(v)&&v.includes('cel-cup'),'rivalry win: trophy hoist card with the trophy name and series record');
  T.act('done');const hz=S.lastRes.cel.hoist,r1=T.rivalryRec(u,rv);ok(hz.me===(u===r1.a?r1.wa:r1.wb)&&hz.them===(u===r1.a?r1.wb:r1.wa),'the series on the card matches the record book after the round');
}
{ // seeded seasons: every storm, hoist and title is earned, and none is missed
  let st=0,ho=0,ti=0,games=0;
  for(const seed of[2,19,58,91]){const {T}=boot(html,seed);T.newDynasty('Party',[51,14,33,60][seed%4]);const y0=T.S.yr;let guard=0;
    while(T.S.yr<y0+3&&guard++<4000){const S=T.S,gm=S.ph!=='off'&&T.uGame();
      if(!gm){step(T);continue}
      const u=S.u,op=gm.h===u?gm.a:gm.h,ru=S.rk[u]||99,ro=S.rk[op]||99,home=gm.h===u&&!neutral(gm),riv=!!gm.rv||S.T[u].riv===op,lab=T.gLabel(gm),ph=S.ph;
      T.act('sim');const L=S.lastRes,c=L.cel||{};games++;
      ok2(!!c.storm===(L.won&&home&&ro<=10&&ru>ro),`seed ${seed}: storm flag wrong (${ph} home ${home} #${ru} v #${ro} won ${L.won})`);
      ok2(!!c.hoist===(L.won&&riv),`seed ${seed}: hoist flag wrong`);
      const tro=/ · /.test(lab)||/^Playoff|^Postseason$/.test(lab)?0:1;ok2(!!c.title===!!(L.won&&tro&&ph!=='reg'),`seed ${seed}: title flag wrong (${lab})`);
      if(c.storm)st++;if(c.hoist)ho++;if(c.title)ti++;if(L.cel)ok2(T.gdShowView().includes('cel-sh'),'show strip renders');T.UI.show=null}}
  function ok2(c,m){if(!c)throw new Error('FAIL: '+m)}
  ok(games>100,`${games} seeded user games checked: ${st} field storms, ${ho} trophy hoists, ${ti} titles, each under its exact condition`);
  ok(ho>0&&ti>0,'hoists and titles both happened');
}
{ // a title on the final screen builds on the trophy card
  const {T}=boot(html,8);T.newDynasty('Party',24);const S=T.S;let n=0;while(S.ph!=='ccg'&&n++<60)step(T);
  if(!T.uGame()){const g0=S.ccg[0];g0.h=S.u;if(g0.a===S.u)g0.a=S.ccg[1].h}
  const {g}=stage(T,true);let v=T.gdGameView();
  ok(v.includes('champ W')&&v.includes('cel-bnr')&&v.includes('Champions')&&v.includes('class="cft"')&&/championship|champions/i.test(v),'conference title: banner, confetti and the champions card in one');
  ok((v.match(/class="champ /g)||[]).length+(v.match(/celc k-title champ W/g)||[]).length===1,'only one trophy card');
  T.act('celskip');v=T.gdGameView();ok(v.includes('champ W')&&!v.includes('cel-bnr')&&!v.includes('class="cel-f'),'cleared: the plain champions card remains');
  g.s[S.u]=3;T.UI.cel=null;v=T.gdGameView();ok(v.includes('champ L')&&!v.includes('celc'),'a title-game loss keeps the old runner-up card');
}
{ // a v1 save with a live game finishes without trouble
  const old=boot(v1,7);old.T.newDynasty('Old Coach',5);for(let i=0;i<4;i++){if(old.T.uGame())old.T.act('sim');else old.T.completeRound()}
  const B=boot(html,9);B.store['saturday-dynasty-v1']=JSON.stringify(old.T.S);const T=B.T;T.S=T.loadLocal();while(!T.uGame())step(T);
  ok(!('cel' in (T.S.lastRes||{})),'v1 result has no celebration note and nothing needs one');T.homeView(T.recs());
  stage(T,true);T.gdGameView();T.act('done');T.gdShowView();T.homeView(T.recs());ok(!T.S.live,'v1 save: a game ends and the views render');
}
console.log('celebration tests OK');
