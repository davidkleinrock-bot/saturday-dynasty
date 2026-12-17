/* ---------- the booth: two-voice text commentary for the user's games (backlog #5) ----------
   A play-by-play voice calls the snap, an analyst adds colour. Lines come from original templates fed by the
   game's context: the rivalry series (rivalryRec), win streaks, the award watch (S.aw.wl), school records within
   reach (S.rec), composure swings (g.cmp), weather changes (g.wx), official visitors in the stands (visitors()),
   rankings and the scoreboard. Listens on emit('play'); writes g.booth; gdGameView shows boothStrip(g) under the
   ticker. Text is stored raw and escaped with esc() when rendered.
     g.booth  {l:[entry] newest first (8 kept), u:[template ids used this game], n:snaps heard, q,w,c:{id:cmp},
               f:{flags fired this game}, lead}      entry {p,a,ids:[...],x:context?,n:snap}
     S.bth    {y:season, r:[last 40 template ids, any game], c:{id:uses this season}}
   A template is never reused inside a game (the per-game list plus the 40-id ring) and a line can only come back
   a few times a season (BTH_CAP for plain lines, BTH_CAPX for context lines; hard for the analyst, soft for play-by-play calls of real plays). emit('booth',g,entry) after each line. */
const BTH_CAP=8,BTH_CAPX=4,BTH_RING=40;
// who did what, from the engine's play text
function bthWho(tx){const m=/^(?:INTERCEPTED! )?([A-Z][\w'\-]+(?: [A-Z][\w'\-]+)?)(?:'s|\s)/.exec(tx||''),t=/(?:caught by|finds|hits|picked off by|pass (?:deep )?for) ([A-Z][\w'\-]+ [A-Z][\w'\-]+)/.exec(tx||'');
  const a=m&&!/^(INTERCEPTED|Punt|False|Hurry|Halftime|Tied|Final)$/.test(m[1])?m[1]:'',b=t?t[1]:'';return{a:a==='Walk-on'?'':a,b:b==='Walk-on'?'':b}}
function bthStreak(id){const L=[];for(const g of allGames())if(g.hs!=null&&(g.h===id||g.a===id))L.push(winner(g)===id);let n=0;const w=L.length?L[L.length-1]:null;for(let i=L.length-1;i>=0&&L[i]===w;i--)n++;return{w,n}}
// context that does not change during the game (cached per game object, never saved)
const bthCx=new WeakMap();
function bthStory(g){let c=bthCx.get(g);if(c)return c;const u=S.u,op=oth(g,u),tu=T(u),to=T(op);c={u,op,un:tu.n,on:to.n,home:g.h===u};
  try{if(tu.riv===op){const r=rivalryRec(u,op);c.tr=tu.tr||'';if(r&&r.m.length){const me=u===r.a?r.wa:r.wb,them=u===r.a?r.wb:r.wa,s=rvStreak(r);c.rv={me,them,n:me+them,hold:T(s.id).n,sn:s.n,mine:s.id===u}}}}catch(e){}
  try{c.su=bthStreak(u);c.so=bthStreak(op)}catch(e){c.su=c.so={n:0}}
  c.ru=(S.rk&&S.rk[u])||99;c.ro=(S.rk&&S.rk[op])||99;
  try{c.aw=((S.aw&&S.aw.wl)||[]).filter(x=>x.t===u||x.t===op).map(x=>({n:x.n,r:x.r,p:x.p,t:x.t,mine:x.t===u}))}catch(e){c.aw=[]}
  try{if(c.home&&S.ph==='reg'&&S.rw&&typeof visitors==='function'){const v=visitors().slice().sort((a,b)=>b.st-a.st);if(v.length)c.vis={n:v.length,top:v[0].f+' '+v[0].l,st:v[0].st,p:v[0].p}}}catch(e){}
  bthCx.set(g,c);return c}
