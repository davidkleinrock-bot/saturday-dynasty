/* ---------- the booth: two-voice text commentary ----------
   Two original announcers: Cal Fenwick (play-by-play) and Dee Marsh (analyst). Fenwick calls every shown snap;
   Marsh adds context when there is some: rivalry series, award race, school records, streaks, players' season and
   game stats, down and distance, weather, crowd, composure, the clock, timeouts, recruits in the stands.
   Listens to on('play'|'timeout'|'halftime'|'bigMoment'|'gameEnd'); nothing runs while g.sim (sim loops) or in quiet games.
   Memory: g.bth {u:[last 40 template ids], h:[text hashes this game], cap:{key:n}, cur:[[who,text],...], wx, lead}
   (no line is ever repeated inside a game, no template within 40 lines), S.bth {yr, c:{id:uses this season}}
   (templates used a lot this season are picked less). Text is stored raw and escaped when shown. */
const BTH=[['Cal Fenwick','CF'],['Dee Marsh','DM']];
const bthLast=n=>String(n||'').split(' ').pop();
const bthHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h};
function bthMem(g){if(!g.bth||!g.bth.h)g.bth={u:[],h:[],cap:{},cur:null,wx:g.wx?g.wx.now:0,lead:0};return g.bth}
function bthSeason(){if(!S.bth||S.bth.yr!==S.yr)S.bth={yr:S.yr,c:{}};return S.bth}
// pick one line from candidates [{id,t,w,cap}] that is new for this game; weight drops with season use
function bthPick(g,cands){const m=bthMem(g),sz=bthSeason(),ok=[];
  for(const c of cands){if(!c||!c.t)continue;if(!c.nr&&m.u.includes(c.id))continue;if(c.cap&&(m.cap[c.cap]||0)>=(c.cn||1))continue;const h=bthHash(c.t);if(m.h.includes(h))continue;ok.push([c,h,(c.w||1)/(1+(sz.c[c.id]||0)*.6)])}
  if(!ok.length)return null;let x=R()*ok.reduce((s,o)=>s+o[2],0),ch=ok[0];for(const o of ok){x-=o[2];if(x<=0){ch=o;break}}
  const[c,h]=ch;if(!c.nr){m.u.push(c.id);if(m.u.length>40)m.u.shift()}m.h.push(h);if(m.h.length>400)m.h.shift();if(c.cap)m.cap[c.cap]=(m.cap[c.cap]||0)+1;sz.c[c.id]=(sz.c[c.id]||0)+1;return c.t}
// event lines carry the moment's numbers, so they only have to be new as text (not as a template)
const bthE=(id,arr)=>arr.map((t,i)=>t?{id:id+i,t,nr:1}:null);
const bthV=(g,id,arr,ctx,w,cap,cn)=>arr.map((f,i)=>{const t=typeof f==='function'?f(ctx):f;return t?{id:id+i,t,w,cap,cn}:null});
// pull the names out of the engine's play text
function bthNames(tx){const m=/^(.+?) (?:runs|breaks free|is stopped|is dropped|fumbles|hits|finds|goes deep|is sacked|is picked off|takes a knee|spikes)/.exec(tx)||/^(?:INTERCEPTED! )?(.+?)'s pass/.exec(tx);
  const r=/(?:hits|finds|caught by|for) ([A-Z][\w'.-]+(?: [A-Z][\w'.-]+)?)(?: for| wide|\.| falls|!)/.exec(tx),db=/picked off by ([A-Z][\w'.-]+ [A-Z][\w'.-]+)/.exec(tx);
  return{a:m?m[1].replace(/^INTERCEPTED! /,''):'',r:r?r[1]:'',db:db?db[1]:''}}
