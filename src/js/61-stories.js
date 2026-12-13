/* ---------- weekly storylines (backlog #8) ----------
   Story arcs that open, build over weeks and pay off or collapse, written from the dynasty's own data.
   State (created by the upgrade below, safe on any save at any phase):
     S.sl = {y, a:[arc], u:{templateKey:uses}, wk:{w,L:[beat]}, last:{oppId:{us,them,y,lab}} }
     arc  = {id,k,t,x,n,o,ow,st,b:[{w,tx,bk}],d}  kind, team, extra key (player/opponent), name, opened wkey, opened label,
            state open|won|lost, beats, data the templates call back to (record when it opened, rank, ...)
   Kinds: unb (unbeaten run), race (award race), riv (rivalry countdown), hot (coach on the hot seat),
          cin (Cinderella), fr (freshman breakout), rev (revenge game).
   Beats go to the news feed, the weekly recap (step 'sto'), the hub card and the sim-ahead recap.
   Template choice: the least-used line for that beat (ties broken at random), so the same words rarely come back. */
const SLK={unb:'Unbeaten watch',race:'Crown race',riv:'Rivalry week',hot:'Hot seat',cin:'Cinderella',fr:'Breakout',rev:'Revenge game'};
const slR=()=>recs();
const slRec=(id,rc)=>{const r=(rc||slR())[id];return r?r.w+'-'+r.l:''};
const slRk=id=>(S.rk[id]||99)<=25?'No. '+S.rk[id]+' ':'';
// beat text. ctx: t team, rc record, rk rank tag, op opponent, sc score, n name, p position, wl week label, since/first: callbacks
const SLT={
 unb:{open:[c=>`${c.rk}${c.t} are ${c.rc} and nobody has laid a glove on them. The unbeaten talk starts now.`,
   c=>`${c.rc}. ${c.t} have not lost yet, and the schedule-watchers are already circling the dangerous weeks.`,
   c=>`Still perfect: ${c.t} move to ${c.rc}. Every week from here is a referendum.`,
   c=>`${c.t} keep finding ways. At ${c.rc}, they are one of the last unbeaten teams standing.`],
  build:[c=>`${c.rc} and counting. ${c.t} have been unbeaten since the opener, and ${c.since} feels like a long time ago.`,
   c=>`Another week, another W: ${c.t} reach ${c.rc}. The pressure only grows from here.`,
   c=>`${c.t} survive again and sit at ${c.rc}. The zero in the loss column is starting to feel heavy.`,
   c=>`${c.rk}${c.t} improve to ${c.rc}. Opponents are running out of chances to spoil it.`],
  won:[c=>`Perfect. ${c.t} finish ${c.rc} and the run that began in ${c.since} ends with a trophy.`,
   c=>`${c.t} complete an unbeaten season at ${c.rc}. They will be talking about this team for decades.`],
  lost:[c=>`The perfect season is over. ${c.op} beat ${c.t} ${c.sc}, ending a run that dated back to the opener.`,
   c=>`${c.op} did what nobody else could: ${c.t} fall ${c.sc} and the unbeaten dream ends at ${c.prev}.`,
   c=>`Zero no more. ${c.t} lose to ${c.op}, ${c.sc}, after starting ${c.prev}.`,
   c=>`${c.op} spoil it. ${c.t} drop their first game, ${c.sc}, and now have to regroup.`]},
 race:{open:[c=>`${c.p} ${c.n} of ${c.t} has crashed the ${c.aw} conversation, sitting ${c.r} in the race. ${c.ln}.`,
   c=>`Put ${c.n} on the list. The ${c.t} ${c.p} is ${c.r} in the ${c.aw} race after ${c.wl}.`,
   c=>`Voters are noticing ${c.n}. The ${c.p} has ${c.t} rolling and climbs to ${c.r} on the ${c.aw} watch.`],
  build:[c=>`${c.n} takes over the top spot in the ${c.aw} race. ${c.ln}.`,
   c=>`${c.n} keeps stacking big Saturdays and leads the ${c.aw} watch. He has been in the race since ${c.since}.`,
   c=>`Front-runner: ${c.n} of ${c.t}. ${c.ln}, and the field is chasing.`],
  won:[c=>`${c.n} wins the ${c.aw}. The ${c.t} ${c.p} first showed up on the watch list in ${c.since}.`,
   c=>`It is official: ${c.n} is the ${c.aw} winner, the finish to a season-long climb that started in ${c.since}.`],
  lost:[c=>`${c.n} falls out of the ${c.aw} race. A rough stretch undid the work he had done since ${c.since}.`,
   c=>`The ${c.aw} goes elsewhere. ${c.n} of ${c.t} ends his run as a finalist, not the winner.`,
   c=>`${c.n} slips off the ${c.aw} watch. The voters have moved on, for now.`]},
 riv:{open:[c=>`${c.wk} until the ${c.tr}. ${c.t} are ${c.rc}, ${c.op} are ${c.orc}. ${c.ser}.`,
   c=>`The countdown to the ${c.tr} is on: ${c.t} vs ${c.op} in ${c.wk}. ${c.ser}.`,
   c=>`Somebody has already put up the countdown clock: ${c.wk} to ${c.op} and the ${c.tr}. ${c.ser}.`],
  build:[c=>`Rivalry week is close. ${c.t} (${c.rc}) and ${c.op} (${c.orc}) both know what is on the line in the ${c.tr}.`,
   c=>`One more week before the ${c.tr}. ${c.ser}, and ${c.op} have not forgotten.`,
   c=>`It is ${c.op} week next. Nothing else on the calendar matters in either town. ${c.ser}.`],
  won:[c=>`The ${c.tr} belongs to ${c.t}. They beat ${c.op} ${c.sc}, and the buildup that started in ${c.since} was worth it.`,
   c=>`${c.t} take the ${c.tr} with a ${c.sc} win over ${c.op}. Bragging rights for another year.`,
   c=>`${c.sc}. ${c.t} win the ${c.tr}, and the week-long trash talk goes quiet on the other side.`],
  lost:[c=>`${c.op} take the ${c.tr}, ${c.sc}. A long year of hearing about it starts now for ${c.t}.`,
   c=>`Heartbreak in rivalry week: ${c.t} lose the ${c.tr} to ${c.op}, ${c.sc}.`,
   c=>`${c.op} spoil weeks of buildup with a ${c.sc} win over ${c.t} in the ${c.tr}.`]},
 hot:{open:[c=>`The seat is getting warm for ${c.co} at ${c.t}. At ${c.rc}, the boosters are asking questions.`,
   c=>`${c.t} are ${c.rc} and the grumbling has reached the athletic director's office. ${c.co} needs wins.`,
   c=>`Talk radio has turned on ${c.co}. ${c.t} sit at ${c.rc} with a lot of season left to save.`],
  build:[c=>`Another loss and the heat rises on ${c.co}. ${c.t} fall to ${c.rc}.`,
   c=>`${c.t} drop to ${c.rc}. Since ${c.since}, every week has felt like a job interview for ${c.co}.`,
   c=>`No relief for ${c.co}: ${c.t} are ${c.rc} and running out of runway.`],
  won:[c=>`${c.co} has cooled the seat. ${c.t} have turned it around to ${c.rc}, and the questions from ${c.since} have gone quiet.`,
   c=>`Job saved, for now: ${c.t} reach ${c.rc} and ${c.co} looks safe heading into the offseason.`,
   c=>`Remember the hot seat? ${c.t} at ${c.rc} have answered the critics who circled ${c.co} back in ${c.since}.`],
  lost:[c=>`${c.t} part ways with ${c.co} after a ${c.rc} season. The pressure that built since ${c.since} never let up.`,
   c=>`It is over for ${c.co} at ${c.t}. A ${c.rc} finish was not enough.`],
  kept:[c=>`${c.t} stand by ${c.co}. After a ${c.rc} season that put the job in doubt, the athletic director gives it one more year.`,
   c=>`No change at ${c.t}: ${c.co} survives the coaching carousel despite a ${c.rc} finish. Next year starts under a microscope.`,
   c=>`${c.co} keeps the job at ${c.t}. The ${c.rc} season will follow him into the fall.`]},
 cin:{open:[c=>`Who saw this coming? ${c.t} crash the Top 25 at No. ${c.r}, ${c.rc} and playing with house money.`,
   c=>`${c.t}, a program nobody picked, are ranked No. ${c.r} at ${c.rc}. The bandwagon has open seats.`,
   c=>`Glass-slipper alert: ${c.t} enter the rankings at No. ${c.r} after a ${c.rc} start.`],
  build:[c=>`${c.t} keep climbing to No. ${c.r}. The ${c.rc} underdogs were unranked until ${c.since}.`,
   c=>`No. ${c.r} ${c.t}. Every week someone says the clock is about to strike midnight, and every week it does not.`,
   c=>`The Cinderella story rolls on: ${c.t} are ${c.rc} and up to No. ${c.r}.`],
  won:[c=>`${c.t} ${c.how}. The team that slipped into the rankings in ${c.since} is still dancing.`,
   c=>`From afterthought to the big stage: ${c.t} ${c.how} at ${c.rc}.`,
   c=>`${c.t} ${c.how}. Not bad for a program that was unranked until ${c.since}.`],
  lost:[c=>`Midnight strikes for ${c.t}. They fall out of the rankings at ${c.rc}, but nobody will forget the ride.`,
   c=>`The slipper comes off: ${c.t} drop out of the Top 25 after ${c.rc}.`,
   c=>`${c.t} come back to earth at ${c.rc}. The run that started in ${c.since} is over, the memories are not.`]},
 fr:{open:[c=>`Freshman ${c.p} ${c.n} is the talk of ${c.t} practice and the stat sheet: ${c.ln} already.`,
   c=>`Nobody told ${c.n} freshmen are supposed to wait their turn. The ${c.t} ${c.p} has ${c.ln}.`,
   c=>`A star may be arriving early at ${c.t}: freshman ${c.p} ${c.n}, ${c.ln} so far.`],
  build:[c=>`${c.n} keeps rolling: ${c.ln}. The freshman has gone from surprise to centerpiece since ${c.since}.`,
   c=>`Freshman ${c.n} is up to ${c.ln}. Opposing coordinators are game-planning for him now.`,
   c=>`${c.n}, ${c.ln}. Not bad for a player who was on the scout team in August.`],
  won:[c=>`${c.n} ${c.how}. The breakout that began in ${c.since} is official.`,
   c=>`Freshman of the year material: ${c.n} of ${c.t} ${c.how}.`,
   c=>`${c.n} ${c.how}. The future at ${c.t} has a face.`],
  lost:[c=>`The breakout is on hold: freshman ${c.n} is out ${c.inj} with a ${c.ij}.`,
   c=>`Bad news for ${c.t}: rising freshman ${c.n} will miss ${c.inj} (${c.ij}).`]},
 rev:{open:[c=>`Circle it: ${c.op} beat ${c.t} ${c.sc} ${c.when}. They meet again ${c.next}.`,
   c=>`${c.t} have not forgotten ${c.sc}. ${c.op} are up ${c.next}, and this one is personal.`,
   c=>`Rematch ${c.next}: ${c.t} vs ${c.op}. The last meeting, a ${c.sc} loss ${c.when}, still stings.`],
  won:[c=>`Revenge served. ${c.t} beat ${c.op} ${c.sc}, wiping away the ${c.old} loss.`,
   c=>`${c.t} settle the score with ${c.op}: ${c.sc}. The ${c.old} defeat is finally off the bulletin board.`,
   c=>`Payback: ${c.t} ${c.sc} over ${c.op}. That one was for ${c.old}.`],
  lost:[c=>`No revenge this time. ${c.op} beat ${c.t} again, ${c.sc}.`,
   c=>`${c.op} have ${c.tp} number. Another loss, ${c.sc}, after ${c.old} last time.`,
   c=>`Twice now. ${c.op} take the rematch from ${c.t}, ${c.sc}.`]}};