// your players' season totals plus today, against the school's season record book
const BTH_REC={py:['passing yards',250,'yards'],ry:['rushing yards',120,'yards'],cy:['receiving yards',120,'yards'],pt:['touchdown passes',3,'touchdowns'],sk:['sacks',2,'sacks']};
function bthRecords(g){const R0=(S.rec&&S.rec[S.u])||{},out=[];for(const id in g.ps){const p=S.ros&&S.ros.find(x=>x.i==id);if(!p)continue;const gp=g.ps[id];
  for(const k in BTH_REC){if(!gp[k])continue;const r=R0[k],tot=(p.s&&p.s[k]||0)+gp[k],nm=p.f+' '+p.l;
    if(r&&r.v>0){const d=r.v-tot;if(d<0)out.push({k:'brk'+k,nm,what:BTH_REC[k][0],v:tot,old:r.v,by:r.n,y:r.y});else if(d<=BTH_REC[k][1])out.push({k:'near'+k,nm,what:BTH_REC[k][0],d,unit:BTH_REC[k][2],old:r.v,by:r.n,y:r.y})}
    const mile={ry:100,cy:100,py:300,pt:3,sk:2}[k];if(gp[k]>=mile)out.push({k:'mile'+k+id,nm,what:BTH_REC[k][0],v:gp[k]})}}
  return out}
const bthScore=g=>{const u=S.u,op=oth(g,u),a=g.s[u],b=g.s[op];return a===b?`tied at ${a}`:`${T(a>b?u:op).n} ${Math.max(a,b)}-${Math.min(a,b)}`};
const bthPlural=(n,w)=>n+' '+w+(n===1?'':'s');
const bthOrd=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:n%10<4?n%10:0]||'th');

