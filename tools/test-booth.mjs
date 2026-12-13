// Booth test (backlog #5): in 20 simulated user games no commentary template repeats inside a game, at least
// 25% of lines mention context (names, the series, the race, records, weather, composure, recruits, the score),
// and every line reaches the page through esc(). Usage: node tools/test-booth.mjs [games=20]
import {T,ctx} from './smoke.mjs';
const NG=+(process.argv[2]||20);let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
ctx.requestAnimationFrame=()=>0;
T.newDynasty('Booth Coach',22);const S=T.S;S.rw.auto=1;
// context = the line came from a template that names a player or school, the series, the race, a record,
// the weather, composure, recruits or the scoreboard (flagged per template in 97c-booth.js)
// a school name with HTML in it: the booth must escape it
S.T[S.u].n='Lou<b>isiana</b> & "Co"';
let cur=null;const AN=new Set();T.on('booth',(g,e)=>{if(cur&&g===cur.g)cur.l.push(e);if(e.a)AN.add(e.ids[e.ids.length-1])});
// season counters reset at a new season: count the analyst ids of the CURRENT season only
T.on('newSeason',()=>AN.clear());
let games=0,lines=0,ctxLines=0,story=0,entries=0,guard=0,rivalGames=0;const allIds=new Set(),kinds={};
const STORY=/series|meetings|straight|in a row|skid|streak|ranked|number \d|watch|award|Crown|record|recruit|stands|rain|snow|pouring|rattled|rolling|confident|settled|Body language|lead|tied|even|possession|control|one score|bragging|Trophy|Bell|Cup|Lantern|Jug|Paddle|Crown|Lamp|Oar|Saw|Spur|Plow|Drum|Saddle|Flag|Rifle|Spike|Timber|Pan|Anchor|Derrick/i;
while(games<NG&&guard++<200){const gm=T.uGame();
  if(!gm){if(S.ph==='off'){console.log('  season over at game',games,'yr',S.yr);while(S.ph==='off'&&guard++<200){if(T.isOffRec()){T.act('rnext');if(S.rw.os.wk>=4)T.act('rnsd');continue}if(S.off.step<T.offSteps().length-1)T.act('next');else T.act('stay')}continue}T.completeRound();continue}
  const g=T.newGame(gm.h,gm.a);S.live=g;cur={g,l:[]};
  // play it out like a user: call a few snaps by hand (re-rendering the screen), then sim the rest
  let n=0;while(!g.over&&n++<40){if(T.UI.half)T.UI.half=0;if(g.pos===S.u)T.act('oc',['ri','ps','pa','ro','pd'][n%5]);else T.act('dc',['bl','rs','cv','bz'][n%4]);
    if(n%10===0){const html=T.views().find(v=>v.name==='gameView')();if(g.booth&&g.booth.l.length){ok(/class="bth/.test(html),'strip renders under the ticker');ok(!/Lou<b>/.test(html),'school name escaped in the strip')}}}
  T.simGame(g);
  const ids=cur.l.flatMap(e=>e.ids);ok(new Set(ids).size===ids.length,`template repeated inside game ${games+1}: ${ids.filter((x,i)=>ids.indexOf(x)!==i).join(',')}`);
  for(const e of cur.l){entries++;ctxLines+=e.x;for(const v of['p','a'])if(e[v]){lines++;if(STORY.test(e[v]))story++}for(const id of e.ids){allIds.add(id);const k=id.replace(/\d+$/,'');kinds[k]=(kinds[k]||0)+1}}
  ok(cur.l.length>=8,'booth spoke at least 8 times in game '+(games+1)+': '+cur.l.length);
  if(S.T[S.u].riv===(g.h===S.u?g.a:g.h)){rivalGames++;ok(cur.l.some(e=>/series|meetings|bragging|have won the last|on the line/.test(e.a)),'rivalry game mentions the series')}
  if(games===0)console.log('  sample:',cur.l.slice(-6).map(e=>(e.p?'[PBP] '+e.p:'')+(e.a?' [AN] '+e.a:'')).join(' || '));
  S.live=null;T.finishUser(g);games++;}
ok(games===NG,'played '+games+' games');
const share=ctxLines/lines;console.log(`  ${games} games, ${entries} exchanges, ${lines} lines, ${(share*100).toFixed(0)}% mention context (${(story/lines*100).toFixed(0)}% story context), ${allIds.size} templates used, rivalry games ${rivalGames}`);
ok(share>=.25,'at least 25% of lines mention context: '+(share*100).toFixed(1)+'%');
// per-season caps: no template used more than its cap this season
const B=S.bth;ok(B&&B.r.length<=40,'ring holds at most 40 ids');for(const id of AN)ok((B.c[id]||0)<=(T.bthX().includes(id)?4:8),'analyst season cap broken for '+id+': '+B.c[id]);
// old live save without a booth: the strip stays empty until the next snap, then fills
{const g=T.newGame(T.uGame()?T.uGame().h:S.u,T.uGame()?T.uGame().a:(S.u+1)%72);delete g.booth;S.live=g;T.upgradeSave(S);ok(T.boothStrip(g)==='','no strip before the first line');S.live=null}
ok(T.bthWho('Jalen Brooks goes deep... caught by Tre Moss for 41!').a==='Jalen Brooks'&&T.bthWho('Jalen Brooks goes deep... caught by Tre Moss for 41!').b==='Tre Moss','name parse');
console.log(fails?'FAILED '+fails:'booth OK');process.exit(fails?1:0);