function slPick(k,bk,c){const L=SLT[k][bk],U=S.sl.u;let best=[],m=1e9;L.forEach((f,i)=>{const n=U[k+bk+i]||0;if(n<m){m=n;best=[i]}else if(n===m)best.push(i)});
  const i=best[Math.floor(R()*best.length)];U[k+bk+i]=(U[k+bk+i]||0)+1;return L[i](c)}
function slBeat(a,bk,c){const tx=slPick(a.k,bk,{since:a.ow,...c});a.b.push({w:S.wkey,tx,bk});if(a.b.length>8)a.b.splice(1,1);a.lw=S.wkey;
  if(bk==='won'||bk==='lost')a.st=bk;const W=S.sl.wk;if(W.w!==S.wkey){W.w=S.wkey;W.L=[]}W.L.push({id:a.id,k:a.k,t:a.t,bk,tx});
  if(a.t===S.u||bk!=='build')news(tx);return tx}
const slFind=(k,x)=>S.sl.a.find(a=>a.k===k&&a.x===x&&a.y===S.yr);
const slOpenN=k=>S.sl.a.filter(a=>a.k===k&&a.st==='open'&&a.y===S.yr).length;
function slOpen(k,t,x,n,d,c){if(slFind(k,x))return null;const a={id:++S.sl.n,k,t,x,n:n||'',y:S.yr,o:S.wkey,ow:slWl(),st:'open',b:[],d:d||{}};S.sl.a.push(a);slBeat(a,'open',c);return a}
const slWl=()=>S.ph==='reg'?wkLab(S.wk):S.ph==='ccg'?'title week':'the postseason';
const slCtx=(id,rc)=>({t:tn(id),rc:slRec(id,rc),rk:slRk(id),r:S.rk[id]});
// the last finished game of a school this round
function slLast(id){const g=roundGames().find(x=>(x.h===id||x.a===id)&&x.hs!=null);if(!g)return null;const op=oth(g,id),us=id===g.h?g.hs:g.as,th=id===g.h?g.as:g.hs;return{g,op,us,th,won:us>th,sc:`${Math.max(us,th)}-${Math.min(us,th)}`}}
const slNextU=()=>{if(S.ph!=='reg')return null;for(let i=S.wk+1;i<S.sch.length;i++){const g=S.sch[i].find(hasU);if(g)return{g,i}}return null};
/* ----- the weekly pass (after every round's games, before the week counter moves) ----- */
function slRound(){const rc=slR(),reg=S.ph==='reg',u=S.u;
  // close stale arcs from last season
  for(const a of S.sl.a)if(a.y<S.yr&&a.st==='open')a.st='done';
  // unbeaten runs: the user from 4-0, the top-ranked others from 6-0 (three at most)
  for(const a of S.sl.a.filter(a=>a.k==='unb'&&a.st==='open'&&a.y===S.yr)){const L=slLast(a.t);if(!L)continue;const r=rc[a.t];
    if(!L.won)slBeat(a,'lost',{...slCtx(a.t,rc),op:slRk(L.op)+tn(L.op),sc:L.sc,prev:(r.w)+'-0'});
    else if((r.w===9&&reg)||(r.w===12&&reg&&S.wk>=S.sch.length-2)||(S.ph==='ccg'&&r.l===0&&a.t===u))slBeat(a,'build',slCtx(a.t,rc));
    else if(S.ph==='p4'||S.ph==='po3')slBeat(a,'won',slCtx(a.t,rc))}
  if(reg){const c=S.T.filter(t=>rc[t.id].l===0&&(t.id===u?rc[t.id].w>=4:rc[t.id].w>=6&&S.rk[t.id]<=15)).sort((a,b)=>(a.id===u?-1:0)-(b.id===u?-1:0)||S.rk[a.id]-S.rk[b.id]);
    for(const t of c){if(t.id!==u&&S.sl.a.filter(a=>a.k==='unb'&&a.st==='open'&&a.y===S.yr&&a.t!==u).length>=2)continue;slOpen('unb',t.id,'unb'+t.id,'',{},slCtx(t.id,rc))}}
  // award race: a contender in the top two of the watch from week 4
  const wl=(S.aw&&S.aw.wl)||[],aw=typeof awardName==='function'?esc(awardName('top')):'top award';
  for(const a of S.sl.a.filter(a=>a.k==='race'&&a.st==='open'&&a.y===S.yr)){const w=wl.find(x=>x.k===a.x);const c={n:esc(a.n),p:a.d.p,t:tn(a.t),aw,ln:w?esc(w.ln):''};
    if(!w&&wl.length){slBeat(a,'lost',c);continue}if(w&&w.r===1&&!a.d.top){a.d.top=1;slBeat(a,'build',c)}}
  if(reg&&S.wk>=4)for(const w of wl.filter(x=>x.r<=2)){if(slOpenN('race')>=2&&w.t!==u)break;slOpen('race',w.t,w.k,w.n,{p:w.p,i:w.i,top:w.r===1?1:0},{n:esc(w.n),p:w.p,t:tn(w.t),aw,ln:esc(w.ln),r:w.r===1?'first':'second',wl:slWl()})}
  // rivalry countdown: three weeks out, then the game
  const nx=reg?(()=>{for(let i=S.wk+1;i<S.sch.length;i++){const g=S.sch[i].find(x=>hasU(x)&&x.rv);if(g)return{g,i}}return null})():null,tr=esc(T(u).tr||'rivalry trophy');
  if(nx&&nx.i-S.wk<=3){const op=oth(nx.g,u),r=typeof rivalryRec==='function'?rivalryRec(u,op):null,ser=r?(()=>{const me=u===r.a?r.wa:r.wb,th=u===r.a?r.wb:r.wa,s=rvStreak(r);return `The series stands ${me}-${th}${s.n>1?', '+(s.id===u?tn(u):tn(op))+' have won '+s.n+' straight':''}`})():'The series is as old as the schools';
    const c={t:tn(u),op:tn(op),rc:slRec(u,rc),orc:slRec(op,rc),tr,ser,wk:(nx.i-S.wk)+' week'+(nx.i-S.wk>1?'s':'')};const a=slFind('riv','riv'+S.yr);
    if(!a)slOpen('riv',u,'riv'+S.yr,'',{op},c);else if(a.st==='open'&&nx.i-S.wk===1)slBeat(a,'build',c)}
  // hot seat: the user (security under 35 after year one) and up to two big-name CPU coaches losing early
  const hu=slFind('hot','hot'+u);
  if(S.coach&&(S.coach.ten||0)>=1&&(S.coach.sec<35||(S.ad&&S.ad.warn))&&!hu)slOpen('hot',u,'hot'+u,'Coach '+S.coach.n,{},{...slCtx(u,rc),co:'Coach '+esc(S.coach.n)});
  for(const a of S.sl.a.filter(a=>a.k==='hot'&&a.st==='open'&&a.y===S.yr)){const L=slLast(a.t),c={...slCtx(a.t,rc),co:esc(a.n)};if(!L)continue;
    if(a.t===u){if(S.coach.sec>=55)slBeat(a,'won',c);else if(!L.won&&!a.d.b)a.d.b=1,slBeat(a,'build',c);else if(L.won)a.d.b=0}
    else{const r=rc[a.t];if(r.w>=6&&reg)slBeat(a,'won',c);else if(!L.won&&r.l===6)slBeat(a,'build',c)}}
  // CPU hot seats come from the coaching carousel (hotSeat events) when it runs; otherwise a simple guess
  if(reg&&!S.cc2&&S.wk>=4&&S.wk<=9)for(const t of S.T){if(slOpenN('hot')>=3)break;const r=rc[t.id];if(t.id!==u&&t.pr>=76&&r.l>=4&&r.w<=r.l)slOpen('hot',t.id,'hot'+t.id,'Coach '+slCo(t.id),{},{...slCtx(t.id,rc),co:esc('Coach '+slCo(t.id))})}
  // Cinderella: a low-prestige school in the Top 25
  for(const a of S.sl.a.filter(a=>a.k==='cin'&&a.st==='open'&&a.y===S.yr)){const r=S.rk[a.t],c=slCtx(a.t,rc);
    if(r>25&&reg)slBeat(a,'lost',c);else if(r<=a.d.best-5||(r<=10&&a.d.best>10)){a.d.best=r;slBeat(a,'build',c)}}
  if(reg&&S.wk>=3)for(const t of S.T.filter(t=>t.pr<=64&&S.rk[t.id]<=25).sort((a,b)=>S.rk[a.id]-S.rk[b.id])){if(slOpenN('cin')>=2)break;slOpen('cin',t.id,'cin'+t.id,'',{best:S.rk[t.id]},slCtx(t.id,rc))}
  // freshman breakout on the user's roster
  for(const p of S.ros){if(p.y!==1||(!reg&&!slFind('fr','fr'+p.i)))continue;const ln=slFrLine(p);if(!ln)continue;const a=slFind('fr','fr'+p.i),c={n:esc(p.f+' '+p.l),p:p.p,t:tn(u),ln:ln.t};
    if(!a){if(slOpenN('fr')<2)slOpen('fr',u,'fr'+p.i,p.f+' '+p.l,{lv:ln.lv},c)}else if(a.st==='open'){if(p.inj>=3&&!a.d.hurt){a.d.hurt=1;slBeat(a,'lost',{...c,inj:p.inj+' weeks',ij:esc((p.ijn||'injury').toLowerCase())})}else if(ln.lv>a.d.lv){a.d.lv=ln.lv;slBeat(a,'build',c)}}}
  slAhead()}