/* ----- templates: [id, context?, fn(c) -> text or '' when the context is missing] ----- */
const BTH={
  // play-by-play calls by event
  td:[['td1',1,c=>`Touchdown, ${c.of}! ${c.a?c.a+' finishes it.':'They punch it in.'} ${c.score}.`],['td2',1,c=>`${c.a||c.of} into the end zone! ${c.score}.`],['td3',1,c=>c.b?`${c.a} to ${c.b}, touchdown!`:''],['td4',0,()=>`He is in! Six points and the sideline empties to meet him.`],
    ['td5',1,c=>`${c.of} cash it in. ${c.score}.`],['td6',1,c=>c.a?`${c.a} will not be denied. Touchdown.`:''],['td7',0,()=>`Into the paint, and that drive ends the right way.`],['td8',1,c=>`Score! ${c.of} turn the drive into seven.`],['td9',1,c=>c.b?`${c.b} hauls it in for the score!`:''],
    ['td10',0,()=>`Touchdown. The band strikes up and the stands are on their feet.`],['td11',1,c=>`${c.of} find the end zone again. ${c.score}.`],['td12',1,c=>c.y>=20?`${c.y} yards to the house! ${c.of} score.`:''],['td13',0,()=>`That is a touchdown, and it was never really in doubt.`],['td14',1,c=>`Six for ${c.of}. ${c.score}.`]],
  pick6:[['p61',1,c=>`Picked off and taken all the way back! ${c.df} score on defense.`],['p62',1,c=>c.b?`${c.b} jumps the route and he is gone! Pick six.`:''],['p63',0,()=>`Interception, and nobody is catching him. Defensive touchdown!`]],
  int:[['in1',1,c=>c.b?`Intercepted! ${c.b} steps in front of it.`:''],['in2',1,c=>`Turnover! ${c.df} come up with the pick.`],['in3',0,()=>`Picked off. That ball hung up there far too long.`],['in4',1,c=>c.a?`${c.a} forces it, and it is intercepted.`:''],['in5',0,()=>`Interception! The defense takes it away.`],['in6',1,c=>`${c.df} take the ball away through the air.`],['in7',0,()=>`Thrown right to the defender. Turnover.`]],
  fum:[['fu1',1,c=>c.a?`${c.a} puts it on the ground, and ${c.df} recover!`:''],['fu2',0,()=>`Fumble! The ball squirts loose and the defense falls on it.`],['fu3',1,c=>`Ball is out! ${c.df} take over.`],['fu4',0,()=>`Stripped! A pile, and the defense comes up with it.`],['fu5',1,c=>`${c.of} cough it up.`]],
  downs:[['dn1',1,c=>`Stopped short! ${c.df} take it over on downs.`],['dn2',0,()=>`They went for it and came up empty. Turnover on downs.`],['dn3',1,c=>`${c.df} hold! The gamble does not pay off.`],['dn4',0,()=>`Fourth down, and the defense wins the snap.`]],
  fgg:[['fg1',1,c=>`${c.of} take the three points. ${c.score}.`],['fg2',0,()=>`The kick is up, and it is good.`],['fg3',0,()=>`Right down the middle. Three points.`],['fg4',1,c=>`Field goal ${c.of}. ${c.score}.`],['fg5',0,()=>`Plenty of leg on that one. Good.`],['fg6',1,c=>`Three more for ${c.of}.`],['fg7',0,()=>`Split the uprights.`]],
  fgm:[['fm1',0,()=>`The kick is no good!`],['fm2',1,c=>`Wide! ${c.of} come away with nothing.`],['fm3',0,()=>`Off the upright and out. No good.`],['fm4',1,c=>`${c.df} dodge one there. The kick misses.`]],
  saf:[['sf1',1,c=>`Safety! ${c.df} pick up two.`],['sf2',0,()=>`Taken down in the end zone. That is a safety.`]],
  sack:[['sk1',1,c=>c.a?`${c.a} is buried for a loss.`:''],['sk2',1,c=>`${c.df} get home! Sack.`],['sk3',0,()=>`Nowhere to throw, and he goes down.`],['sk4',0,()=>`The pocket collapses. Sacked.`],['sk5',1,c=>`Pressure up the middle, and ${c.df} drop him.`],['sk6',0,()=>`Sack! The quarterback never had a chance.`],['sk7',1,c=>c.y?`Sacked, back ${-c.y}.`:''],['sk8',0,()=>`Brought down from behind.`]],
  big:[['bg1',1,c=>c.a?`${c.a} breaks loose! ${c.y} yards.`:''],['bg2',1,c=>c.b?`${c.b} gets behind them for ${c.y}!`:''],['bg3',0,c=>`Big play! A ${c.y}-yard gain.`],['bg4',1,c=>`${c.of} rip off ${c.y} yards in one snap.`],['bg5',0,()=>`Wide open field, and he takes it a long way.`],['bg6',1,c=>c.a?`Look at ${c.a} go!`:''],
    ['bg7',0,c=>`${c.y} yards on that one. The defense lost him.`],['bg8',1,c=>`Chunk play for ${c.of}.`],['bg9',0,()=>`Explosive play! The crowd comes alive.`],['bg10',1,c=>c.b?`${c.a||'The quarterback'} finds ${c.b} in space.`:''],['bg11',0,c=>`Gone for ${c.y}.`],['bg12',1,c=>`${c.of} flip the field with one throw.`]],
  fd4:[['f41',1,c=>`They go for it on fourth, and ${c.of} get it!`],['f42',0,()=>`Fourth-down gamble, and it pays off. First down.`],['f43',1,c=>c.a?`${c.a} moves the sticks on fourth down!`:''],['f44',0,()=>`Converted! The offense stays on the field.`]],
  stop:[['st1',1,c=>c.a?`${c.a} is met in the backfield.`:''],['st2',0,()=>`Stuffed. No room at all.`],['st3',1,c=>`${c.df} win the line of scrimmage.`],['st4',0,()=>`Big stop on a money down.`],['st5',0,()=>`Nothing doing. Stopped cold.`]],
  gain:[['gn1',1,c=>c.a?`${c.a} picks up ${c.y}.`:''],['gn2',0,c=>`Gain of ${c.y}, and the chains move.`],['gn3',1,c=>c.b?`${c.b} with the grab for ${c.y}.`:''],['gn4',0,()=>`Steady stuff. Moving the chains.`],['gn5',1,c=>`${c.of} keep it moving.`],['gn6',0,()=>`First down. Nicely blocked.`],['gn7',1,c=>c.a?`${c.a} slips a tackle and keeps going.`:''],['gn8',0,c=>`${c.y} yards and a fresh set of downs.`]],
  drop:[['dp1',1,c=>c.b?`${c.b} drops it! That was right in his hands.`:''],['dp2',0,()=>`Dropped. The ball was there.`],['dp3',1,c=>c.b?`Right through the hands of ${c.b}.`:''],['dp4',1,c=>c.a?`${c.a} puts it on the numbers, and it hits the turf.`:'']],
  grab:[['gb1',1,c=>c.b?`What a catch by ${c.b}!`:''],['gb2',1,c=>c.b?`${c.b} goes up and takes it away from him!`:''],['gb3',0,()=>`Spectacular grab in traffic!`],['gb4',1,c=>c.b?`Covered, and ${c.b} catches it anyway.`:'']],
  inc:[['ic1',0,()=>`Incomplete. A step too far.`],['ic2',1,c=>c.b?`Off the fingertips of ${c.b}.`:''],['ic3',0,()=>`Broken up at the last moment.`],['ic4',0,()=>`Thrown away. Live to play another down.`]],
  // story openers and transitions (play-by-play)
  open:[['op1',1,c=>`${c.on} and ${c.un}, and we are under way${c.wxw?`, ${c.wxw}`:''}.`],['op2',1,c=>`Kickoff is in the air, ${c.home?`here at the home of ${c.un}`:`${c.un} on the road at ${c.on}`}.`],['op3',1,c=>`Welcome in. ${c.un} against ${c.on}, and the stands are full.`],['op4',1,c=>`${c.t}°, wind at ${c.wind}, and the ball is in the air.`]],
  qtr:[['q1',1,c=>`Into the ${c.qn} quarter. ${c.score}.`],['q2',1,c=>`Start of the ${c.qn}, ${c.score}.`],['q3',1,c=>`${c.qn} quarter under way. ${c.score}.`],['q4',1,c=>`We turn to the ${c.qn}. ${c.score}.`]],
  half:[['h1',1,c=>`That will do it for the first half. ${c.score}.`],['h2',1,c=>`Halftime here. ${c.score}.`],['h3',1,c=>`The bands take the field. At the break it is ${c.score}.`]],
  late:[['l1',1,c=>`Under five to go and it is ${c.score}. Nobody is sitting down.`],['l2',1,c=>`Crunch time. ${c.score}, with the clock running.`],['l3',1,c=>`One score game, ${c.score}, and this is where seasons turn.`]],
  lead:[['ld1',1,c=>`And ${c.of} have the lead! ${c.score}.`],['ld2',1,c=>`Lead change! ${c.of} in front now.`],['ld3',1,c=>`${c.of} go ahead, ${c.score}.`]],
  // analyst: context lines
  xrv:[['rv1',1,c=>c.rv?`${c.rv.n} meetings in the record book. ${c.un} are ${c.rv.me}-${c.rv.them} in this series.`:''],['rv2',1,c=>c.rv&&c.rv.sn>1?`${c.rv.hold} have won the last ${c.rv.sn}. ${c.rv.mine?'The other side is sick of hearing about it.':'You can feel how badly this sideline wants to end that.'}`:''],
    ['rv3',1,c=>c.tr?`The ${c.tr} is on the line, and both benches know exactly where it sits right now.`:''],['rv4',1,c=>c.rv?`Rivalry week throws the records out. ${c.rv.mine?c.un+' hold the bragging rights':c.on+' hold the bragging rights'} for now.`:''],['rv5',1,c=>c.tr&&c.lead?`${c.lead} have one hand on the ${c.tr}.`:'']],
  xst:[['ss1',1,c=>c.su&&c.su.n>=3?`${c.un} come in having ${c.su.w?'won':'lost'} ${c.su.n} straight.${c.su.w?' Confidence is a real thing.':' They need this one.'}`:''],['ss2',1,c=>c.so&&c.so.n>=3?`${c.on} have ${c.so.w?'won':'dropped'} ${c.so.n} in a row coming in.`:''],
    ['ss3',1,c=>c.su&&c.su.w&&c.su.n>=2?`Win streak on the line for ${c.un}: ${c.su.n} and counting.`:''],['ss4',1,c=>c.so&&c.so.w===false&&c.so.n>=2?`${c.on} are trying to stop a ${c.so.n}-game skid.`:'']],
  xrk:[['rk1',1,c=>c.ru<=25&&c.ro<=25?`Ranked against ranked: number ${c.ru} ${c.un} and number ${c.ro} ${c.on}. Voters are watching.`:''],['rk2',1,c=>c.ru<=25&&c.ro>25?`${c.un} carry the number ${c.ru} next to their name. ${c.on} would love to take it.`:''],['rk3',1,c=>c.ro<=25&&c.ru>25?`${c.on} are ranked ${c.ro}. A win here puts ${c.un} on the map.`:'']],
  xaw:[['aw1',1,c=>c.awp?`${c.awp.n} comes in ${bthOrd(c.awp.r)} on the ${awardName('top')} watch.`:''],['aw2',1,c=>c.awp?`Keep an eye on ${c.awp.n}. That is a ${awardName('top')} candidate${c.awp.mine?' on your sideline':' across the field'}.`:''],['aw3',1,c=>c.awp?`Voters are paying attention to ${c.awp.n} this week.`:'']],
  xaw2:[['aw4',1,c=>c.awa?`That is why ${c.awa} is on the ${awardName('top')} watch list.`:''],['aw5',1,c=>c.awa?`${c.awa} with another play for the highlight reel. The award race just got louder.`:''],['aw6',1,c=>c.awa?`Write that one down for ${c.awa}'s ${awardName('top')} case.`:'']],
  xvis:[['vi1',1,c=>c.vis?`${bthPlural(c.vis.n,'recruit')} on official visits up in the stands, ${c.vis.st}-star ${c.vis.p} ${c.vis.top} among them.`:''],['vi2',1,c=>c.vis?`${c.vis.top} is watching this one from the stands. That play will stick with him.`:''],
    ['vi3',1,c=>c.vis?`You could not script that better with ${c.vis.top} in the building.`:''],['vi4',1,c=>c.vis?`The recruits on the visit are on their feet. ${c.un} could not ask for more.`:'']],
  xwx:[['wx1',1,c=>c.wxn?`${c.wxn} Ball security just became the whole game.`:''],['wx2',1,c=>c.wxn?`${c.wxn} Watch the kickers and the deep balls now.`:''],['wx3',1,c=>c.wxn?`${c.wxn} That changes how both coaches call it.`:'']],
  xcmp:[['cp1',1,c=>c.cmt&&c.cmd<0?`${c.cmt} look rattled. Flags, drops, hurried throws. ${c.cmh?'The crowd smells it.':'They need a simple play to settle in.'}`:''],['cp2',1,c=>c.cmt&&c.cmd<0?`Body language on the ${c.cmt} sideline is not good right now.`:''],
    ['cp3',1,c=>c.cmt&&c.cmd>0?`${c.cmt} are rolling. Everything is a step quicker.`:''],['cp4',1,c=>c.cmt&&c.cmd>0?`That is a confident football team. ${c.cmt} are playing fast and loose.`:''],['cp5',1,c=>c.cmt&&c.cmd===0?`${c.cmt} have settled down. That is good coaching.`:'']],
  xrec:[['rc1',1,c=>c.rec&&c.rec.d!=null?`${c.rec.nm} is ${c.rec.d} ${c.rec.unit} off the school record for ${c.rec.what} in a season, ${c.rec.old} by ${c.rec.by}.`:''],['rc2',1,c=>c.rec&&c.rec.d!=null?`Record watch: ${c.rec.nm} is closing in on ${c.rec.by}'s mark from ${c.rec.y}.`:''],
    ['rc3',1,c=>c.rec&&c.rec.old&&c.rec.d==null?`That does it! ${c.rec.nm} breaks the school season record for ${c.rec.what}. ${c.rec.v} and counting.`:''],['rc4',1,c=>c.rec&&!c.rec.old?`${c.rec.nm} is up to ${c.rec.v} ${c.rec.what} today.`:''],['rc5',1,c=>c.rec&&!c.rec.old?`${c.rec.v} ${c.rec.what} for ${c.rec.nm} already. What a day.`:'']],
  xsc:[['sc1',1,c=>c.diff>=17?`${c.lead} are in complete control. ${c.score}.`:''],['sc2',1,c=>c.diff>0&&c.diff<=8?`One possession separates them. ${c.score}.`:''],['sc3',1,c=>c.diff===0?`Dead even. Neither side can shake the other.`:''],['sc4',1,c=>c.diff>=9&&c.diff<17?`${c.trail} need a stop and a score, in that order.`:''],
    ['sc5',1,c=>c.ry!=null?`${c.un} have ${c.ry} yards on the ground so far.`:''],['sc6',1,c=>c.py!=null?`${c.un} are up to ${c.py} through the air today.`:''],['sc7',1,c=>c.top?`${c.top}`:''],['sc8',1,c=>c.diff>=9?`${c.trail} are running out of time to make this a game.`:'']],
  // analyst: plain colour by event
  ytd:[['yt1',0,()=>`Great design there. They got a hat on a hat and he walked in.`],['yt2',0,()=>`You live with the result when the execution is that clean.`],['yt3',0,()=>`That drive was all about winning first down.`],['yt4',0,()=>`The safety bit on the fake and it was over.`],['yt5',0,()=>`Patience. They took what the defense gave them all the way down.`],['yt6',0,()=>`Red zone offense is about trust, and they trusted it.`],['yt7',0,()=>`The line got movement and the back did the rest.`],['yt8',0,()=>`Momentum is a real thing on a day like this.`],['yt9',0,()=>`Tip your cap. Nobody is covering that.`]],
  yto:[['yo1',0,()=>`Ball security. You cannot give a good team extra chances.`],['yo2',0,()=>`He stared it down the whole way.`],['yo3',0,()=>`Turnovers decide games, and that is a big one.`],['yo4',0,()=>`The defense was due. They had been knocking on the door.`],['yo5',0,()=>`Those are the plays coaches lose sleep over.`],['yo6',0,()=>`Great anticipation by the defender.`]],
  ybig:[['yb1',0,()=>`One missed tackle and the whole field opens up.`],['yb2',0,()=>`That is a coverage bust if I have ever seen one.`],['yb3',0,()=>`Speed kills. Nobody had the angle.`],['yb4',0,()=>`They have been setting that up all day.`],['yb5',0,()=>`You cannot let him get to the second level.`],['yb6',0,()=>`Perfect call against that look.`],['yb7',0,()=>`The play-action froze the linebackers.`]],
  ydef:[['yd1',0,()=>`The front won that rep cleanly.`],['yd2',0,()=>`Get-off on the snap. Beat the tackle before he set.`],['yd3',0,()=>`That is how you get off the field.`],['yd4',0,()=>`Coverage was sticky, so the rush had time.`],['yd5',0,()=>`The defensive coordinator dialled up the right one there.`],['yd6',0,()=>`Big-time effort play.`]],
  ydrop:[['yp1',0,()=>`Concentration. He has to finish that catch.`],['yp2',0,()=>`You cannot drop that one. The quarterback put it right on him.`],['yp3',0,()=>`Hands have been the question with him, and there it is again.`],['yp4',0,()=>`That is the gap between a good receiver and a great one.`]],
  ygrab:[['yg1',0,()=>`That is an elite receiver. Covered, and it did not matter.`],['yg2',0,()=>`Not many guys in this league make that catch.`],['yg3',0,()=>`Great ball skills. The corner played it well and still lost.`],['yg4',0,()=>`When you have a receiver like that, you just give him a chance.`]],
  ykick:[['yk1',0,()=>`Points are points. You take them on the road.`],['yk2',0,()=>`Frustrating to stall out, but you come away with something.`],['yk3',0,()=>`Kickers win and lose games. Ask anybody.`],['yk4',0,()=>`They will want that drive back.`]],
  yfill:[['yf1',0,()=>`Nice, steady football.`],['yf2',0,()=>`They are staying ahead of the chains.`],['yf3',0,()=>`Good tempo. The defense is on its heels.`],['yf4',0,()=>`They keep running at the same spot, and it keeps working.`],['yf5',0,()=>`Small gains add up.`],['yf6',0,()=>`That is winning the little battles.`]]};
