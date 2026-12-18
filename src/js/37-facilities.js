/* ---------- boosters & facilities (gameday-legacy) ----------
   NOTE: 37b-fund.js merges the booster fund into the one program fund (S.pts): bstEarn and facBuy are replaced there,
   and S.bst.v stays 0 (any balance is moved into S.pts on load). The text below describes the original layer.
   A booster fund, separate from the program budget (S.pts), filled by results: wins, ranked wins, rivalry wins,
   the final ranking, bowls, titles and the playoff. It buys five facility lines, four levels each:
     wr Weight room          player growth (coachBonus('growth'): practice, game and offseason gains)
     tr Training & nutrition fewer injuries (practice and games) and faster weekly wear recovery (35-roster.js)
     ip Indoor practice      more practice XP (35-roster.js prepWeek)
     rl Recruiting lounge    official visits land harder (coachBonus('visit'))
     st Stadium              home edge and crowd noise at home, attendance, Game-day crowd grade
   Every level also lifts the Facilities grade a little (gradeMods.fac), on top of t.fac from the program budget.
   State: S.bst {v:balance, lv:{wr,tr,ip,rl,st}, ys:{y,n} this season's income, log:[{y,tx,n}] newest first (14 kept)}
   Also here, shared by the gameday-legacy features: GLE, a list of extra game-day edges for the user's games
   (rivalry week, night games, the stadium), added through one gameEdge wrapper; and the crowd-noise wrapper.
   Public API: facLv(k), facInj(), facRec(), facPx(), facCost(k), facBuy(k), bstEarn(n,tx), bstAttend(id,gm), FAC. */
const FAC=[
  {k:'wr',n:'Weight room',h:'Player growth',fx:L=>`+${L*4}% player growth in practice, games and the offseason`},
  {k:'tr',n:'Training & nutrition',h:'Fewer injuries, faster recovery',fx:L=>`${L*8}% fewer injuries · wear recovers ${L*4} points faster a week`},
  {k:'ip',n:'Indoor practice',h:'Practice XP',fx:L=>`+${L*8}% practice XP every week, rain or shine`},
  {k:'rl',n:'Recruiting lounge',h:'Official visits',fx:L=>`+${L*6}% interest from every official visit`},
  {k:'st',n:'Stadium',h:'Home edge and crowd',fx:L=>`+${(L*.3).toFixed(1)} rating on every home snap · crowd noise +${L*4}%`}];
const FAC_MAX=4,FAC_COST=[40,75,120,175];
const facLv=k=>S&&S.bst&&S.bst.lv?(S.bst.lv[k]|0):0;
const facCost=k=>{const l=facLv(k);return l>=FAC_MAX?0:FAC_COST[l]};
function facInj(){return 1-.08*facLv('tr')}
function facRec(){return .04*facLv('tr')}
function facPx(){return 1+.08*facLv('ip')}
function bstEarn(n,tx){if(!S||!S.bst||!(n>0))return 0;n=Math.round(n);const B=S.bst;B.v+=n;if(!B.ys||B.ys.y!==S.yr)B.ys={y:S.yr,n:0};B.ys.n+=n;
  const top=B.log.find(e=>e.y===S.yr&&e.tx===tx&&e.n>0);if(top)top.n+=n;else{B.log.unshift({y:S.yr,tx:String(tx),n});if(B.log.length>14)B.log.length=14}return n}
function facBuy(k){const f=FAC.find(x=>x.k===k);if(!f||!S.bst)return false;const l=facLv(k),c=facCost(k);if(l>=FAC_MAX||S.bst.v<c)return false;
  S.bst.v-=c;S.bst.lv[k]=l+1;S.bst.log.unshift({y:S.yr,tx:f.n+' to level '+(l+1),n:-c});if(S.bst.log.length>14)S.bst.log.length=14;
  news(`Boosters fund a ${f.n.toLowerCase()} upgrade at ${tn(S.u)} (level ${l+1}).`);return true}
// Seats and the share filled: capacity grows with prestige and the stadium line.
function bstAttend(id,gm){const t=T(id),cap=Math.round((38000+t.pr*700+(id===S.u?facLv('st')*3500:0))/100)*100;
  let f=.7+t.pr/420+(gm&&gm.rv?.1:0)+(gm&&gm.ko===2?.05:0)+((S.rk[id]||99)<=25?.06:0)+(gm&&(S.rk[oth(gm,id)]||99)<=25?.05:0)+(id===S.u?facLv('st')*.02:0);
  f=Math.min(1,f);return{cap,n:Math.round(cap*f/10)*10,sell:f>=1}}