function slFrLine(p){const s=p.s||{},f=v=>(v||0).toLocaleString();
  const L=p.p==='QB'?[[s.py,900,2000,`${f(s.py)} passing yards and ${s.pt||0} touchdowns`]]:p.p==='RB'?[[s.ry,450,900,`${f(s.ry)} rushing yards and ${s.rt||0} scores`]]:(p.p==='WR'||p.p==='TE')?[[s.cy,400,800,`${s.rc||0} catches for ${f(s.cy)} yards`]]:
    ['DL','LB','CB','S'].includes(p.p)?[[(s.sk||0)+(s.di||0)*1.5,4,8,[s.sk?`${s.sk} sack${s.sk>1?'s':''}`:'',s.di?`${s.di} interception${s.di>1?'s':''}`:''].filter(Boolean).join(' and ')]]:[];
  for(const [v,a,b,t] of L)if((v||0)>=a)return{lv:(v||0)>=b?2:1,t};return null}
// Revenge: a game against a school that beat you last time (last season, or earlier this year in the postseason).
function slAhead(){if(!S.sl||S.ph==='off')return;const u=S.u,nx=S.ph==='reg'?slNextU():null,gm=nx?nx.g:uGame();if(!gm||gm.rv)return;const op=oth(gm,u);
  let L=null;const thisYr=allGames().filter(g=>g!==gm&&g.hs!=null&&hasU(g)&&oth(g,u)===op&&winner(g)===op).pop();
  if(thisYr){const us=thisYr.h===u?thisYr.hs:thisYr.as,th=thisYr.h===u?thisYr.as:thisYr.hs;L={us,th,when:'earlier this season',post:S.ph!=='reg'}}else{const l=S.sl.last[op];if(l&&l.y===S.yr-1)L={us:l.us,th:l.th,when:'last season',post:l.p}}
  if(!L||slFind('rev','rev'+op+':'+(nx?nx.i:S.ph)))return;
  if(L.th-L.us>10&&!L.post&&(S.rk[op]||99)>25)return;if(S.sl.a.filter(a=>a.k==='rev'&&a.y===S.yr).length>=2)return;const sc=`${L.th}-${L.us}`;
  slOpen('rev',u,'rev'+op+':'+(nx?nx.i:S.ph),'',{op,old:sc},{t:tn(u),op:tn(op),sc,when:L.when,next:nx?(nx.i-S.wk<=1?'this Saturday':'in '+wkLab(nx.i)):'this Saturday'})}
