/* Team tab: roster, depth chart and practice (the last two are drawn in 60-view-players.js). */
function rosterView(){const tv=['ros','dep','prac'].includes(UI.tv)?UI.tv:'ros',segs=`<div class="seg">${[['ros','Roster'],['dep','Depth'],['prac','Practice']].map(([k,n])=>`<button class="${tv===k?'on':''}" data-a="tv" data-v="${k}">${n}</button>`).join('')}</div>`;
  if(tv==='dep')return segs+plDepthView();if(tv==='prac')return segs+plPracView();
  const r=S.ur,f=UI.rpos||'ST',list=f==='ST'?POS.flatMap(p=>starters(p)):plOrder(f),out=S.ros.filter(x=>x.inj>0).length;
  return `${segs}<div class="card"><div class="gauges">${gauge(r.off,'Offense')}${gauge(r.def,'Defense')}${gauge(ovr(S.u),'Overall')}</div><div class="grades">${[['QB',['QB']],['RB',['RB']],['WR/TE',['WR','TE']],['OL',['OL']],['DL',['DL']],['LB',['LB']],['DB',['CB','S']],['K/P',['K','P']]].map(([n,ps])=>{const v=avgO(ps.flatMap(starters)),g=grade(v+8);return `<div><b class="${g[0]==='A'?'Gd':g[0]==='B'?'W':g[0]==='D'?'L':''}">${g}</b><span>${n}</span></div>`}).join('')}</div></div>
  <div class="chips" style="margin-top:14px">${['ST',...POS].map(p=>`<button class="chip ${f===p?'on':''}" data-a="rpos" data-v="${p}">${p==='ST'?'Starters':p}</button>`).join('')}</div>
  <div class="thd"><span style="width:44px">Ovr</span><span class="grow">Player</span><span>Wear</span><span style="width:32px;text-align:center">Pot</span></div>
  <div class="list">${list.map(x=>plRow(x,f!=='ST')).join('')}</div>
  <p class="mu sm" style="margin-top:10px;text-align:center">${S.ros.length} of ${PL_MAX} players${out?' · '+out+' injured':''}. Tap a player for his card.</p>`}