/* ----- effects ----- */
const coachBonusF=coachBonus; // after 16-staff's wrapper: head coach + staff + facilities
coachBonus=function(k){let v=coachBonusF(k);if(!S||!S.bst)return v;
  if(k==='growth')v+=.04*facLv('wr');
  else if(k==='visit'){v+=.06*facLv('rl');try{const gm=roundGames().find(hasU);if(gm&&gm.h===S.u&&gm.ko===2&&S.ph==='reg')v+=NIGHT_VIS}catch(e){}}
  return v};
const NIGHT_VIS=.2,NIGHT_EDGE=1,RW_EDGE=1; // night-game visit bonus; home edge under the lights and rivalry-week focus (rating points)
// Extra game-day edges, each f(g,o,d,oc) -> rating points for the offence o (negative helps the defence).
const GLE=[];
const gameEdgeF=gameEdge;
gameEdge=function(g,o,d,oc){let e=gameEdgeF(g,o,d,oc);if(!S||!hasU(g))return e;for(const f of GLE){try{e+=(+f(g,o,d,oc)||0)/10}catch(x){}}return e};
GLE.push((g,o)=>g.h===S.u&&g.cn>0&&facLv('st')?(o===S.u?1:-1)*.3*facLv('st'):0);   // stadium
GLE.push((g,o)=>g.ko===2&&g.tier===2&&g.cn>0?(o===g.h?1:-1)*NIGHT_EDGE:0);         // under the lights: the home side
GLE.push((g,o)=>(g.rv||T(g.h).riv===g.a)?(o===S.u?1:-1)*RW_EDGE:0);               // rivalry week focus
// Crowd noise: louder for a rivalry game and in a bigger stadium (the user's games only, so league results hold).
const gdNoiseF=gdNoise;
gdNoise=function(gm,h,tier,ko){const v=gdNoiseF(gm,h,tier,ko);if(!v||!S||!gm||!hasU(gm))return v;return +Math.min(1,v+(gm.rv?.08:0)+(h===S.u?.04*facLv('st'):0)).toFixed(2)};
(gradeMods.fac||(gradeMods.fac=[])).push(id=>S&&S.bst&&id===S.u?Math.min(12,.6*Object.values(S.bst.lv).reduce((a,b)=>a+b,0)):0);
(gradeMods.atm||(gradeMods.atm=[])).push(id=>S&&S.bst&&id===S.u?2*facLv('st'):0);

/* ----- income ----- */
on('userGameDone',(gm,g,won)=>{if(!S.bst||!won)return;const op=oth(gm,S.u);let n=4;if((S.rk[op]||99)<=25)n+=3;if(gm.rv)n+=5;if(isPost())n+=6;bstEarn(n,gm.rv?'Rivalry win':'Wins')});
on('endSeason',o=>{if(!S.bst)return;const rk=o.rk||99;
  if(rk<=10)bstEarn(20,'Top-10 finish');else if(rk<=25)bstEarn(10,'Ranked finish');
  if(o.cc)bstEarn(25,'Conference title');if((S.seed||[]).includes(S.u))bstEarn(15,'Playoff trip');if(o.champ===S.u)bstEarn(50,'National title');
  const ub=uBowl();if(ub&&ub.hs!=null&&winner(ub)===S.u)bstEarn(12,'Bowl win')});
// Old saves: boosters pledge part of what the program has already won (capped), so the page has something to spend.
function bstSeed(s){let n=0;for(const h of s.hist||[]){if(h.id!=null&&h.id!==s.u)continue;n+=(h.w||0)*4+((h.rk||99)<=10?20:(h.rk||99)<=25?10:0)+(h.cc?25:0)+(/National champions/.test(h.post||'')?65:/Playoff|Lost in the/.test(h.post||'')?15:0)+(/^Won the /.test(h.post||'')?12:0)}
  return Math.min(250,Math.round(n*.4/5)*5)}
onUpgrade(s=>{if(s.bst){s.bst.lv??={};for(const f of FAC)s.bst.lv[f.k]??=0;s.bst.log??=[];s.bst.v??=0;return}
  const v=bstSeed(s);s.bst={v,lv:{wr:0,tr:0,ip:0,rl:0,st:0},ys:{y:s.yr,n:0},log:v?[{y:s.yr,tx:'Booster pledges for past success',n:v}]:[]}});