// results of the user's own game close revenge and rivalry arcs right away
on('userGameDone',(gm,g,won)=>{if(!S.sl)return;try{const u=S.u,op=oth(gm,u),us=g.s[u],th=g.s[op],sc=`${Math.max(us,th)}-${Math.min(us,th)}`;
  for(const a of S.sl.a.filter(a=>a.st==='open'&&a.y===S.yr&&(a.k==='rev'||a.k==='riv')&&a.d.op===op))slBeat(a,won?'won':'lost',{t:tn(u),tp:tn(u)+(/s$/i.test(T(u).n)?'’':'’s'),op:tn(op),sc,old:a.d.old||'',tr:esc(T(u).tr||'trophy')})}catch(e){if(typeof console!=='undefined')console.error(e)}});
on('roundDone',()=>{if(!S.sl)return;try{slRound();slPost()}catch(e){if(typeof console!=='undefined')console.error(e)}});
// postseason payoffs: awards (title week), playoff field (bracket), conference titles
function slPost(){const rc=slR(),res=S.aw&&S.aw.res&&S.aw.res.y===S.yr?S.aw.res:null;
  if(res)for(const a of S.sl.a.filter(a=>a.st==='open'&&a.y===S.yr&&(a.k==='race'||a.k==='fr'))){const k=a.k==='race'?'top':'fr',x=res.l.find(z=>z.k===k),w=x&&x.f[0],aw=esc(awardName(k));
    const mine=w&&(a.k==='race'?w.k===a.x:w.u&&('fr'+w.i)===a.x),p=a.k==='fr'?S.ros.find(q=>'fr'+q.i===a.x):null,c={n:esc(a.n),p:a.d.p||(p&&p.p)||'',t:tn(a.t),aw,how:'wins the '+aw,ln:p?(slFrLine(p)||{t:''}).t:''};
    if(mine)slBeat(a,'won',c);else if(a.k==='race')slBeat(a,'lost',c)}
  if(S.ph==='ccg'||S.ph==='p1'){for(const a of S.sl.a.filter(a=>a.k==='cin'&&a.st==='open'&&a.y===S.yr)){const po=(S.seed||[]).includes(a.t),cc=(S.cch||[]).includes(a.t);if(po||cc)slBeat(a,'won',{...slCtx(a.t,rc),how:po?'make the playoff field':'win the conference title'})}}}
