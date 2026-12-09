/* ---------- weeks & postseason ---------- */
function mergeStats(g){for(const id in g.ps){const p=S.ros.find(x=>x.i==id);if(!p)continue;for(const k in g.ps[id])p.s[k]=(p.s[k]||0)+g.ps[id][k]}for(const p of S.ros)p.gp=(p.gp||0)+1}
function finishUser(g){const gm=uGame();if(!gm){S.live=null;return}gm.hs=g.s[gm.h];gm.as=g.s[gm.a];gm.ot=g.ot?1:0;mergeStats(g);
  const won=winner(gm)===S.u,op=oth(gm,S.u),us=g.s[S.u],them=g.s[op];const lab=gLabel(gm);
  let pts=won?10+(S.rk[op]<=25?6:0)+(gm.rv?8:0)+(S.ph==='po3'?40:S.ph[0]==='p'&&!gm.n?20:gm.n?15:S.ph==='ccg'?25:0):2;S.pts+=pts;
  if(gm.rv){if(won)S.coach.rw++;else S.coach.rl++;news(`${won?tn(S.u)+' keep':tn(op)+' take'} the ${esc(T(S.u).tr)}.`)}
  const vis=S.pool.filter(p=>p.vs);for(const p of vis){p.vs=0;const g2=(won?rf(30,45):rf(8,15))*rMult(p)*(gm.rv?1.25:1);p.ui+=g2}
  if(vis.length)news(`${vis.length} recruit${vis.length>1?'s':''} on campus saw a ${won?'win. Big boost to interest':'loss. Interest barely moved'}.`);
  S.lastRes={won,us,them,op,lab,ot:gm.ot,rk:S.rk[op],pts};news(`${won?'Win':'Loss'}: ${tn(S.u)} ${us}, ${rkTag(op)}${tn(op)} ${them}${gm.ot?' (OT)':''}. ${lab}.`);
  emit('userGameEnd',gm,g);S.live=null;completeRound()}
function completeRound(){
  for(const gm of roundGames())if(gm.hs==null)quickGame(gm);
  emit('roundPlayed',roundGames());
  for(const gm of roundGames()){const w=winner(gm),l=loser(gm);if(!hasU(gm)&&S.rk[l]<=10&&S.rk[w]>S.rk[l]+6)news(`Upset: ${rkTag(w)}${tn(w)} beat #${S.rk[l]} ${tn(l)} ${Math.max(gm.hs,gm.as)}-${Math.min(gm.hs,gm.as)}.`)}
  if(S.ph!=='po3')recruitWeek();
  for(const p of S.pool)p.vs=0;
  S.mod={off:0,def:0};S.wkey++;S.ev=null;
  rankAll();emit('ranked');
  advancePhase(); /* phase transitions live in 26-postseason.js */
  emit('roundReady');
}

