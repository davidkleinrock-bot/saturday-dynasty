/* ---------- weekly events ---------- */
function newEvent(){S.ev=null;const gm=uGame();if(!gm)return;const op=oth(gm,S.u);
  if(gm.rv){S.ev={k:'rival',op,tx:`Rivalry week. ${tm(op)} are coming for the ${esc(T(S.u).tr)}.`,o:['Fire up the locker room','Treat it like any other week']};return}
  if(R()>.5)return;const k=pick(['injury','identity','media','booster','frosh','fatigue']);
  const st=S.ros.filter(x=>!['K','P','OL'].includes(x.p)).sort((a,b)=>b.o-a.o).slice(0,12),pl=pick(st),fr=pick(S.ros.filter(x=>x.y===1).sort((a,b)=>b.pt-a.pt).slice(0,5));
  if((k==='frosh'&&!fr)||!pl)return;
  const E={injury:{pid:pl.i,tx:`${pl.p} ${esc(pl.f+' '+pl.l)} is banged up after practice.`,o:['Rest him this week','Play through it','Full treatment (15 program points)']},
    identity:{tx:'The staff wants a team identity for the next three weeks.',o:['Ground and pound','Air it out','Defense wins games']},
    media:{tx:'The media is swarming before kickoff.',o:['Talk up the program','Keep it boring']},
    booster:{tx:'A big booster wants you to speak at his dinner this week.',o:['Go to the dinner (10 recruiting hours)','Skip it']},
    frosh:{pid:fr&&fr.i,tx:fr?`Freshman ${fr.p} ${esc(fr.f+' '+fr.l)} is lighting up practice.`:'',o:['Give him first-team reps','Stick with the depth chart']},
    fatigue:{tx:'Your defense looks gassed after a long week.',o:['Lighter practice','Full pads anyway']}};
  S.ev={k,...E[k]}}
function resolveEvent(c){const ev=S.ev;if(!ev)return'';const P=()=>S.ros.find(x=>x.i===ev.pid);let r='';
  if(ev.k==='rival'){if(c===0){if(R()<.75){S.mod.off+=2;S.mod.def+=2;r='The locker room is fired up. Your team gets a boost this game.'}else{S.mod.off-=1;r='They came out too hyped. Expect some early mistakes.'}}else r='Business as usual.'}
  if(ev.k==='injury'){const p=P();if(c===0){if(p&&OW[p.p])S.mod.off-=2;else S.mod.def-=2;r=`He sits this one out. Your ${p&&OW[p.p]?'offense':'defense'} takes a small hit this week.`}
    else if(c===1){if(R()<.3&&p){p.o=Math.max(38,p.o-3);p.pt=Math.max(p.o,p.pt-3);calcUR();r=`He aggravated it. ${esc(p.f+' '+p.l)} drops to ${p.o} overall.`}else r='He gutted it out with no setback.'}
    else{if(S.pts<15)return'Not enough program points.';S.pts-=15;r='Treatment worked. He is good to go.'}}
  if(ev.k==='identity'){S.idn={k:['run','pass','def'][c],until:S.wk+3};r=['Running plays get a boost for three weeks.','Passing plays get a boost for three weeks.','Your defense gets a boost for three weeks.'][c]}
  if(ev.k==='media'){if(c===0){let n=0;for(const p of S.pool)if(p.b&&p.cm==null){p.ui+=th(p)*.05;n++}if(R()<.3){S.mod.def-=1;r=`Recruits loved it (+5% on ${n} board targets), but the other side pinned your quotes on their wall.`}else r=`Recruits loved it. +5% interest on ${n} board targets.`}else r='Nothing to see here.'}
  if(ev.k==='booster'){if(c===0){if(S.hrs<10)return'Not enough recruiting hours.';S.hrs-=10;S.pts+=20;r='The booster was thrilled. +20 program points.'}else r='He grumbled, but moved on.'}
  if(ev.k==='frosh'){const p=P();if(c===0&&p){p.o=Math.min(p.pt,p.o+3);S.mod.off-=1;calcUR();r=`${esc(p.f+' '+p.l)} jumps to ${p.o}. A few growing pains this week.`}else r='Depth chart stays put.'}
  if(ev.k==='fatigue'){if(c===0){S.mod.def+=1;r='Fresh legs. Defense gets a small boost this week.'}else{S.mod.def-=1;for(const p of starters('DL'))p.o=Math.min(p.pt,p.o+1);calcUR();r='Tired this week, but your defensive line got a little better.'}}
  S.ev=null;return r}
const UPG={fac:{n:'Facilities',h:'Raises your facilities grade for pitches and visits',max:5},str:{n:'Strength staff',h:'Players develop faster each offseason',max:4},rec:{n:'Recruiting staff',h:'+8% recruiting hours every week',max:4}};
const upLvl=k=>k==='fac'?T(S.u).fac:S.up[k];
const upCost=k=>k==='fac'?60*T(S.u).fac:50*(S.up[k]+1);