const bthDn=(d,ytg,dist)=>`${['First','Second','Third','Fourth'][d-1]||'Fourth'} and ${ytg<=dist?'goal':dist}`;
// the user's players this season (+ today) for stat and record lines
function bthPlayer(g,name){if(!name||!S.ros)return null;const p=S.ros.find(x=>x.f+' '+x.l===name);if(!p)return null;const t=g.ps[p.i]||{},s=p.s||{},v=k=>(s[k]||0)+(t[k]||0);return{p,v,t}}
function bthStreak(id){let n=0,w=null;try{for(let k=Math.min(S.wk,S.sch.length)-1;k>=0;k--){const gm=(S.sch[k]||[]).find(x=>(x.h===id||x.a===id)&&x.hs!=null);if(!gm)continue;const won=winner(gm)===id;if(w===null)w=won;if(won!==w)break;n++}}catch(e){}return{n,w}}
function bthCtx(g,d){const u=S.u,o=d.o,df=d.d,ab=id=>T(id).ab,nm=bthNames(d.tx||''),L=g.s[u]-g.s[oth(g,u)];
  return{g,d,u,o,df,ab,A:ab(o),D:ab(df),N:T(o).n,a:bthLast(nm.a),r:bthLast(nm.r),db:bthLast(nm.db),full:nm,y:d.y||0,dn:bthDn(d.down,d.ytg,d.dist||10),dist:d.dist||10,down:d.down,ytg:d.ytg,
    so:g.s[o],sd:g.s[df],L,uo:o===u,q:g.q,ot:g.ot,clk:clock(g.t),late:!g.ot&&g.q===4&&g.t<=300,tx:d.tx||'',fd:/First down/.test(d.tx||''),score:`${ab(g.a)} ${g.s[g.a]}, ${ab(g.h)} ${g.s[g.h]}`}}
function bthKind(c){const t=c.tx,oc=c.d.oc;
  if(oc==='two')return /convert/.test(t)?'two1':'two0';if(oc==='xp')return /good\./.test(t)&&!/no good/.test(t)?'xp1':'xp0';if(oc==='onside')return /RECOVER!/.test(t)?'os1':'os0';if(oc==='kd')return 'kd';
  if(oc==='kneel')return 'kneel';if(oc==='spike')return 'spike';if(oc==='punt')return 'punt';if(oc==='fg')return /GOOD/.test(t)?'fg1':'fg0';
  if(/takes it back for a TOUCHDOWN/.test(t))return 'p6';if(/INTERCEPT|picked off/.test(t))return 'int';if(/fumbles/.test(t))return 'fum';if(/sacked/.test(t))return /Safety/.test(t)?'saf':'sack';
  if(/TOUCHDOWN/.test(t))return PL[oc]&&PL[oc].t==='r'?'tdr':'tdp';if(/Turnover on downs/.test(t))return 'downs';if(/Safety/.test(t))return 'saf';
  if(/incomplete/.test(t))return 'inc';const P=PL[oc];if(!P)return '';
  if(P.t==='r')return c.y>=12?'runb':c.y<=0?'run0':'run';return oc==='pd'?'deep':c.y>=18?'passb':'pass'}
