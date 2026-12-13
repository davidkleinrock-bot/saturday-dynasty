// Road rattle test (backlog #3): a rattled team on the road loses the "Coach likes" badge on some snaps,
// sees a blurred matchup glance and shaking play cards; home games and neutral sites show none of it.
// Usage: node tools/test-rattle.mjs
import {T,ctx} from './smoke.mjs';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
ctx.requestAnimationFrame=()=>0;T.newDynasty('Rattle Coach',20);const S=T.S,u=S.u;
const opp=S.T.find(t=>t.id!==u&&t.cf!==S.T[u].cf).id;
// capture what render() writes into #app, so each snap is seen exactly as the phone renders it (once per snap)
let page='';{const app={set innerHTML(v){page=v},get innerHTML(){return page},insertAdjacentHTML(_,h){page+=h},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},scrollTop:0,querySelector:()=>null,querySelectorAll:()=>[]},gi=ctx.document.getElementById;ctx.document.getElementById=id=>id==='app'?app:gi(id)}
const view=()=>T.views().find(v=>v.name==='gameView')();
// play n snaps of a game and collect what the play-call screen showed at each one
function run(h,a,cn,cmp,n){const g=T.newGame(h,a);g.cn=cn;S.live=g;T.UI.intro=0;const seen={hide:0,shown:0,blur:0,jit:0,snaps:0,cue:0};
  (g.cmp||(g.cmp={[g.h]:0,[g.a]:0}))[u]=cmp;T.act('skip');
  for(let i=0;i<n&&!g.over;i++){const html=page;seen.snaps++;
    if(/class="cl">Coach likes/.test(html))seen.shown++;else seen.hide++;
    if(/cvis fl-blur/.test(html))seen.blur++;if(/calls[^"]*fl-jit/.test(html))seen.jit++;if(/fl-settle/.test(html))seen.cue++;
    // a re-render of the same snap (rotating info card, etc.) does not shake again
    if(i===2){const again=view();ok(!/fl-jit/.test(again),'jitter replays on a re-render of the same snap')}
    g.cmp[u]=cmp;T.UI.half=0;if(g.pos===u)T.act('oc','ps');else T.act('dc','bl')}
  S.live=null;return seen}
// away, loud stadium, shaken: the full effect
const away=run(opp,u,.8,-80,60);
ok(away.blur===away.snaps,'blur on every rattled road snap '+away.blur+'/'+away.snaps);
ok(away.hide>=away.snaps*.3&&away.shown>=1,'"Coach likes" hides on some snaps but not all: hidden '+away.hide+' shown '+away.shown);
ok(away.jit>=away.snaps*.8,'cards jitter after rattled road snaps '+away.jit+'/'+away.snaps);
// home game, same composure: nothing
const home=run(u,opp,.8,-80,60);ok(home.blur===0&&home.jit===0&&home.hide===0,'home game shows no rattle '+JSON.stringify(home));
// neutral site (no crowd noise), away team slot: nothing
const neu=run(opp,u,0,-80,60);ok(neu.blur===0&&neu.jit===0&&neu.hide===0,'neutral site shows no rattle '+JSON.stringify(neu));
// steady on the road: nothing
const calm=run(opp,u,.8,0,40);ok(calm.blur===0&&calm.jit===0&&calm.hide===0,'steady team on the road shows no rattle');
// a good snap while rattled on the road brings the "Settle down" cue on the next screen
{const g=T.newGame(opp,u);g.cn=.9;S.live=g;let cue=0;
  for(let i=0;i<120&&!g.over;i++){(g.cmp||(g.cmp={[g.h]:0,[g.a]:0}))[u]=-70;const html=view();if(/fl-settle/.test(html)){cue++;ok(/Settle down/.test(html),'cue text')}if(g.pos===u)T.act('oc','ri');else T.act('dc','bz')}
  ok(cue>=3,'settle-down cue after good snaps: '+cue);S.live=null}
// reduced motion: with prefers-reduced-motion the helper never asks for the jitter (the CSS also turns it off)
{ctx.matchMedia=q=>({matches:/reduced-motion/.test(q)});const r=run(opp,u,.8,-80,30);delete ctx.matchMedia;
  ok(r.jit===0&&r.blur===r.snaps,'reduced motion: no jitter, blur kept '+JSON.stringify(r))}
console.log(fails?'FAILED '+fails:'rattle OK: away '+JSON.stringify(away));process.exit(fails?1:0);