const BTH_X=new Set();for(const k in BTH)for(const t of BTH[k])if(t[1])BTH_X.add(t[0]);
const BTH_ID=new Set();for(const k in BTH)for(const t of BTH[k]){if(BTH_ID.has(t[0]))throw new Error('booth id '+t[0]);BTH_ID.add(t[0])}

/* ----- engine ----- */
function bthSeason(){const B=S.bth||(S.bth={y:S.yr,r:[],c:{}});if(B.y!==S.yr){B.y=S.yr;B.c={}}return B}
function bthFill(g){if(!g.booth){const u=S.u;g.booth={l:[],u:[],n:0,q:g.q,w:(g.wx&&g.wx.now)||0,c:{[g.h]:(g.cmp&&g.cmp[g.h])||0,[g.a]:(g.cmp&&g.cmp[g.a])||0},f:{},lead:Math.sign(g.s[u]-g.s[oth(g,u)])}}return g.booth}
// pick an unused template from the pools (in order of preference); '' when none fits
// The season cap is hard for analyst lines; a play-by-play call of a real event (soft) may go over it, least-used
// first, so the booth never falls silent late in the season. Nothing ever repeats inside a game or the ring.
function bthPick(g,pools,c,salt,soft){const b=g.booth,B=bthSeason(),used=new Set(b.u),ring=new Set(B.r),h=gdH(b.n*7+salt,g.h*31+g.a+(S.yr||0)*3);
  for(const k of pools){const P=BTH[k];if(!P)continue;const ok=[],over=[];for(const t of P){if(used.has(t[0])||ring.has(t[0]))continue;const cap=(B.c[t[0]]||0)>=(t[1]?BTH_CAPX:BTH_CAP);if(cap&&!soft)continue;let s='';try{s=t[2](c)||''}catch(e){s=''}if(s)(cap?over:ok).push([t[0],s,B.c[t[0]]||0])}
    if(ok.length)return ok[Math.floor(h*ok.length)];
    if(over.length){over.sort((a,b)=>a[2]-b[2]);return over[0]}}
  return null}