/* ----- Fenwick: the call ----- */
const BPBP={
  run:[c=>`${c.a} lowers the shoulder, picks up ${c.y}.`,c=>`Handoff to ${c.a}... ${c.y} yards before they bring him down.`,c=>`${c.a} finds a crease and gets ${c.y}.`,c=>`${c.A} keep it on the ground, ${c.a} for ${c.y}.`,c=>`${c.a} churns ahead for ${c.y}${c.fd?', and that is a first down':''}.`,c=>`Quick hitter to ${c.a}, ${c.y} on the play.`,c=>c.fd?`${c.a} moves the sticks! ${c.y} yards and a fresh set of downs.`:null,c=>`${c.a} bounces it and squeezes out ${c.y}.`,c=>`Steady stuff from ${c.a}: ${c.y} more.`,c=>`${c.a} into the pile... and out the other side for ${c.y}.`],
  run0:[c=>`${c.a} is met right at the line.`,c=>`Nowhere to go for ${c.a}. ${c.D} won that one up front.`,c=>`${c.a} is swallowed up${c.y<0?' for a loss':''}.`,c=>`Stuffed! The ${c.D} front shuts that down.`,c=>`${c.a} tries the edge and is strung out.`,c=>`Penetration in the backfield, and ${c.a} goes nowhere.`],
  runb:[c=>`${c.a} breaks a tackle... he is loose! ${c.y} yards!`,c=>`Daylight for ${c.a}! He rumbles for ${c.y}!`,c=>`${c.a} cuts it back and the field opens up, ${c.y} yards!`,c=>`Look at ${c.a} go! A ${c.y}-yard burst!`,c=>`${c.a} hits the hole like a freight train, ${c.y} yards!`,c=>`One cut and ${c.a} is gone! ${c.y} on the carry!`],
  pass:[c=>`${c.a} fires to ${c.r}, ${c.y} yards.`,c=>`Quick throw, ${c.r} hauls it in for ${c.y}.`,c=>`${c.a} on target to ${c.r}${c.fd?', first down':''}.`,c=>`Pitch and catch, ${c.a} to ${c.r}.`,c=>`${c.r} makes the grab and gets ${c.y}.`,c=>`${c.a} finds ${c.r} underneath for ${c.y}.`,c=>`Nice timing, ${c.a} and ${c.r}, ${c.y} yards.`,c=>c.fd?`${c.r} catches it past the sticks. Moving the chains.`:null,c=>`${c.a} steps up and delivers to ${c.r}.`],
  passb:[c=>`${c.a} lets it fly... ${c.r} has it! ${c.y} yards!`,c=>`Wide open! ${c.r} for ${c.y}!`,c=>`${c.a} buys time and hits ${c.r} in stride, ${c.y} yards!`,c=>`What a throw from ${c.a}! ${c.r}, ${c.y} yards!`,c=>`${c.r} splits the coverage, ${c.y} yards on the play!`],
  deep:[c=>`${c.a} goes deep... ${c.r} makes the catch! ${c.y} yards!`,c=>`Bombs away! ${c.r} tracks it down for ${c.y}!`,c=>`${c.a} launches one, ${c.r} out-jumps everybody! ${c.y}!`,c=>`Over the top! ${c.r} with a ${c.y}-yard grab!`],
  inc:[c=>`${c.a} throws... incomplete.`,c=>`Just off the fingertips of ${c.r}.`,c=>`${c.a} has to throw it away.`,c=>`Broken up! ${c.D} get a hand on it.`,c=>`${c.r} cannot pull it in.`,c=>`Too high for ${c.r}. Incomplete.`,c=>`${c.a} under pressure, the throw sails.`,c=>`Deep shot... no. Overthrown.`,c=>`Low and away, ${c.r} could not dig it out.`],
  sack:[c=>`${c.a} is sacked! ${-c.y} yards lost.`,c=>`They get home! ${c.a} goes down.`,c=>`Pressure up the middle, and ${c.a} is buried.`,c=>`Sack! ${c.D} were in the backfield in a flash.`,c=>`${c.a} holds it too long and pays for it.`],
  int:[c=>`Picked off! ${c.db} jumps the route!`,c=>`INTERCEPTED by ${c.db}! What a play!`,c=>`${c.a} throws right to ${c.db}. Turnover!`,c=>`${c.db} reads it all the way. ${c.D} ball!`],
  p6:[c=>`${c.db} picks it... and he is GONE! Pick six!`,c=>`Interception, ${c.db}, nobody is catching him! Touchdown ${c.D}!`],
  fum:[c=>`The ball is out! ${c.D} have it!`,c=>`Fumble! ${c.a} coughs it up!`,c=>`Stripped! ${c.D} come up with the football!`],
  tdr:[c=>`${c.a}... in for the score! Touchdown ${c.N}!`,c=>`Into the end zone goes ${c.a}! Six for ${c.A}!`,c=>`${c.a} will not be denied! Touchdown!`,c=>`${c.a} punches it in! ${c.score}.`],
  tdp:[c=>`${c.a} to ${c.r}... TOUCHDOWN!`,c=>`${c.r} hauls it in for the score!`,c=>`Six! ${c.a} finds ${c.r} in the end zone!`,c=>`Touchdown ${c.N}! ${c.r} with the grab!`,c=>`${c.a} threads it to ${c.r}, touchdown!`],
  fg1:[c=>`The kick is up... and it is good.`,c=>`Right down the middle. Three points.`,c=>`${c.A} take the points. ${c.score}.`,c=>`Through the uprights. Good.`],
  fg0:[c=>`The kick is... no good!`,c=>`Wide! ${c.A} come away empty.`,c=>`Doinked! No good.`],
  punt:[c=>`${c.A} punt it away.`,c=>`Booming punt. ${c.D} will start deep.`,c=>`Punt team on, and it is a good one.`,c=>`${c.A} flip the field.`],
  downs:[c=>`Stopped! Turnover on downs!`,c=>`They come up short! ${c.D} take over.`,c=>`${c.A} gambled... and lost.`],
  saf:[c=>`Taken down in the end zone! Safety!`,c=>`Safety! Two points for ${c.D}!`],
  kneel:[c=>`${c.a} takes the knee. The clock keeps rolling.`,c=>`Victory formation. ${c.A} are running it out.`,c=>`Knee down. ${c.clk} on the clock.`],
  spike:[c=>`${c.a} spikes it. Clock stops at ${c.clk}.`,c=>`Ball spiked, ${c.clk} to play.`],
  two1:[c=>`${c.A} go for two... they get it!`,c=>`Two-point try is GOOD!`,c=>`They went for it, and they got it! ${c.score}.`],
  two0:[c=>`Going for two... stopped!`,c=>`The two-point try fails.`,c=>`No good on the conversion. ${c.score}.`],
  xp1:[c=>`Extra point is good. ${c.score}.`,c=>`The point after is through.`],
  xp0:[c=>`The extra point... no good!`,c=>`Missed PAT! That could matter.`],
  os1:[c=>`ONSIDE KICK... ${c.A} HAVE IT!`,c=>`They recover the onside kick! Unbelievable!`],
  os0:[c=>`Onside kick... ${c.D} fall on it.`,c=>`The onside try is covered by ${c.D}.`],
  kd:[c=>`${c.A} kick it deep.`,c=>`Kickoff into the end zone. Touchback.`]};