on('preEndSeason',()=>{if(!S.sl)return;try{const rc=slR(),u=S.u;
  for(const a of S.sl.a.filter(a=>a.st==='open'&&a.y===S.yr)){const c={...slCtx(a.t,rc),co:esc(a.n),n:esc(a.n),aw:esc(awardName('fr')),p:'',ln:''};
    if(a.k==='hot'&&a.t!==u){if(S.cc2){a.d.rc=slRec(a.t,rc);a.d.pend=1}else if(rc[a.t].l>=7)slBeat(a,'lost',c);else a.st='done'}else if(a.k==='fr'){const p=S.ros.find(q=>'fr'+q.i===a.x);if(p&&slFrLine(p)&&slFrLine(p).lv===2)slBeat(a,'won',{...c,p:p.p,how:'finishes his first season with '+slFrLine(p).t});else a.st='done'}
    else if(a.k!=='hot')a.st='done'}
  S.sl.last={};for(const g of allGames())if(g.hs!=null&&hasU(g)&&winner(g)!==u){const op=oth(g,u);S.sl.last[op]={us:g.h===u?g.hs:g.as,th:g.h===u?g.as:g.hs,y:S.yr,p:g.po||g.b||g.n||g.cf!=null?1:0}}}catch(e){}});
const slCo=id=>typeof ccName==='function'?ccName(id):typeof coachName==='function'?coachName(id):'their coach';
/* carousel events: CPU coaches on the hot seat, your own warning, and how the seat ends (fired, or kept) */
on('hotSeat',e=>{if(!S.sl||!e)return;try{const rc=slR(),u=S.u;
  if(e.user){if(!slFind('hot','hot'+u))slOpen('hot',u,'hot'+u,'Coach '+S.coach.n,{},{...slCtx(u,rc),co:'Coach '+esc(S.coach.n)})}
  else if(e.cpu&&e.id!=null&&e.id!==u&&slOpenN('hot')<3&&!slFind('hot','hot'+e.id)){const n='Coach '+(e.n||slCo(e.id));slOpen('hot',e.id,'hot'+e.id,n,{},{...slCtx(e.id,rc),co:esc(n)})}}catch(x){}});