function bthSay(g,pp,ap,c,n){const b=g.booth,B=bthSeason(),e={p:'',a:'',ids:[],x:0,n};
  for(const [pools,v,salt] of [[pp,'p',1],[ap,'a',2]]){if(!pools)continue;const r=bthPick(g,pools,c,salt,v==='p'&&!/^(open|qtr|half|late|lead)$/.test(pools[0]));if(!r)continue;e[v]=r[1];e.ids.push(r[0]);b.u.push(r[0]);B.r.push(r[0]);B.c[r[0]]=(B.c[r[0]]||0)+1;if(BTH_X.has(r[0]))e.x++}
  if(B.r.length>BTH_RING)B.r.splice(0,B.r.length-BTH_RING);
  if(!e.ids.length)return null;b.l.unshift(e);if(b.l.length>8)b.l.length=8;emit('booth',g,e);return e}
const BTH_QN=['','first','second','third','fourth'];
const BTH_WX=['The rain has stopped and the field is drying out.','Rain is starting to come down.','It is pouring now.','Snow is falling on the field.'];
function bthPlay(g,x){if(!S||!hasU(g)||g.quiet)return;const b=bthFill(g),u=S.u,op=oth(g,u),tx=x.tx||'',st=bthStory(g),n=++b.n;
  const w=bthWho(tx),of=T(x.o).n,df=T(x.d).n,diff=Math.abs(g.s[u]-g.s[op]),lead=g.s[u]===g.s[op]?'':T(g.s[u]>g.s[op]?u:op).n,trail=g.s[u]===g.s[op]?'':T(g.s[u]>g.s[op]?op:u).n;
  const c={...st,a:w.a,b:w.b,y:x.y||0,of,df,score:bthScore(g),diff,lead,trail,qn:BTH_QN[Math.min(4,g.q)]||'',t:g.wx?g.wx.t:60,wind:g.wx?g.wx.w+' mph':'calm'};
  c.wxw=g.wx&&g.wx.now?['','rain falling','a downpour','snow in the air'][g.wx.now]:g.wx&&g.wx.t<=35?'a cold one':'';
  // the event
  const P=PL[x.oc];let ev=null;
  if(/takes it back for a TOUCHDOWN/.test(tx))ev='pick6';else if(/TOUCHDOWN/.test(tx))ev='td';else if(/INTERCEPT|picked off/.test(tx))ev='int';else if(/fumbles/.test(tx))ev='fum';
  else if(/Turnover on downs/.test(tx))ev='downs';else if(/Safety/.test(tx))ev='saf';else if(/is GOOD/.test(tx))ev='fgg';else if(/no good/.test(tx)&&x.oc==='fg')ev='fgm';
  else if(/sacked/.test(tx))ev='sack';else if(/brilliant grab/.test(tx))ev='grab';else if(/drops it/.test(tx))ev='drop';else if(P&&(x.y||0)>=20)ev='big';else if(P&&x.down===4&&/First down/.test(tx))ev='fd4';else if(P&&x.down>=3&&x.y!=null&&x.y<=0&&!/incomplete/.test(tx))ev='stop';
  else if(P&&/First down/.test(tx))ev='gain';else if(/incomplete/.test(tx))ev='inc';
  // story triggers, most important first
  const sd=Math.sign(g.s[u]-g.s[op]);let story=null;
  if(n===1&&g.bx[g.h].pl+g.bx[g.a].pl<=3)story='open';
  else if(g.over){}
  else if(b.q!==g.q&&!g.ot){story=b.q===2&&g.q===3?'half':'qtr'}
  if(!story&&g.wx&&(g.wx.now||0)!==b.w){c.wxn=BTH_WX[g.wx.now||0];story='wx'}
  if(!story&&g.cmp)for(const id of[g.h,g.a]){const was=b.c[id],now=g.cmp[id];const d=was>-40&&now<=-40?-1:was<40&&now>=40?1:was<=-40&&now>-22?0:null;if(d!=null&&!b.f['cmp'+id+d]){b.f['cmp'+id+d]=1;c.cmt=T(id).n;c.cmd=d;c.cmh=id!==g.h&&g.cn>=.5;story='cmp';break}}
  if(!story&&(ev==='td'||ev==='fgg'||ev==='pick6'||ev==='saf')&&sd&&b.lead&&sd!==b.lead&&!g.over)story='lead';
  if(!story&&!b.f.late&&g.q===4&&!g.ot&&g.t<=300&&diff<=8&&!g.over){b.f.late=1;story='late'}
  if(!story&&(x.o===u)&&(ev||n%9===0)){for(const r of bthRecords(g))if(!b.f[r.k]){b.f[r.k]=1;c.rec=r;story='rec';break}}
  b.q=g.q;b.w=(g.wx&&g.wx.now)||0;if(g.cmp){b.c[g.h]=g.cmp[g.h];b.c[g.a]=g.cmp[g.a]}if(sd)b.lead=sd;
  // award-watch player in the play
  const awp=x.o===u&&/^(td|big|gain|fd4)$/.test(ev||'')?(st.aw||[]).find(a=>a.mine&&(a.n===w.a||a.n===w.b)):null;if(awp)c.awa=awp.n;c.awp=(st.aw||[])[0]||null;
  try{const bu=g.bx[u];c.ry=bu.ry>=60?bu.ry:null;c.py=bu.py>=120?bu.py:null}catch(e){}
  const big={td:1,pick6:1,int:1,fum:1,downs:1,saf:1,fgm:1,fd4:1},mid={sack:1,big:1,fgg:1,stop:1,grab:1,drop:1};
  const roll=gdH(n*13+5,g.h*7+g.a*3+(S.yr||0));
  if(story==='open'){const pools=['xrv','xrk','xst','xvis','xaw'];return bthSay(g,['open'],pools,c,n)}
  if(story==='half'||story==='qtr'){return bthSay(g,[story],roll<.5?['xaw','xst','xrv','xrk','xsc']:['xsc','xrv','xst','xaw'],c,n)}
  if(story==='wx')return bthSay(g,ev?[ev]:null,['xwx'],c,n);
  if(story==='cmp')return bthSay(g,ev&&(big[ev]||mid[ev])?[ev]:null,['xcmp'],c,n);
  if(story==='lead')return bthSay(g,['lead',ev],['xvis','xrv','xsc','ytd'],c,n);
  if(story==='late')return bthSay(g,['late'],['xrv','xst','xsc'],c,n);
  if(story==='rec')return bthSay(g,ev?[ev]:null,['xrec'],c,n);
  if(!ev)return null;
  const colour=ev==='td'||ev==='pick6'?'ytd':ev==='int'||ev==='fum'||ev==='downs'?'yto':ev==='big'||ev==='fd4'?'ybig':ev==='sack'||ev==='stop'||ev==='saf'?'ydef':ev==='grab'?'ygrab':ev==='drop'?'ydrop':ev==='fgg'||ev==='fgm'?'ykick':'yfill';
  const xs=[];if(c.awa)xs.push('xaw2');if(c.vis&&(ev==='td'||ev==='big')&&x.o===u)xs.push('xvis');if(c.tr&&(ev==='td'||ev==='int'||ev==='fum'))xs.push('xrv');xs.push('xsc');
  if(typeof wxBooth==='function'&&wxBooth(c,xs,ev,g,x)&&!big[ev])return bthSay(g,[ev],xs,c,n); // weather plays (97c2-nightwx.js)
  if(big[ev])return bthSay(g,[ev],roll<.6?[...xs,colour]:[colour,...xs],c,n);
  if(mid[ev]){if(roll<.55)return bthSay(g,[ev],roll<.3?[...xs,colour]:[colour],c,n);return null}
  if(roll<.09)return bthSay(g,[ev],roll<.05?xs:null,c,n);
  return null}
on('play',(g,x)=>{try{bthPlay(g,x)}catch(e){if(typeof console!=='undefined')console.error('booth',e)}});
on('newSeason',()=>{if(S.bth){S.bth.y=S.yr;S.bth.c={}}});
// The strip under the ticker: the newest exchange, fresh when it came from the last snap.
function boothStrip(g){const b=g&&g.booth;if(!b||!b.l.length)return '';const e=b.l[0],fresh=e.n===b.n;
  return `<div class="bth ${fresh?'new':''}" aria-live="polite">${e.p?`<div class="bthl"><i>Play-by-play</i><span>${esc(e.p)}</span></div>`:''}${e.a?`<div class="bthl an"><i>Analyst</i><span>${esc(e.a)}</span></div>`:''}</div>`}
onUpgrade(S=>{S.bth??={y:S.yr,r:[],c:{}};S.bth.r??=[];S.bth.c??={};if(S.live&&S.live.bx&&S.live.s&&S.live.booth&&!Array.isArray(S.live.booth.u))S.live.booth=null});
