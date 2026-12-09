/* ---------- weekly practice plan, recovery and in-season growth ----------
   One plan per position group (S.pl.pr): Full = most growth and a chance to start hot, no wear recovery, more injury risk;
   Limited = some of each; No practice = strong recovery, no growth, may start cold. A single player can take the week off (p.wo). */
/* Preview for a group under a plan: [avg game injury risk % of the starters, wear recovery, practice XP, avg wear, hot %, cold %]. */
function plPreview(gi,plan){const st=PL_GRP[gi][1].flatMap(p=>plActive(p).slice(0,START[p]));const n=Math.max(1,st.length);
  return{risk:st.reduce((s,x)=>s+plRisk(x,plan),0)/n*100,rec:PL_REC[plan],xp:PL_PXP[plan],wear:Math.round(st.reduce((s,x)=>s+plWear(x),0)/n),hot:[30,8,0][plan],cold:[0,8,30][plan]}}
/* Runs once per round after the games: practice growth and knocks, wear recovery, injuries heal, week-off flags clear. */
function plWeek(games){const had=(games||[]).some(hasU),back=[];
  for(const pos of POS){const act=plActive(pos),deep=START[pos]+PL_BK[pos];
    for(const x of S.ros){if(x.p!==pos)continue;const plan=plPlan(pos),hurt=(x.inj|0)>0;
      if(!hurt&&!x.wo){plXp(x,PL_PXP[plan]*(act.indexOf(x)<deep?1:.6));
        if(plan<2&&act.indexOf(x)<deep&&R()<[.004,.0015][plan]*(1+plWear(x)/50)&&pos!=='K'&&pos!=='P')plInjure(x,0)}
      x.wr=cl(plWear(x)-(hurt?15:x.wo?25:PL_REC[plan])-(had?0:10),0,100);
      if(hurt&&x.inj<20){x.inj--;if(!x.inj)back.push(x)}x.wo=0}}
  if(back.length)news(`Back from injury: ${back.map(x=>x.p+' '+esc(plNm(x))).join(', ')}.`);
  calcUR()}
on('roundPlayed',games=>{if(S.ph!=='off')plWeek(games)});
function plSetPlan(gi,v){const st=plSt();v=cl(v|0,0,2);if(gi<0)st.pr=PL_GRP.map(()=>v);else if(gi<PL_GRP.length)st.pr[gi]=v}
Object.assign(TEST,{plPreview,plWeek,plSetPlan});