on('coachMove',e=>{if(!S.sl||!e||e.id===S.u)return;try{const a=S.sl.a.find(a=>a.k==='hot'&&a.x==='hot'+e.id&&a.st==='open'&&a.y>=S.yr-1);if(!a)return;
  if(e.k==='fire')slBeat(a,'lost',{...slCtx(a.t),rc:a.d.rc||slRec(a.t,slR()),co:esc(a.n)});else if(e.k==='retire'||e.k==='leave')a.st='done'}catch(x){}});
on('newSeason',()=>{if(!S.sl)return;for(const a of S.sl.a.filter(a=>a.k==='hot'&&a.st==='open'&&a.d.pend&&a.y<S.yr)){slBeat(a,'kept',{t:tn(a.t),rc:a.d.rc||'losing',co:esc(a.n)});a.st='done';a.d.pend=0}});
on('endSeason',o=>{if(!S.sl)return;const a=slFind('hot','hot'+S.u);if(a&&a.st==='open'){if(o&&o.fired)slBeat(a,'lost',{...slCtx(S.u),co:'Coach '+esc(S.coach.n)});else if(S.coach.sec>=40)slBeat(a,'won',{...slCtx(S.u),co:'Coach '+esc(S.coach.n)});else a.st='done'}});
on('newSeason',()=>{if(!S.sl)return;S.sl.a=S.sl.a.filter(a=>a.y>=S.yr-1);S.sl.y=S.yr});
onUpgrade(s=>{s.sl??={};const L=s.sl;L.y??=s.yr;L.a??=[];L.u??={};L.wk??={w:-1,L:[]};L.last??={};L.n??=0});
/* ----- views ----- */
const slActive=()=>S.sl?S.sl.a.filter(a=>a.y===S.yr&&a.b.length&&(a.st==='open'||a.lw>=S.wkey-2)).sort((a,b)=>(b.t===S.u)-(a.t===S.u)||b.lw-a.lw):[];
const slWeek=()=>S.sl&&S.sl.wk&&S.sl.wk.w===S.wkey-1?S.sl.wk.L:[];
function slTag(a){const c=a.st==='won'?'g':a.st==='lost'?'b':'';return `<span class="tag ${c} sl-tg">${esc(SLK[a.k]||'Story')}${a.st==='won'?' · paid off':a.st==='lost'?' · over':''}</span>`}
function slHubCard(){const L=slActive().slice(0,3);if(!L.length||S.ph==='off')return '';
  return `<div class="card sl-card"><div class="lab sl-h">${ico('bolt',15)} Storylines</div>${L.map(a=>{const b=a.b[a.b.length-1];return `<div class="sl-i">${badge(a.t,26)}<div class="grow">${slTag(a)}<p>${b.tx}</p>${a.b.length>1?`<span class="mu sm">Since ${esc(a.ow)} · ${a.b.length} chapters</span>`:''}</div></div>`}).join('')}</div>`}