/* ----- Marsh: context ----- */
function bthAnalyst(g,c,k){const out=[],u=S.u,me=c.uo?c.full.a:'',pl=c.uo?bthPlayer(g,c.full.a):null,rc=c.uo?bthPlayer(g,c.full.r):null,add=(id,arr,w,cap,cn)=>out.push(...bthV(g,id,arr,c,w,cap,cn));
  // down and distance, by result
  if(c.down===3&&c.fd)add('d3c',[x=>`${x.dn} and they convert. That is how you stay on the field.`,x=>`Third down is the money down, and ${x.A} cashed it.`,x=>`Big conversion. You could feel the ${x.D} sideline deflate.`,x=>`Moving the chains on third down keeps the defense out there. They are going to be gassed.`],2);
  if(c.down===3&&!c.fd&&PL[c.d.oc]&&/run|pass|inc|sack/.test(k)&&!/^td/.test(k))add('d3s',[x=>`Stop on third down. Great job by the ${x.D} defense getting off the field.`,x=>`${x.D} needed that one. Fourth down coming up.`,x=>`They had ${x.dist} to go and did not get it. Decision time.`],1.6);
  if(c.down===4&&PL[c.d.oc])add('d4',[x=>x.fd||/^td/.test(k)?`Gutsy call on fourth down, and it paid off.`:`You go for it on fourth, you have to get it. They did not.`,x=>x.fd?`Fourth-down aggression. I love it.`:`That is a short field for ${x.D} now.`],2.4);
  if(k==='run0'&&c.down<=2)add('r0',[x=>`${x.dn.split(' and')[0]} down and nothing gained. ${x.A} are behind the chains now.`,x=>`The ${x.D} defensive line is winning at the point of attack.`,x=>`They need to get the run game going or this gets one-dimensional.`],.8);
  if(k==='sack')add('sk',[x=>`The protection broke down on the edge there.`,x=>`Long-yardage situation now. That changes the whole play sheet.`,x=>`You cannot take sacks in this spot. Throw it away.`],1);
  if(k==='int'||k==='fum'||k==='p6')add('to',[x=>`Turnovers decide football games, and that one hurts ${x.A}.`,x=>`That is a gift for ${x.D}. Now can they turn it into points?`,x=>`Ball security, ball security. You cannot do that.`,x=>`Momentum just flipped in this building.`],2.2);
  if(k==='deep'||k==='passb'||k==='runb')add('big',[x=>`That is a game-changing play. ${x.D} lost leverage on the outside.`,x=>`Explosive play. Those are what flip field position.`,x=>`Somebody blew an assignment on that one.`,x=>`When you get a one-on-one like that, you take the shot.`],1.4);
  if(k==='inc'&&c.d.oc==='pd')add('dpi',[x=>`Shot play, no harm done. It keeps the safeties honest.`,x=>`You take a deep shot on ${x.dn.split(' and')[0].toLowerCase()} down. Free play.`],.7);
  // players: season and today (the user's roster)
  if(pl&&(k==='run'||k==='runb'||k==='tdr')){const ry=pl.t.ry||0,sy=pl.v('ry'),st=pl.v('rt');add('pr',[x=>ry>=60?`${x.a} has ${ry} rushing yards today. He is carrying this offense.`:null,x=>sy>=300?`${x.a} is up to ${sy} yards on the ground this season.`:null,x=>k==='tdr'&&st>=3?`That is touchdown number ${st} on the year for ${x.a}.`:null,x=>ry>=100?`Another hundred-yard day for ${x.a}.`:null],2.2,'pr'+pl.p.i,2)}
  if(pl&&/^(pass|passb|deep|tdp)$/.test(k)){const py=pl.t.py||0,sy=pl.v('py'),pt=pl.v('pt');add('pq',[x=>py>=150?`${x.a} has thrown for ${py} yards already.`:null,x=>sy>=800?`${x.a} has ${sy.toLocaleString()} passing yards on the season.`:null,x=>k==='tdp'&&pt>=4?`Touchdown pass number ${pt} this year for ${x.a}.`:null],2,'pq'+pl.p.i,2)}
  if(rc&&/^(pass|passb|deep|tdp)$/.test(k)){const cy=rc.t.cy||0,rcn=rc.t.rc||0,sy=rc.v('cy');add('pw',[x=>rcn>=4?`That is catch number ${rcn} today for ${x.r}.`:null,x=>cy>=80?`${x.r} is up to ${cy} receiving yards in this one.`:null,x=>sy>=400?`${x.r} has ${sy} receiving yards on the season. A real weapon.`:null],2,'pw'+rc.p.i,2)}
  // school record watch
  if((pl||rc)&&S.rec&&S.rec[u]){const R0=S.rec[u];for(const[who,key,lab]of[[pl,'py','passing'],[pl,'ry','rushing'],[rc,'cy','receiving']]){if(!who||!R0[key])continue;const v=who.v(key),rec=R0[key].v,gap=rec-v;
    if(gap>0&&gap<=Math.max(60,rec*.12))add('rw'+key,[x=>`${bthLast(who.p.f+' '+who.p.l)} is ${gap} yards shy of the school ${lab} record: ${rec}, set by ${R0[key].n} in ${R0[key].y}.`,x=>`Keep an eye on the record book. ${who.p.l} needs ${gap} more ${lab} yards to pass ${bthLast(R0[key].n)}.`],4,'rec'+key,1);
    else if(gap<=0&&gap>-40)add('rb'+key,[x=>`And there it is: ${who.p.f} ${who.p.l} owns the school single-season ${lab} record now.`],5,'recb'+key,1)}}
  // rivalry series, award race, streaks (once or twice a game)
  if(g.rv){const r=typeof rivalryRec==='function'?rivalryRec(u,oth(g,u)):null;if(r){const a=u===r.a?r.wa:r.wb,b=u===r.a?r.wb:r.wa,tr=T(g.h).tr;
    add('rv',[x=>`${tr?'The '+tr+' is on the line, and t':'T'}his series stands ${Math.max(a,b)}-${Math.min(a,b)}${a===b?' all-time':' in favor of '+T(a>b?u:oth(g,u)).n}.`,x=>{const s=typeof rvStreak==='function'?rvStreak(r):{n:0};return s.n>=2?`${T(s.id).n} have won ${s.n} straight in this rivalry. You feel it in the stands.`:null},x=>`Rivalry games: throw out the records. Everybody plays harder today.`],1.5,'rv',2)}}
  try{if(!g.bth.aw&&typeof awCands==='function'){const cs=awCands(),best={};for(const[p,k2]of[['QB','py'],['RB','ry'],['WR','cy']]){const l=cs.filter(x=>x.p===p).sort((a,b)=>((b.s||{})[k2]||0)-((a.s||{})[k2]||0));const i=l.findIndex(x=>x.u);if(i>=0&&i<5)best[p]={n:l[i].n,r:i+1}}g.bth.aw=best}}catch(e){g.bth.aw={}}
  {const aw=(g.bth&&g.bth.aw)||{},pp=pl&&pl.p.p,who=pp&&aw[pp]&&aw[pp].n===c.full.a?aw[pp]:rc&&aw[rc.p.p]&&aw[rc.p.p].n===c.full.r?aw[rc.p.p]:null;
    if(who){const an=who===aw.QB?awardName('qb'):who===aw.RB?awardName('rb'):awardName('wr');add('aw',[x=>`${bthLast(who.n)} ranks ${gdOrd(who.r)} in the country at his position. Plays like that are how you win the ${an}.`,x=>`If you have a vote for the ${an}, you are watching ${bthLast(who.n)} closely.`],2.6,'aw',2)}}
  for(const id of[g.h,g.a]){const s=bthStreak(id);if(s.n>=3)add('st'+(id===u?'u':'o'),[x=>`${T(id).n} ${s.w?'have won':'have dropped'} ${s.n} in a row coming in.`,x=>s.w?`${T(id).ab} are riding a ${s.n}-game winning streak. Confidence is not the issue.`:`${s.n} straight losses for ${T(id).ab}. They need something to go right.`],.9,'st'+id,1)}
  // conditions: weather, crowd, composure
  const w=g.wx||{};if(w.now||w.w>=18||w.t<=32||w.t>=88)add('wx',[x=>w.now===3?`The snow is making every cut an adventure.`:w.now===2?`In this downpour, you just want to hold onto the football.`:w.now===1?`The rain is starting to make the ball slick.`:w.w>=18?`That wind is a factor on every kick and every deep ball.`:w.t<=32?`It is ${w.t} degrees. Hands get stiff, the ball feels like a rock.`:`It is ${w.t} degrees down there. Depth on the line matters today.`,x=>w.now?`Weather like this, the team that runs the ball usually wins.`:null],1,'wx',2);
  if(g.cn>=.55&&c.o!==g.h&&c.down>=3)add('cr',[x=>`Listen to this crowd on ${x.dn.split(' and')[0].toLowerCase()} down. ${x.A} can barely hear the snap count.`,x=>`${T(g.h).ab} fans earning their keep right now.`,x=>`That is a loud building. Silent count for ${x.A}.`],1.4,'cr',3);
  if(g.cmp){const cu=g.cmp[c.o];if(cu<=-40)add('cmn',[x=>`${x.A} look rattled. You can see it in their body language.`,x=>`Somebody needs to settle ${x.A} down. They are pressing.`],1.6,'cmn'+c.o,1);else if(cu>=45)add('cmp',[x=>`${x.A} are playing loose. Everything is clicking.`,x=>`The confidence on that ${x.A} sideline right now.`],1.2,'cmp'+c.o,1)}
  // score and clock
  const lead=g.s[g.h]-g.s[g.a],m=bthMem(g),was=m.lead;m.lead=lead;
  if(Math.sign(lead)!==Math.sign(was)&&lead!==0&&was!==0)add('lc',[x=>`Lead change! ${T(lead>0?g.h:g.a).n} in front now.`,x=>`And just like that, we have a new leader. ${x.score}.`],3);
  else if(lead===0&&was!==0)add('tie',[x=>`All square. ${x.score}.`,x=>`We are tied, and this one is anybody's game.`],2.5);
  if(c.late&&Math.abs(c.L)<=8)add('lt',[x=>`${x.clk} left in the fourth, a one-score game. This is what Saturdays are for.`,x=>`Every snap is magnified now. ${x.clk} to go.`,x=>`Clock management is everything from here.`],1.6,'late',3);
  if(Math.abs(lead)>=28&&g.q>=3)add('bo',[x=>`This one has gotten away from ${T(lead>0?g.a:g.h).ab}.`,x=>`At this point it is about getting the young guys some snaps.`],.6,'bo',1);
  if(c.ytg<=20&&c.ytg>3&&!/^td|fg/.test(k)&&PL[c.d.oc])add('rz',[x=>`Red zone now. The field shrinks, and windows get tight.`,x=>`${x.A} have to come away with seven here, not three.`],1,'rz',3);
  try{const v=typeof gdVisitors==='function'?gdVisitors():0;if(v&&c.uo&&/^(runb|passb|deep|tdr|tdp)$/.test(k))add('vs',[x=>`${v} recruit${v>1?'s are':' is'} in the stands today. Plays like that sell a program.`],2,'vs',1)}catch(e){}
  if(k==='kneel')add('kn',[x=>`Nothing fancy. Protect the football, run the clock.`,x=>`That is how you close a game.`],2);
  if(k==='spike')add('spk',[x=>`Smart. Costs a down, saves the time.`,x=>`Organized two-minute offense. They know exactly what they want.`],2);
  if(/^two|^xp/.test(k)){const ch=lvChart(g,c.o);add('tw',[x=>k.startsWith('two')?`${ch.go?'By the chart, that is the right call.':'Aggressive. Not a call every coach makes there.'}`:null,x=>k==='xp0'?`A missed extra point. Those come back to haunt you.`:null],1.5)}
  if(k==='os1'||k==='os0')add('os',[x=>k==='os1'?`The hands team got caught napping! That is a whole new ballgame.`:`They had to try it. Now the defense has to get a stop.`],3);
  if(k==='fg0'&&c.ytg>=30)add('fgl',[x=>`That was a long try. ${c.ytg+17} yards is no gimme.`],1.5);
  if(g.adj&&(g.q>=3||g.ot)&&c.uo===!LVDEF.has(g.adj)&&R()<.35)add('adj',[x=>`That is the halftime adjustment showing up: ${LVADJ[g.adj].n.toLowerCase()}.`,x=>`You can see what they talked about in the locker room.`],1.2,'adj',2);
  if(!out.filter(Boolean).length||R()<.35)add('gen',[x=>`${x.score}. ${g.ot?'Overtime':'Q'+g.q}, ${x.clk}.`,x=>`${x.A} ${x.so}, ${x.D} ${x.sd}.`],.3);
  return out}
