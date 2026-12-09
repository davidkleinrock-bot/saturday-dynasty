/* ---------- weeks & postseason ---------- */
function mergeStats(g){for(const id in g.ps){const p=S.ros.find(x=>x.i==id);if(!p)continue;for(const k in g.ps[id])p.s[k]=(p.s[k]||0)+g.ps[id][k]}const pl=playedIds(g);for(const p of S.ros)if(pl.has(p.i))p.gp=(p.gp||0)+1}
function finishUser(g){const gm=uGame();if(!gm){S.live=null;return}gm.hs=g.s[gm.h];gm.as=g.s[gm.a];gm.ot=g.ot?1:0;mergeStats(g);
  const won=winner(gm)===S.u,op=oth(gm,S.u),us=g.s[S.u],them=g.s[op];const lab=gLabel(gm);
  let pts=won?10+(S.rk[op]<=25?6:0)+(gm.rv?8:0)+(S.ph==='po3'?40:S.ph[0]==='p'&&!gm.n?20:gm.n?15:S.ph==='ccg'?25:0):2;S.pts+=pts;
  if(gm.rv){if(won)S.coach.rw++;else S.coach.rl++;news(`${won?tn(S.u)+' keep':tn(op)+' take'} the ${esc(T(S.u).tr)}.`)}
  const vis=S.pool.filter(p=>p.vs);for(const p of vis){p.vs=0;const g2=(won?rf(30,45):rf(8,15))*rMult(p)*(gm.rv?1.25:1);p.ui+=g2}
  if(vis.length)news(`${vis.length} recruit${vis.length>1?'s':''} on campus saw a ${won?'win. Big boost to interest':'loss. Interest barely moved'}.`);
  S.lastRes={won,us,them,op,lab,ot:gm.ot,rk:S.rk[op],pts};news(`${won?'Win':'Loss'}: ${tn(S.u)} ${us}, ${rkTag(op)}${tn(op)} ${them}${gm.ot?' (OT)':''}. ${lab}.`);
  emit('userGameDone',gm,g,won);
  S.live=null;completeRound()}
function completeRound(){
  for(const gm of roundGames())if(gm.hs==null)quickGame(gm);
  for(const gm of roundGames()){const w=winner(gm),l=loser(gm);if(!hasU(gm)&&S.rk[l]<=10&&S.rk[w]>S.rk[l]+6)news(`Upset: ${rkTag(w)}${tn(w)} beat #${S.rk[l]} ${tn(l)} ${Math.max(gm.hs,gm.as)}-${Math.min(gm.hs,gm.as)}.`)}
  emit('roundDone',S.ph,S.wk);
  if(S.ph!=='po3')recruitWeek();
  for(const p of S.pool)p.vs=0;
  S.mod={off:0,def:0};S.wkey++;S.ev=null;
  rankAll();
  if(S.ph==='reg'){S.wk++;if(S.wk<12)newEvent();if(S.wk>=12){S.ph='ccg';S.ccg=[0,1,2,3].map(c=>{const st=standings(c);return{h:st[0],a:st[1],hs:null,as:null,c:false,cf:c}});if(S.ccg.some(hasU))news(`${tn(S.u)} are headed to the ${CONF[T(S.u).cf]} championship game.`)}}
  else if(S.ph==='ccg'){const ch=S.ccg.map(winner);S.cch=ch;ch.forEach((id,c)=>news(`${tm(id)} win the ${CONF[c]} title.`));
    const rest=S.T.map(t=>t.id).filter(id=>!ch.includes(id)).sort((a,b)=>S.rk[a]-S.rk[b]).slice(0,4);const eight=[...ch,...rest].sort((a,b)=>S.rk[a]-S.rk[b]);S.seed=eight;
    S.po[0]=[[0,7],[3,4],[1,6],[2,5]].map(([x,y])=>({h:eight[x],a:eight[y],hs:null,as:null,c:false}));
    S.bowl=null;const rc=recs();if(!eight.includes(S.u)){news(eight.includes(S.u)?'':`Playoff field set. ${tn(S.u)} miss the eight-team field.`);
      if(rc[S.u].w>=6){const cand=S.T.map(t=>t.id).filter(id=>id!==S.u&&!eight.includes(id)&&rc[id].w>=6).sort((a,b)=>Math.abs(S.rk[a]-S.rk[S.u])-Math.abs(S.rk[b]-S.rk[S.u]));
        if(cand.length){const op=cand[0],n=BOWLS[(S.yr+S.u)%BOWLS.length];S.bowl=S.rk[op]<S.rk[S.u]?{h:op,a:S.u,hs:null,as:null,c:false,n}:{h:S.u,a:op,hs:null,as:null,c:false,n};news(`${tn(S.u)} accept a bid to the ${n} against ${tn(op)}.`)}}}
    else news(`${tn(S.u)} are in the playoff as the #${eight.indexOf(S.u)+1} seed!`);
    S.ph='po1'}
  else if(S.ph==='po1'){const w=S.po[0].map(winner);S.po[1]=[[0,1],[2,3]].map(([x,y])=>({h:w[x],a:w[y],hs:null,as:null,c:false}));S.ph='po2'}
  else if(S.ph==='po2'){const w=S.po[1].map(winner);S.po[2]=[{h:w[0],a:w[1],hs:null,as:null,c:false}];S.ph='po3'}
  else if(S.ph==='po3'){endSeason()}
}