function slList(L){return `<div class="sl-list">${L.map((x,i)=>`<div class="sl-b ${x.bk}" style="--dl:${(i*.12).toFixed(2)}s">${badge(x.t,30)}<div class="grow"><span class="tag ${x.bk==='won'?'g':x.bk==='lost'?'b':''} sl-tg">${esc(SLK[x.k])}${x.bk==='open'?' · new':x.bk==='won'?' · payoff':x.bk==='lost'?' · collapse':''}</span><p>${x.tx}</p></div></div>`).join('')}</div>`}
const SLCSS=`.sl-card .sl-h{margin-bottom:8px;color:var(--gold)}.sl-i{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--ln)}.sl-i:first-of-type{border-top:0}
.sl-i p,.sl-b p{margin:4px 0 2px;font-size:15px;line-height:1.35}.sl-tg{font-size:11px}
.sl-list{display:flex;flex-direction:column;gap:8px}.sl-b{display:flex;gap:10px;padding:10px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);animation:awPop .45s var(--ease) both;animation-delay:var(--dl,0s)}
.sl-b.won{border-color:color-mix(in srgb,var(--win) 50%,var(--ln))}.sl-b.lost{border-color:color-mix(in srgb,var(--loss) 45%,var(--ln))}
@media (prefers-reduced-motion:reduce){.sl-b{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=SLCSS;document.head.appendChild(st)}