function bthSay(g,lines){const m=bthMem(g);m.cur=lines.filter(l=>l&&l[1]);if(!m.cur.length)m.cur=null}
on('play',(g,d)=>{if(!g||g.quiet||g.sim||!hasU(g))return;try{const c=bthCtx(g,d),k=bthKind(c),m=bthMem(g);if(!k){return}
  if(g.wx&&m.wx!==g.wx.now)m.wx=g.wx.now;
  const p=bthPick(g,bthV(g,'p'+k,BPBP[k]||[],c,1)),a=R()<.82||/^(td|int|fum|p6|os|two|downs|runb|deep|passb)/.test(k)?bthPick(g,bthAnalyst(g,c,k)):null;
  bthSay(g,[[0,p],[1,a]])}catch(e){if(typeof console!=='undefined')console.error('booth',e)}});
on('timeout',(g,x)=>{if(!g||g.quiet||g.sim)return;const ab=T(x.id).ab,c=clock(g.t),q=g.ot?'overtime':'Q'+g.q;
  bthSay(g,[[0,bthPick(g,bthE('to',[`Timeout, ${ab}. They have ${x.left} left.`,`${ab} call time with ${c} on the clock.`,`That is a timeout on the ${ab} sideline, ${c} to go in ${q}.`,`${ab} stop it at ${c}. ${x.left} timeout${x.left===1?'':'s'} left.`,`Time out, ${ab}. The clock reads ${c}.`]))],
    [1,bthPick(g,bthE('toa',[x.saved>0?`Good use of it. That saves ${x.saved} seconds.`:null,x.saved>0?`${x.saved} seconds back on the clock. That could be a whole possession.`:null,g.cmp&&g.cmp[x.id]<0?`That is about settling everybody down. Catch your breath.`:null,g.cmp&&g.cmp[x.id]<0?`${ab} needed a breather. This place was getting to them.`:null,x.left===0?`That is their last one. They have to be smart from here.`:null,x.left===0?`No more timeouts for ${ab}. Every second counts now.`:null]))]])});
