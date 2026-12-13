/* ---------- sim sliders (career2): wiring ----------
   Definitions live in 15-program.js (SET0 keys ups/inj/rrv/grw/cpa, SLD, sld(k)). At the Normal setting every wrapper
   below returns straight through without touching the random stream, so results match the game without sliders.
   - Upsets: CPU v CPU games (quickGame) stretch or shrink the rating gap between the two schools for that game.
   - Injuries: fewer (a share of injuries are shrugged off) or more (an extra roll after your games). Sports Science
     (coachBonus('injury')) uses the same filter, so the ability finally does what it says.
   - CPU aggression: the CPU play caller goes for it on 4th down / throws deep more or less often.
   Recruiting rivals: rdiff in 50-recruiting.js. Player growth: growthMult in 35-roster.js. */
{const qg0=quickGame;quickGame=function(gm){const k=sld('ups');if(k===1||hasU(gm))return qg0(gm);
  const h=T(gm.h),a=T(gm.a),sv=[h.off,h.def,a.off,a.def],rh=(h.off+h.def)/2,ra=(a.off+a.def)/2,mid=(rh+ra)/2,dh=(k-1)*(rh-mid),da=(k-1)*(ra-mid);
  h.off+=dh;h.def+=dh;a.off+=da;a.def+=da;try{return qg0(gm)}finally{[h.off,h.def,a.off,a.def]=sv}}}
{const inj0=injure;injure=function(p,src,rep){const m=sld('inj')*(1-Math.min(.6,+coachBonus('injury')||0));if(m<1&&R()>m)return;return inj0(p,src,rep)}}
on('userGameDone',(gm,g)=>{const m=sld('inj');if(m<=1||!S.ros)return;const pl=playedIds(g);
  for(const p of S.ros)if(pl.has(p.i)&&!p.inj&&R()<.008*(m-1)*(OW[p.p]||DW[p.p]?1:0))injure(p,'game',S.prac&&S.prac.rep)});
{const ao0=autoOff;autoOff=function(g){const c=ao0(g),a=sld('cpa');if(!a||g.pos===S.u)return c;
  if(g.down===4&&!g.ot){if(a>0&&(c==='punt'||c==='fg')&&g.dist<=4&&g.ytg<=65&&R()<a*.5)return goCall(g);
    if(a<0&&c!=='punt'&&c!=='fg'&&R()<-a*.6)return g.ytg+17<=50?'fg':'punt';return c}
  if(a>0&&(c==='ps'||c==='ro')&&R()<a*.18)return 'pd';if(a<0&&c==='pd'&&R()<-a*.7)return 'ps';return c}}
// the CPU's 4th-down tries and deep shots per game, for tools/engine-check2.mjs
function cpuStyle(n){let go=0,deep=0,fourth=0,pl=0;const ids=S.T.map(t=>t.id).filter(i=>i!==S.u);
  for(let i=0;i<n;i++){const g=newGame(ids[i%ids.length],ids[(i*7+3)%ids.length]===ids[i%ids.length]?ids[(i+1)%ids.length]:ids[(i*7+3)%ids.length],true);let c=0;
    while(!g.over&&c++<500){const oc=autoOff(g);pl++;if(g.down===4){fourth++;if(oc!=='punt'&&oc!=='fg')go++}if(oc==='pd')deep++;play(g,oc,autoDef(g))}}
  return{go:go/Math.max(1,fourth),deep:deep/Math.max(1,pl)}}
if(typeof document==='undefined')globalThis.__SL={quickGame:gm=>quickGame(gm),cpuStyle,sld};