on('bigMoment',(g,x)=>{if(!g||g.quiet)return;const k=x.k,kl=k.charAt(0).toLowerCase()+k.slice(1),sp=spot(g),c=clock(g.t),dn=g.ot?'overtime':'Q'+g.q,ab=T(g.pos).ab,sc=`${T(g.a).ab} ${g.s[g.a]}, ${T(g.h).ab} ${g.s[g.h]}`;
  bthSay(g,[[0,bthPick(g,bthE('bm',[`Here we go. ${k}.`,`Buckle up: ${kl}.`,`This is the one you stay up for. ${k}.`,`Settle in, everybody. ${k}, ${c} to go.`,`${k}, and the whole stadium is standing.`,`We are back, and it is ${kl}. ${sc}.`,`Big spot here: ${kl}.`,`${sc}, ${c} in ${dn}. ${k}.`]))],
    [1,bthPick(g,bthE('bma',[`${ab} ball at the ${sp}. ${c} to go${g.ot?' in overtime':''}.`,`${bthDn(g.down,g.ytg,g.dist)} at the ${sp}. This is where coaching shows up.`,`${sc}. One play can swing this whole night.`,`${ab} have the ball at the ${sp}, ${bthDn(g.down,g.ytg,g.dist).toLowerCase()}. Execution time.`,`Watch the matchups here. ${sc}, ${c} on the clock.`]))]])});
on('halftime',(g,x)=>{if(!g||g.quiet)return;const u=S.u,L=g.s[u]-g.s[oth(g,u)],sc=`${T(g.a).ab} ${g.s[g.a]}, ${T(g.h).ab} ${g.s[g.h]}`;
  bthSay(g,[[0,bthPick(g,bthE('ht',[`That is the half. ${sc}.`,`Halftime here, and ${L>0?T(u).n+' lead':L<0?T(oth(g,u)).n+' lead':'we are all tied up'}. ${sc}.`,`Into the locker rooms we go. ${sc}.`]))],
    [1,bthPick(g,bthE('hta',[Math.abs(L)<=7?`A one-score game at the break, ${sc}. Adjustments win the second half.`:`${T(L>0?oth(g,u):u).ab} need a different plan coming out of that locker room. ${sc}.`]))]])});
on('gameEnd',(g,x)=>{if(!g||g.quiet)return;const w=T(x.w),hi=Math.max(x.s[g.h],x.s[g.a]),lo=Math.min(x.s[g.h],x.s[g.a]);
  bthSay(g,[[0,bthPick(g,bthE('end',[`That will do it! ${w.n} win it, ${hi}-${lo}${x.ot?' in overtime':''}!`,`Final whistle. ${w.n} come out on top, ${hi}-${lo}.`]))],
    [1,bthPick(g,bthE('enda',[x.margin<=3?`What a finish. Nobody left this one early. ${hi}-${lo}.`:x.margin>=21?`Dominant from start to finish for ${w.ab}, ${hi}-${lo}.`:`A complete performance from ${w.ab}. ${hi}-${lo}.`]))]])});
// play feed: the last call and the analyst's line under the ticker (fixed height, so the screen does not jump)
function bthView(g){const m=g.bth;const cur=m&&m.cur;return `<div class="bth" aria-live="polite">${cur?cur.map(([w,t])=>`<div class="bl ${w?'an':'pb'}"><i title="${BTH[w][0]}">${BTH[w][1]}</i><span>${esc(t)}</span></div>`).join(''):`<div class="bl pb idle"><i>${BTH[0][1]}</i><span>${g.over?'':g.bth?'':esc(BTH[0][0])+' and '+esc(BTH[1][0])+' have the call.'}</span></div>`}</div>`}
onUpgrade(S=>{if(S.bth&&typeof S.bth!=='object')S.bth=null;S.bth??={yr:S.yr,c:{}}});
on('newSeason',()=>{if(S)S.bth={yr:S.yr,c:{}}});
