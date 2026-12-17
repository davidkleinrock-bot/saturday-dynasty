/* ---------- storylines (backlog #8): arcs that open, build across weeks and pay off ----------
   Each arc follows one school (or one recruit) through the season: Unbeaten watch, Hot seat, Crown race,
   Rivalry week, Recruit battle, Cinderella, Bubble watch and Award race. Every week the arcs read the real
   results (records, scores, ranks, streaks) and offer headline candidates; the best 1-2 become cards on the
   first page of the weekly recap (no extra step, so no extra taps) and the hub shows one status line.
   Payoffs also go to the news feed.
   Timing: on('roundDone') runs before that week's recruiting and before the new rankings, so the game pass
   reads kickoff ranks and fresh results right away, and a second "late" pass (recruiting, playoff field,
   new committee ranking) runs on the next stSync(): when the recap or hub renders, or at the next round.
   Headline templates never repeat inside a season (S.st.used) and avoid last season's picks (S.st.prev).
   Saved state S.st (onUpgrade below):
     y        season the state belongs to
     a[]      open arcs {i,k,t,o,s,n,w0,lw,ln,x}: id, kind, school, other id, cards shown, value, opened/last shown wkey, status line, extra
     d[]      closed arcs this season {i,k,t,s,end,h}: h is the payoff headline ('' if it closed off screen)
     h{}      'kind:id' keys already used this season (an arc never reopens on the same school/recruit)
     used{}   template ids shown this season; prev[] those shown last season
     wk       this week's cards {y,ph,wk,key,c:[{k,ph,t,h,s,tid,stg}]}
     late     the late pass still owed for {y,ph,wk,key}, or null
     n        arc id counter */
const STK={unb:'Unbeaten watch',hot:'Hot seat',duel:'Crown race',riv:'Rivalry week',rec:'Recruit battle',cin:'Cinderella',bub:'Bubble watch',awd:'Award race'};
const stOpen=k=>S.st.a.filter(a=>a.k===k);
const stR=(id,rk)=>{const r=(rk||S.rk||{})[id];return r<=25?'No. '+r+' ':''};
const stNR=(id,rk)=>stR(id,rk)+tn(id);
const stRec=(id,rc)=>rc[id].w+'-'+rc[id].l;
const stWd=n=>['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n]||String(n);
const stCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
// Every played game for a school this season, in calendar order.
function stGames(id){const L=[],add=g=>{if(g&&g.hs!=null&&(g.h===id||g.a===id)){const us=g.h===id?g.hs:g.as,th=g.h===id?g.as:g.hs;L.push({w:us>th,op:g.h===id?g.a:g.h,us,th})}};
  for(const wk of S.sch||[])for(const g of wk)add(g);for(const g of S.ccg||[])add(g);
  (S.po||[]).forEach((r,i)=>{for(const g of r)add(g);if(i===0){for(const g of S.bowls||[])add(g);add(S.bowl)}});return L}
function stStreak(id){const L=stGames(id);if(!L.length)return{w:false,n:0};const w=L[L.length-1].w;let n=0;for(let i=L.length-1;i>=0&&L[i].w===w;i--)n++;return{w,n}}
// This round's game for a school, from its side.
function stRes(W,id){const g=W.gs.find(g=>g.h===id||g.a===id);if(!g)return null;const us=g.h===id?g.hs:g.as,th=g.h===id?g.as:g.hs,op=g.h===id?g.a:g.h;
  return{w:us>th,op,us,th,m:Math.abs(us-th),sc:Math.max(us,th)+'-'+Math.min(us,th),ot:!!g.ot,road:g.a===id&&!g.n&&!g.po,g}}

/* ----- headline templates: [headline, sub] from the facts in c, or 0 when a template does not fit ----- */
const STT={
 unb:{
  o:[c=>[`${c.T} start ${c.n}-0`,`Unbeaten watch is on. ${stCap(stWd(c.left))} unbeaten teams are left in the country.`],
   c=>c.avg>=14&&[`${c.n}-0 and winning by ${c.avg} a week`,`${c.R} have not been tested yet. ${c.op} were the latest to try, ${c.sc}.`],
   c=>[`Perfect so far: ${c.R} at ${c.n}-0`,`A ${c.sc} result against ${c.op} keeps the record clean.`],
   c=>c.u&&[`Your ${c.n}-0 start has the country talking`,`${c.T} are one of ${c.left} unbeaten teams. Every opponent circles you now.`],
   c=>[`Nobody has solved ${c.T} yet`,`${c.n} games, ${c.n} wins. The ${c.cf} has a front-runner.`]],
  u:[c=>[`${c.T} move to ${c.n}-0`,`${c.sc} over ${c.op}. ${stCap(stWd(c.left))} unbeatens remain.`],
   c=>c.m<=7&&[`Close call, still perfect: ${c.T} survive ${c.op}`,`A ${c.sc} scare${c.ot?' in overtime':''}, but the unbeaten run reaches ${c.n}.`],
   c=>c.m>=24&&[`${c.T} flatten ${c.op}, ${c.sc}`,`${c.n}-0 and the margins keep growing.`],
   c=>c.left<=6&&c.left>1&&[`Only ${c.left} unbeatens left, and ${c.T} are one`,`${c.n}-0 after ${c.wl}. The list gets shorter every Saturday.`],
   c=>c.left===1&&[`Last unbeaten standing: ${c.T}`,`Every other school in the country has lost. ${c.T} are ${c.n}-0.`],
   c=>c.n>=10&&[`Double digits: ${c.T} reach ${c.n}-0`,`The streak survives ${c.op}, ${c.sc}.`],
   c=>c.road&&[`Road test passed: ${c.T} win at ${c.op}`,`${c.sc} away from home. The record stays perfect at ${c.n}-0.`],
   c=>[`Still perfect after ${c.wl}`,`${c.R} handle ${c.op}, ${c.sc}, and sit at ${c.n}-0.`],
   c=>[`${c.n} down for ${c.T}`,`${c.op} fall ${c.sc}. The unbeaten talk only gets louder.`],
   c=>c.post&&[`${c.T} carry a perfect record into the ${c.wl}`,`${c.n}-0 after beating ${c.op}, ${c.sc}.`]],
  p:[c=>!c.perf&&[`The streak ends at ${c.n}`,`${c.op} beat ${c.R}, ${c.sc}${c.ot?' in overtime':''}. The unbeaten run is over.`],
   c=>!c.perf&&[`${c.op} end the perfect season`,`${c.T} fall to ${c.n}-1 after a ${c.sc} loss.`],
   c=>!c.perf&&c.m<=3&&[`Inches short: ${c.T} lose for the first time`,`A ${c.sc} heartbreaker against ${c.op} ends a ${c.n}-game run.`],
   c=>!c.perf&&c.m>=17&&[`${c.n}-0 meets a wall`,`${c.op} run away from ${c.T}, ${c.sc}. Nobody saw that coming.`],
   c=>!c.perf&&c.post&&[`Perfection dies in the ${c.wl}`,`${c.op} hand ${c.T} their first loss of the season, ${c.sc}.`],
   c=>!c.perf&&[`Unbeaten no more: ${c.T} drop to ${c.n}-1`,`${c.op} win ${c.sc} and take the zero off the loss column.`],
   c=>c.perf&&c.ch&&[`Perfect and crowned: ${c.T} finish ${c.n}-0`,`National champions without a single loss. A season for the history room.`],
   c=>c.perf&&[`${c.n}-0. Every week, all season.`,`${c.T} never lost. ${c.fin}`],
   c=>c.perf&&[`The streak lives on: ${c.T} end ${c.n}-0`,`No loss all year. ${c.fin}`]]},
 hot:{
  o:[c=>c.u&&[`Hot seat rumblings at ${c.T}`,`${c.rec} with ${stWd(c.ls)} straight losses. AD ${c.ad} is watching closely.`],
   c=>c.u&&[`The boosters are restless`,`${c.T} are ${c.rec}. Job security sits at ${c.sec}%.`],
   c=>!c.u&&[`Pressure mounts at ${c.T}`,`${c.rec} after a ${c.sc} loss to ${c.op}. ${stCap(stWd(c.ls))} in a row.`],
   c=>!c.u&&[`Grumbling grows at ${c.T}`,`A proud program at ${c.rec}, losers of ${stWd(c.ls)} straight.`],
   c=>!c.u&&c.ls>=3&&[`${c.T} cannot stop the slide`,`Loss number ${c.l} came against ${c.op}, ${c.sc}. The staff is under fire.`],
   c=>[`Questions at ${c.T} after a ${c.rec} start`,`${c.op} won ${c.sc}. Fans want answers.`]],
  u:[c=>c.lost&&c.ls>=2&&[`The slide hits ${c.ls} for ${c.T}`,`${c.op} win ${c.sc}. ${c.T} fall to ${c.rec}.`],
   c=>c.lost&&c.u&&[`Seat gets hotter: ${c.T} fall to ${c.rec}`,`Job security drops to ${c.sec}%. The AD wants a response.`],
   c=>c.lost&&[`Another one gets away from ${c.T}`,`${c.sc} against ${c.op}. Now ${c.rec}.`],
   c=>!c.lost&&[`A breather for ${c.T}`,`${c.sc} over ${c.op} stops the bleeding at ${c.rec}. One win does not end the talk.`],
   c=>!c.lost&&c.u&&[`Some air back in the room`,`${c.T} beat ${c.op}, ${c.sc}. Security at ${c.sec}%.`],
   c=>c.lost&&!c.u&&[`Rock bottom at ${c.T}?`,`${c.rec} after ${c.op} roll in, ${c.sc}.`]],
  p:[c=>c.why==='quiet'&&[`${c.T} quiet the doubters`,`Two straight wins, ${c.rec} now. The hot seat cools.`],
   c=>c.why==='quiet'&&[`Turnaround at ${c.T}`,`${c.sc} over ${c.op} makes it ${stWd(c.ws)} wins in a row. The rumblings fade.`],
   c=>c.why==='bowl'&&[`${c.T} scrape to six wins`,`Bowl eligible at ${c.rec}. The pressure eases for now.`],
   c=>c.why==='fired'&&[`Out at ${c.T}`,`The AD made the call after a ${c.rec} season. Time to find a new job.`],
   c=>c.why==='safe'&&[`Survived: the job is safe at ${c.T}`,`A ${c.rec} season ends with security at ${c.sec}%. Next year has to be better.`],
   c=>c.why==='safe'&&c.sec<35&&[`One more year at ${c.T}`,`${c.rec}, security at ${c.sec}%. The AD has run out of patience.`],
   c=>c.why==='end'&&[`A long winter at ${c.T}`,`The season ends ${c.rec}. Change could be coming.`],
   c=>c.why==='end'&&[`${c.T} close a lost year at ${c.rec}`,`The hot seat follows them into the offseason.`]]},
 duel:{
  o:[c=>[`Two-horse race in the ${c.cf}`,`${c.A} (${c.ra}) and ${c.B} (${c.rb}) lead the league${c.meet?'. They still meet in '+c.meet:''}.`],
   c=>[`The ${c.cf} crown comes down to two`,`${c.A} and ${c.B} are both ${c.ra} in league play. Everyone else is chasing.`],
   c=>c.u&&[`Your crown race: ${c.A} vs ${c.B}`,`Both ${c.ra} in the ${c.cf}. One title game spot each, for now.`],
   c=>[`${c.A} and ${c.B} pull clear in the ${c.cf}`,`The rest of the league trails by a game or more.`],
   c=>c.meet&&[`Circle ${c.meet}: ${c.A} vs ${c.B}`,`The two ${c.cf} leaders, ${c.ra} and ${c.rb}, are on a collision course.`]],
  u:[c=>c.h2h&&[`${c.W} win the head-to-head, ${c.sc}`,`${c.L} take the hit in the ${c.cf} race. Now ${c.rw} vs ${c.rl}.`],
   c=>c.h2h&&[`First blood in the ${c.cf}: ${c.W}`,`${c.sc} over ${c.L}. The duel is not over yet.`],
   c=>c.slip&&[`${c.L} stumble, ${c.W} lead the ${c.cf}`,`${c.op} beat ${c.L}, ${c.sc}. The crown race tilts.`],
   c=>c.slip&&[`An opening in the ${c.cf}`,`${c.L} lose to ${c.op}. ${c.W} control their own path at ${c.rw}.`],
   c=>c.both&&[`Neither blinks in the ${c.cf}`,`${c.A} and ${c.B} both win. Still ${c.ra} and ${c.rb}.`],
   c=>c.both&&[`Step for step: ${c.A} and ${c.B}`,`Both leaders take care of business in ${c.wl}.`],
   c=>c.both2&&[`Both leaders slip in the ${c.cf}`,`${c.A} and ${c.B} lose on the same day. The chase pack smells it.`]],
  p:[c=>c.W&&c.won&&[`${c.W} win the duel and the ${c.cf}`,`${c.sc} over ${c.L} in the title game.${c.u?' The crown is yours.':''}`],
   c=>c.W&&c.won&&[`Crowned: ${c.W} settle the ${c.cf} race`,`${c.L} were the last obstacle, ${c.sc}.`],
   c=>c.W&&c.won&&c.m<=7&&[`${c.W} edge ${c.L} for the crown`,`The ${c.cf} race goes down to the last snap, ${c.sc}.`],
   c=>c.W&&!c.won&&[`${c.W} crash the ${c.cf} party`,`The duel ends in surprise: ${c.W} take the title, ${c.sc}.`],
   c=>c.W&&!c.won&&[`Neither leader wears the ${c.cf} crown`,`${c.W} win the title game, ${c.sc}.`],
   c=>!c.W&&[`The ${c.cf} race ends with ${c.A} on top`,`${c.ra} in league play.`]]},
 riv:{
  o:[c=>[`Trash talk starts early for the ${c.tr}`,`${c.A} and ${c.B} meet in two weeks. ${c.ser}.`],
   c=>c.stk>=3&&[`${c.H} have owned the ${c.tr} lately`,`${stCap(stWd(c.stk))} straight in the series. ${c.Ot} say this is the year.`],
   c=>[`Bulletin board season: ${c.A} vs ${c.B}`,`The ${c.tr} is on the line in rivalry week. ${c.ser}.`],
   c=>c.cpu&&[`Rivalry week headliner: ${c.A} vs ${c.B}`,`${c.ra} against ${c.rb}, with the ${c.tr} at stake.`],
   c=>c.cpu&&[`The ${c.tr} game has playoff stakes`,`${c.A} (${c.ra}) and ${c.B} (${c.rb}) both need it.`]],
  u:[c=>[`One week out: words fly before the ${c.tr}`,`${c.A} (${c.ra}) and ${c.B} (${c.rb}). Neither side is staying quiet.`],
   c=>c.gap>=3&&[`Records mean nothing in this one`,`${c.A} are ${c.ra}, ${c.B} ${c.rb}. The ${c.tr} levels everything.`],
   c=>[`Countdown to the ${c.tr}`,`${c.ser}. ${c.H} hold the trophy right now.`],
   c=>[`Rivalry week is here`,`${c.A} vs ${c.B}. ${c.ser}.`]],
  p:[c=>c.kept&&[`${c.W} keep the ${c.tr}, ${c.sc}`,`${c.L} talked all week. ${c.W} answered. Series: ${c.ser2}.`],
   c=>c.kept&&c.stk2>=3&&[`${stCap(stWd(c.stk2))} straight: ${c.W} still own the ${c.tr}`,`${c.sc} over ${c.L}.`],
   c=>!c.kept&&[`${c.W} take the ${c.tr} back`,`${c.sc} over ${c.L}. Bragging rights change hands.`],
   c=>!c.kept&&c.end>=3&&[`The streak is over: ${c.W} win the ${c.tr}`,`${c.L} had won ${c.end} straight. Not anymore, ${c.sc}.`],
   c=>c.m<=3&&[`${c.W} win a ${c.tr} classic`,`${c.sc}${c.ot?' in overtime':''}. Series: ${c.ser2}.`],
   c=>c.m>=21&&[`No contest for the ${c.tr}`,`${c.W} hammer ${c.L}, ${c.sc}.`],
   c=>[`The ${c.tr} goes to ${c.W}`,`${c.sc} over ${c.L}. All-time series: ${c.ser2}.`]]},
 rec:{
  o:[c=>[`Battle for ${c.P}: ${c.U} vs ${c.X}`,`He has you in his ${c.stg}. ${c.X} are right there with you.`],
   c=>[`${c.X} want ${c.nm} too`,`The ${c.st}-star ${c.pos} is down to a short list, and ${c.X} ${c.lead?'trail':'lead'} you for now.`],
   c=>[`Recruiting duel: ${c.nm} (${c.pos})`,`${c.U} and ${c.X} are the two names that keep coming up.`],
   c=>c.st>=5&&[`The ${c.pos} everyone wants`,`${c.P} narrows it down. ${c.X} are your main rival.`],
   c=>[`Head to head with ${c.X} on the trail`,`${c.P} is the prize. ${c.lead?'You lead':'They lead'} by a hair.`]],
  u:[c=>c.flip&&c.lead&&[`You pull ahead for ${c.nm}`,`${c.X} lose ground. ${c.P} now leans your way.`],
   c=>c.flip&&!c.lead&&[`${c.X} surge for ${c.nm}`,`They take the lead for the ${c.st}-star ${c.pos}. Time to answer.`],
   c=>c.stgUp&&[`${c.nm} trims his list`,`He is in his ${c.stg} now, and both ${c.U} and ${c.X} survived the cut.`],
   c=>c.lead&&[`Edge to you in the ${c.nm} race`,`${c.X} keep calling, but ${c.U} hold the lead.`],
   c=>!c.lead&&[`${c.X} still in front for ${c.nm}`,`The ${c.pos} hears from you every week. It has not swung yet.`],
   c=>[`Week ${c.wks} of the ${c.nm} battle`,`${c.U} vs ${c.X}. ${c.lead?'You lead':'They lead'}.`]],
  p:[c=>c.why==='won'&&[`${c.nm} picks ${c.U} over ${c.X}`,`The ${c.st}-star ${c.pos} is yours. Battle won.`],
   c=>c.why==='won'&&[`You win the ${c.nm} battle`,`${c.X} come up short. ${c.P} commits to ${c.U}.`],
   c=>c.why==='lost'&&[`${c.X} land ${c.nm}`,`The battle is lost. The ${c.pos} commits elsewhere.`],
   c=>c.why==='lost'&&[`${c.nm} chooses ${c.X}`,`A tough one. ${c.U} finish second for the ${c.st}-star ${c.pos}.`],
   c=>c.why==='other'&&[`Plot twist: ${c.nm} picks ${c.Z}`,`Neither ${c.U} nor ${c.X} got him in the end.`],
   c=>c.why==='out'&&[`${c.nm} cuts ${c.U}`,`You missed his list. ${c.X} are still in it.`],
   c=>c.why==='open'&&[`The ${c.nm} battle goes to signing day`,`${c.lead?`${c.U} hold the edge`:`${c.X} hold the edge`} as the season ends.`]]},
 cin:{
  o:[c=>[`Cinderella watch: ${c.T} are ${c.rec}`,`A program nobody picked is ranked No. ${c.rk}. Can the clock hold off midnight?`],
   c=>[`Nobody saw ${c.T} coming`,`${c.rec} and ranked No. ${c.rk}. The country is paying attention.`],
   c=>c.u&&[`${c.T} are the story of the season`,`${c.rec} and No. ${c.rk}. Recruits are noticing.`],
   c=>[`${c.T} crash the Top 25`,`${c.rec} after beating ${c.op}, ${c.sc}.`],
   c=>[`The glass slipper fits ${c.T}`,`No. ${c.rk} at ${c.rec}. Bigger schools are taking notes.`]],
  u:[c=>c.won&&[`The ride continues: ${c.T} ${c.rec}`,`${c.sc} over ${c.op}. Up to No. ${c.rk}.`],
   c=>c.won&&c.climb&&[`${c.T} keep climbing`,`A new high: No. ${c.rk} after beating ${c.op}.`],
   c=>c.won&&[`Still no midnight for ${c.T}`,`${c.op} became the latest believers, ${c.sc}.`],
   c=>!c.won&&[`A first stumble for ${c.T}`,`${c.op} win ${c.sc}. One more loss and the story changes.`],
   c=>!c.won&&[`${c.T} wobble, not done yet`,`${c.rec} after losing to ${c.op}. The magic is tested.`],
   c=>c.won&&c.road&&[`${c.T} win on the road again`,`${c.sc} at ${c.op}. ${c.rec} and believing.`]],
  p:[c=>c.why==='mid'&&[`Midnight strikes for ${c.T}`,`${c.op} win ${c.sc}. Loss number ${c.l} ends the fairy tale at ${c.rec}.`],
   c=>c.why==='mid'&&[`The slipper falls off at ${c.T}`,`${c.sc} to ${c.op}. Still a season to remember at ${c.rec}.`],
   c=>c.why==='po'&&[`${c.T} make the playoff`,`From nowhere to the field: the ${c.sd} seed. Cinderella got her invitation.`],
   c=>c.why==='po'&&[`The dance card has ${c.T} on it`,`Seeded ${c.sd} in the playoff. Midnight never came.`],
   c=>c.why==='end'&&[`${c.T} finish ${c.rec}`,`The ride ends, but the fairy tale holds up.`],
   c=>c.why==='end'&&[`What a run for ${c.T}`,`${c.rec}. The best season anyone expected? Nobody expected it.`]]},
 bub:{
  o:[c=>[`On the bubble: ${c.T} at No. ${c.cr}`,`The committee has you just outside the safe zone. ${c.rec}.`],
   c=>[`Every week counts now`,`${c.T} sit No. ${c.cr} in the committee ranking. Twelve make the field.`],
   c=>[`Playoff math for ${c.T}`,`No. ${c.cr} at ${c.rec}. Win and get help.`],
   c=>[`${c.T} enter the bubble conversation`,`The committee ranking has you No. ${c.cr}.`]],
  u:[c=>c.mv>0&&[`${c.T} climb to No. ${c.cr}`,`Up ${c.mv} in the committee ranking. The bubble is thinning.`],
   c=>c.mv<0&&[`${c.T} slip to No. ${c.cr}`,`Down ${-c.mv}. The margin for error is gone.`],
   c=>c.mv===0&&[`${c.T} hold at No. ${c.cr}`,`The committee did not budge. ${c.rec}.`],
   c=>c.cr<=8&&[`Inside the line: ${c.T} No. ${c.cr}`,`In the field if it ended today.`],
   c=>c.cr>12&&[`Outside looking in: No. ${c.cr}`,`${c.T} need wins and chaos.`],
   c=>[`Bubble week ${c.wks} for ${c.T}`,`No. ${c.cr}, ${c.rec}.`]],
  p:[c=>c.in&&[`${c.T} are in`,`The committee seeds you ${c.sd}. Off the bubble and into the playoff.`],
   c=>c.in&&[`Bubble burst the right way`,`${c.T} make the field as the ${c.sd} seed.`],
   c=>!c.in&&[`Left out: ${c.T} miss the field`,`The bubble popped. ${c.rec} was not enough.`],
   c=>!c.in&&[`So close for ${c.T}`,`The committee leaves you out at ${c.rec}.`],
   c=>c.gone&&[`${c.T} drop off the bubble`,`No. ${c.cr} now. The playoff door has closed.`]]},
 awd:{
  o:[c=>[`${c.AW} race: ${c.P} sets the pace`,`${c.ln}. The ${c.pos} from ${c.T} leads the watch list.`],
   c=>[`Early ${c.AW} favorite: ${c.P}`,`${c.T}'s ${c.pos} tops the list. ${c.ln}.`],
   c=>c.u&&[`Your ${c.pos} leads the ${c.AW} race`,`${c.P}: ${c.ln}.`],
   c=>[`${c.P} grabs the ${c.AW} spotlight`,`${c.ln} for ${c.T}.`]],
  u:[c=>c.chg&&[`New ${c.AW} leader: ${c.P}`,`${c.T}'s ${c.pos} passes ${c.Pp}. ${c.ln}.`],
   c=>c.chg&&[`${c.AW} race flips to ${c.P}`,`${c.ln}. ${c.Pp} falls to second.`],
   c=>!c.chg&&[`${c.P} still leads the ${c.AW} race`,`${c.ln}. Nobody has closed the gap.`],
   c=>!c.chg&&[`${c.P} pulling away`,`${c.ln}. The ${c.AW} is his to lose.`],
   c=>c.chg&&c.u&&[`Your ${c.pos} takes over the ${c.AW} race`,`${c.P}: ${c.ln}.`]],
  p:[c=>c.held&&[`Wire to wire: ${c.P} wins the ${c.AW}`,`The front-runner never let go. ${c.T}'s ${c.pos} takes it home.`],
   c=>c.held&&[`${c.P} finishes the job`,`The ${c.yr} ${c.AW} goes to ${c.T}'s ${c.pos}.`],
   c=>!c.held&&[`Late charge: ${c.P} wins the ${c.AW}`,`He was not the leader for long. ${c.Pp} finish behind.`],
   c=>!c.held&&[`${c.AW} surprise: ${c.P}`,`${c.T}'s ${c.pos} beats out the favorites.`]]}};

// Pick a template that fits and has not been shown this season (last season's picks only as a last resort).
function stPick(k,ph,c){const L=STT[k][ph],used=S.st.used,prev=new Set(S.st.prev||[]),ok=[],old=[];
  L.forEach((f,i)=>{const id=k+'.'+ph+i;if(used[id])return;let r=0;try{r=f(c)}catch(e){}if(r)(prev.has(id)?old:ok).push({id,h:r[0],s:r[1]})});
  const pool=ok.length?ok:old;return pool.length?pool[Math.floor(R()*pool.length)]:null}

/* ----- the weekly passes ----- */
function stCtx(id,W){return{T:tn(id),R:stNR(id,W.rk),u:id===S.u,cf:T(id).cf===CF_IND?'country':esc(cfs(T(id).cf)),wl:W.lab,post:W.ph!=='reg'&&W.ph!=='ccg'}}
const stNew=(k,t,W,x)=>({i:++S.st.n,k,t,o:null,s:0,n:0,w0:W.key,lw:W.key,ln:'',x:x||{}});
// cands: {a, ph:'o'|'u'|'p', pri, c, mk?} where mk() creates the arc for an opening
function stChoose(W,cands,max){const out=W.cards;cands.sort((x,y)=>y.pri-x.pri);let opens=0;
  for(const cd of cands){const a=cd.a;let card=null;
    let room=out.length<max&&!(cd.ph==='o'&&opens>=1);
    // a stronger story from the late pass may take the place of this week's weakest ordinary build-up card
    if(!room&&!(cd.ph==='o'&&opens>=1)){const wk=out.filter(x=>x.ph==='u'&&x.pri<cd.pri).sort((x,y)=>x.pri-y.pri)[0];
      if(wk&&stPick(a.k,cd.ph,cd.c)){out.splice(out.indexOf(wk),1);delete S.st.used[wk.tid];const ar=S.st.a.find(x=>x.i===wk.ai);if(ar){ar.s--;ar.lw=wk.lw0}room=true}
    if(!room&&cd.ph==='p'&&out.length<Math.max(3,max))room=true; // a payoff is never dropped for lack of room
    }
    if(room){const t=stPick(a.k,cd.ph,cd.c);if(t){S.st.used[t.id]=1;card={k:a.k,ph:cd.ph,t:a.t,h:t.h,s:t.s,tid:t.id,stg:a.s+1,pri:cd.pri,ai:a.i,lw0:a.lw};out.push(card);a.s++;a.lw=W.key;if(cd.ph==='o'){opens++;S.st.a.push(a);S.st.h[a.k+':'+a.t]=1;if(a.o!=null)S.st.h[a.k+':'+a.o]=1}}}
    if(cd.ph==='p'){const i=S.st.a.indexOf(a);if(i>=0)S.st.a.splice(i,1);S.st.d.push({i:a.i,k:a.k,t:a.t,s:a.s,end:W.key,h:card?card.h:''});
      if(card)news(`${STK[a.k]}: ${card.h}.`)}}
  return out}
const stHad=(k,id)=>!!S.st.h[k+':'+id];
const stDue=(a,W,gap)=>W.key-a.lw>=gap; // an ordinary escalation waits a few weeks after the last card

function stGamePass(W){const rc=W.rc,C=[],u=S.u,reg=W.ph==='reg',wn=reg?wkNo(W.wk):99,unb=S.T.filter(t=>rc[t.id].l===0&&rc[t.id].w>0).length;
  /* Unbeaten watch */
  for(const a of stOpen('unb')){const r=stRes(W,a.t);if(!r)continue;const c={...stCtx(a.t,W),n:rc[a.t].w,op:stNR(r.op,W.rk),sc:r.sc,m:r.m,ot:r.ot,road:r.road,left:unb};
    if(!r.w){c.n=rc[a.t].w;C.push({a,ph:'p',pri:95+(c.u?3:0),c})}
    else{a.n=c.n;a.ln=`${c.T} are ${c.n}-0, one of ${unb} unbeaten teams`;const big=c.n%2===0||unb<=6||r.m<=7||r.m>=24||c.post;
      if(big||stDue(a,W,2))C.push({a,ph:'u',pri:(big?50:30)+(c.u?12:0)-(W.key-a.lw<2?22:0),c})}}
  if(reg||W.ph==='ccg'){const cand=S.T.map(t=>t.id).filter(id=>rc[id].l===0&&rc[id].w>=4&&!stHad('unb',id)&&W.gs.some(g=>g.h===id||g.a===id));
    const cpuOpen=stOpen('unb').some(a=>a.t!==u),best=cand.filter(id=>id!==u&&(W.rk[id]||99)<=12).sort((a,b)=>W.rk[a]-W.rk[b])[0];
    for(const id of[cand.includes(u)?u:null,!cpuOpen&&rc[best]&&rc[best].w>=5&&rc[best].w<=9?best:null]){if(id==null)continue;const r=stRes(W,id),gp=rc[id].w;
      const c={...stCtx(id,W),n:gp,op:stNR(r.op,W.rk),sc:r.sc,m:r.m,left:unb,avg:Math.round((rc[id].pf-rc[id].pa)/gp)};const a=stNew('unb',id,W);a.n=gp;a.ln=`${c.T} are ${gp}-0`;C.push({a,ph:'o',pri:60+(id===u?15:0),c})}}
  /* Hot seat */
  for(const a of stOpen('hot')){const r=stRes(W,a.t);if(!r)continue;const s=stStreak(a.t),c={...stCtx(a.t,W),rec:stRec(a.t,rc),l:rc[a.t].l,op:stNR(r.op,W.rk),sc:r.sc,lost:!r.w,ls:s.w?0:s.n,ws:s.w?s.n:0,sec:S.coach.sec,ad:esc(adName(a.t))};
    a.ln=`${c.T} ${c.rec}${c.ls>1?', '+c.ls+' straight losses':''}`;
    if(r.w&&rc[a.t].w===6&&!c.u){c.why='bowl';C.push({a,ph:'p',pri:80,c})}
    else if(r.w&&s.n>=2&&(!c.u||S.coach.sec>=40)){c.why='quiet';C.push({a,ph:'p',pri:80,c})}
    else if(!r.w||stDue(a,W,3))C.push({a,ph:'u',pri:(r.w?18:42)+(c.u?12:0),c})}
  if(reg&&wn>=4&&!stOpen('hot').length){const s0=stStreak(u),rcu=rc[u];let id=null;
    if(!stHad('hot',u)&&((typeof hotSeat==='function'&&hotSeat())||(S.coach.sec<40&&!s0.w&&s0.n>=2&&rcu.l>=3)))id=u;
    else{const cpu=S.T.filter(t=>t.id!==u&&t.pr>=74&&rc[t.id].l>=3&&rc[t.id].l>rc[t.id].w&&!stHad('hot',t.id)).map(t=>t.id).filter(x=>{const st=stStreak(x);return!st.w&&st.n>=2}).sort((a,b)=>T(b).pr-T(a).pr);
      if(cpu.length&&S.st.d.filter(d=>d.k==='hot').length<2)id=cpu[0]}
    if(id!=null){const r=stRes(W,id);if(r&&!r.w){const s=stStreak(id),c={...stCtx(id,W),rec:stRec(id,rc),l:rc[id].l,op:stNR(r.op,W.rk),sc:r.sc,ls:s.n,sec:S.coach.sec,ad:esc(adName(id))};
      const a=stNew('hot',id,W);a.ln=`${c.T} ${c.rec}`;C.push({a,ph:'o',pri:55+(id===u?15:0),c})}}}
  /* Crown race */
  for(const a of stOpen('duel')){const A=a.t,B=a.o,cf=a.x.cf,ra=rc[A].cw+'-'+rc[A].cl,rb=rc[B].cw+'-'+rc[B].cl,c={...stCtx(A,W),A:tn(A),B:tn(B),cf:esc(cfn(cf)),ra,rb,u:A===u||B===u};
    if(W.ph==='ccg'){const g=W.gs.find(g=>g.cf===cf)||W.gs.find(g=>T(g.h).cf===cf);if(!g)continue;const w=winner(g),l=loser(g);Object.assign(c,{W:tn(w),L:tn(l),sc:Math.max(g.hs,g.as)+'-'+Math.min(g.hs,g.as),m:Math.abs(g.hs-g.as),won:w===A||w===B,u:w===u});
      C.push({a,ph:'p',pri:88+(c.u?6:0),c});continue}
    if(!reg)continue;const rA=stRes(W,A),rB=stRes(W,B);a.ln=`${c.A} ${ra} vs ${c.B} ${rb} in the ${c.cf}`;
    if(rA&&rB&&rA.op===B){const w=rA.w?A:B,l=w===A?B:A;Object.assign(c,{h2h:1,W:tn(w),L:tn(l),sc:rA.sc,rw:rc[w].cw+'-'+rc[w].cl,rl:rc[l].cw+'-'+rc[l].cl});C.push({a,ph:'u',pri:72+(c.u?10:0),c});continue}
    const lA=rA&&!rA.w&&rA.g.c,lB=rB&&!rB.w&&rB.g.c;
    if(lA&&lB){c.both2=1;C.push({a,ph:'u',pri:50,c})}
    else if(lA||lB){const l=lA?A:B,w=l===A?B:A,r=lA?rA:rB;Object.assign(c,{slip:1,W:tn(w),L:tn(l),op:stNR(r.op,W.rk),sc:r.sc,rw:rc[w].cw+'-'+rc[w].cl});C.push({a,ph:'u',pri:58+(c.u?10:0),c})}
    else if(rA&&rB&&stDue(a,W,3)){c.both=1;C.push({a,ph:'u',pri:22+(c.u?8:0),c})}}
  if(reg&&wn>=6&&stOpen('duel').length<2&&S.st.d.filter(d=>d.k==='duel').length+stOpen('duel').length<3){const cs=confs().sort((x,y)=>(x===T(u).cf?-1:0)-(y===T(u).cf?-1:0));
    for(const cf of cs){if(stOpen('duel').some(a=>a.x.cf===cf))continue;const st=standings(cf),[A,B,X]=st;if(X==null)continue;const ca=rc[A],cb=rc[B],cx=rc[X];
      if(ca.cl===cb.cl&&ca.cw===cb.cw&&ca.cl<=1&&ca.cw>=3&&cx.cl>ca.cl&&!stHad('duel',A)&&!stHad('duel',B)){
        let meet='';S.sch.forEach((wk,i)=>{if(i>W.wk&&!meet&&wk.some(g=>(g.h===A&&g.a===B)||(g.h===B&&g.a===A)))meet=wkLab(i)});
        const a=stNew('duel',A,W,{cf});a.o=B;const c={...stCtx(A,W),A:stNR(A,W.rk),B:stNR(B,W.rk),cf:esc(cfn(cf)),ra:ca.cw+'-'+ca.cl,rb:cb.cw+'-'+cb.cl,meet,u:A===u||B===u};
        a.ln=`${tn(A)} and ${tn(B)} lead the ${c.cf}`;C.push({a,ph:'o',pri:48+(c.u?14:0),c});break}}}
  /* Rivalry week */
  const RW=S.sch.length-1;
  for(const a of stOpen('riv')){const A=a.t,B=a.o,g=(S.sch[RW]||[]).find(g=>(g.h===A&&g.a===B)||(g.h===B&&g.a===A));if(!g)continue;
    const r0=rivalryRec(A,B),ser=rv=>rv?`Series ${A===rv.a?rv.wa:rv.wb}-${A===rv.a?rv.wb:rv.wa}`:'',hold=r0&&r0.m.length?r0.m[0].w:null;
    const c={...stCtx(A,W),A:tn(A),B:tn(B),tr:esc(T(g.h).tr),ra:stRec(A,rc),rb:stRec(B,rc),gap:Math.abs(rc[A].w-rc[B].w),ser:ser(r0)+' for '+tn(A),H:hold!=null?tn(hold):tn(A),cpu:A!==u&&B!==u};
    a.ln=`${c.A} vs ${c.B} for the ${c.tr}`;
    if(reg&&W.wk===RW&&g.hs!=null){const w=winner(g),l=loser(g),st=typeof rvStreak==='function'?rvStreak(r0):{n:0};
      const cur=r0&&r0.m[0]&&r0.m[0].y===S.yr,prevW=r0?(cur?(r0.m[1]||{}).w:r0.m[0]&&r0.m[0].w)??a.x.hold:a.x.hold;let end=0;if(r0&&prevW!==w){for(const m of r0.m.slice(1)){if(m.w!==l)break;end++}}
      Object.assign(c,{W:tn(w),L:tn(l),sc:Math.max(g.hs,g.as)+'-'+Math.min(g.hs,g.as),m:Math.abs(g.hs-g.as),ot:!!g.ot,kept:prevW===w,stk2:st.n,end,ser2:r0?(r0.wa===r0.wb?`tied ${r0.wa}-${r0.wb}`:`${tn(r0.wa>r0.wb?r0.a:r0.b)} lead ${Math.max(r0.wa,r0.wb)}-${Math.min(r0.wa,r0.wb)}`):'',u:w===u});
      if(!c.ser2)c.ser2='level';C.push({a,ph:'p',pri:92+(c.cpu?-10:4),c})}
    else if(reg&&W.wk===RW-1)C.push({a,ph:'u',pri:44+(c.cpu?-14:0),c})}
  if(reg&&(W.wk===RW-2||W.wk===RW-1)){const games=(S.sch[RW]||[]).filter(g=>g.rv);
    const mine=games.find(hasU),cpu=games.filter(g=>!hasU(g)&&(W.rk[g.h]||99)<=20&&(W.rk[g.a]||99)<=20).sort((x,y)=>(W.rk[x.h]+W.rk[x.a])-(W.rk[y.h]+W.rk[y.a]))[0];
    for(const g of[mine,W.wk===RW-1?cpu:null]){if(!g)continue;const A=hasU(g)?u:g.h,B=A===g.h?g.a:g.h;if(stHad('riv',A)||stHad('riv',B))continue;
      const r0=rivalryRec(A,B),st=typeof rvStreak==='function'?rvStreak(r0):{id:null,n:0},hold=st.id;
      const c={...stCtx(A,W),A:stNR(A,W.rk),B:stNR(B,W.rk),tr:esc(T(g.h).tr),ra:stRec(A,rc),rb:stRec(B,rc),ser:r0?`Series ${A===r0.a?r0.wa:r0.wb}-${A===r0.a?r0.wb:r0.wa} for ${tn(A)}`:'A new rivalry',stk:st.n,H:hold!=null?tn(hold):tn(A),Ot:hold!=null?tn(hold===A?B:A):tn(B),cpu:!hasU(g)};
      const a=stNew('riv',A,W,{hold});a.o=B;a.ln=`${tn(A)} vs ${tn(B)} for the ${c.tr}`;C.push({a,ph:'o',pri:hasU(g)?66:40,c})}}
  /* Cinderella */
  for(const a of stOpen('cin')){const r=stRes(W,a.t);if(!r)continue;const id=a.t,rk=W.rk[id]||99,c={...stCtx(id,W),rec:stRec(id,rc),l:rc[id].l,rk,op:stNR(r.op,W.rk),sc:r.sc,won:r.w,road:r.road,climb:rk<(a.x.best||99)};
    a.ln=`${c.T} ${c.rec}${rk<=25?', No. '+rk:''}`;
    if(!r.w&&(rc[id].l>=a.x.l0+2||rc[id].l>=3)){c.why='mid';C.push({a,ph:'p',pri:84,c})}
    else{if(c.climb)a.x.best=rk;if(!r.w||c.climb||stDue(a,W,3))C.push({a,ph:'u',pri:(r.w?(c.climb?34:20):46)+(c.u?10:0),c})}}
  if(reg&&wn>=5&&!stOpen('cin').length&&S.st.d.filter(d=>d.k==='cin').length<2){
    const L=S.T.filter(t=>t.pr<=68&&rc[t.id].w>=5&&rc[t.id].l<=1&&(W.rk[t.id]||99)<=25&&!stHad('cin',t.id)).map(t=>t.id).sort((a,b)=>(a===u?-1:0)-(b===u?-1:0)||W.rk[a]-W.rk[b]);
    const id=L[0],r=id!=null&&stRes(W,id);if(r&&r.w){const rk=W.rk[id],c={...stCtx(id,W),rec:stRec(id,rc),rk,op:stNR(r.op,W.rk),sc:r.sc};const a=stNew('cin',id,W,{l0:rc[id].l,best:rk});a.ln=`${c.T} ${c.rec}, No. ${rk}`;C.push({a,ph:'o',pri:52+(id===u?14:0),c})}}
  /* Award race (the award watch is refreshed in 55-awards.js just before this hook) */
  const AW=S.aw&&typeof awardName==='function'?esc(awardName('top')):'';
  for(const a of stOpen('awd')){if(!AW)break;const pv=a.x.p;
    if(W.ph==='ccg'&&S.aw.res&&S.aw.res.y===S.yr){const w=S.aw.res.l[0]&&S.aw.res.l[0].f[0];if(!w)continue;const c={...stCtx(w.t,W),AW,P:esc(w.n),pos:esc(w.p),T:tn(w.t),held:w.k===a.x.k,Pp:esc(a.x.n),yr:S.yr,u:!!w.u};a.t=w.t;C.push({a,ph:'p',pri:78+(c.u?8:0),c});continue}
    const L=S.aw.wl&&S.aw.wl[0];if(!L||!reg)continue;const chg=L.k!==a.x.k,c={...stCtx(L.t,W),AW,P:esc(L.n),pos:esc(L.p),T:tn(L.t),ln:esc(L.ln),chg,Pp:esc(a.x.n),u:!!L.u};
    if(chg){a.x={k:L.k,n:L.n,p:L.p};a.t=L.t}a.ln=`${c.P} (${c.T}) leads the ${AW} race`;
    if(chg||stDue(a,W,4))C.push({a,ph:'u',pri:chg?54+(c.u?10:0):14,c})}
  if(AW&&reg&&wn>=5&&!stOpen('awd').length&&!S.st.d.some(d=>d.k==='awd')){const L=S.aw.wl&&S.aw.wl[0];
    if(L){const c={...stCtx(L.t,W),AW,P:esc(L.n),pos:esc(L.p),T:tn(L.t),ln:esc(L.ln),u:!!L.u},a=stNew('awd',L.t,W,{k:L.k,n:L.n,p:L.p});a.o='aw'+S.yr;a.ln=`${c.P} (${c.T}) leads the ${AW} race`;C.push({a,ph:'o',pri:36+(c.u?14:0),c})}}
  return stChoose(W,C,2)}

// Late pass: after this week's recruiting, the new rankings and (after title week) the playoff field.
function stLatePass(W){const C=[],u=S.u,rc=recs(),max=2;
  /* Recruit battle */
  const nmOf=p=>esc(p.f+' '+p.l),Pof=p=>`${p.st}-star ${esc(p.p)} ${nmOf(p)}`,top=p=>{let b=null,v=-1;for(const k in p.ci||{})if(+k!==u&&p.ci[k]>v){v=p.ci[k];b=+k}return{b,v}};
  for(const a of stOpen('rec')){const p=(S.pool||[]).find(x=>x.i===a.o);if(!p){S.st.a.splice(S.st.a.indexOf(a),1);continue}
    const X=a.x.r,tv=top(p),lead=(p.ui||0)>=((p.ci||{})[X]||0),c={...stCtx(u,W),U:tn(u),X:tn(X),P:Pof(p),nm:nmOf(p),pos:esc(p.p),st:p.st,stg:esc((RSTG[p.sg]||'list').toLowerCase()),lead,flip:lead!==a.x.ld,stgUp:p.sg>a.x.sg,wks:W.key-a.w0+1};
    a.ln=`${c.nm} (${c.st}-star ${c.pos}): ${lead?'you lead':tn(X)+' lead'}`;
    if(p.cm!=null){c.why=p.cm===u?'won':p.cm===X?'lost':'other';c.Z=tn(p.cm);C.push({a,ph:'p',pri:90,c})}
    else if(p.lo){c.why='out';C.push({a,ph:'p',pri:86,c})}
    else{const big=c.flip||c.stgUp;if(big||stDue(a,W,3))C.push({a,ph:'u',pri:big?56:16,c});a.x.ld=lead;a.x.sg=p.sg;if(tv.b!=null&&tv.b!==X&&tv.v>((p.ci||{})[X]||0)*1.15){a.x.r=tv.b}}}
  if(W.ph==='reg'&&!stOpen('rec').length&&S.st.d.filter(d=>d.k==='rec').length<3){
    const L=(S.pool||[]).filter(p=>p.b&&p.cm==null&&!p.lo&&!p.tp&&p.st>=3&&p.sg>=1&&!stHad('rec',p.i)).map(p=>({p,...top(p)})).filter(x=>x.b!=null&&x.v>=.7*(x.p.ui||0)&&(x.p.ui||0)>=.25*th(x.p)).sort((x,y)=>y.p.st-x.p.st||(y.p.ui||0)-(x.p.ui||0));
    const x=L[0];if(x){const p=x.p,lead=(p.ui||0)>=x.v,a=stNew('rec',u,W,{r:x.b,ld:lead,sg:p.sg});a.o=p.i;
      const c={...stCtx(u,W),U:tn(u),X:tn(x.b),P:Pof(p),nm:nmOf(p),pos:esc(p.p),st:p.st,stg:esc((RSTG[p.sg]||'list').toLowerCase()),lead};a.ln=`${c.nm}: ${lead?'you lead':c.X+' lead'}`;C.push({a,ph:'o',pri:50,c})}}
  /* Bubble watch (user, committee ranking) */
  const cr=S.cr&&S.cr[u];
  for(const a of stOpen('bub')){const c={...stCtx(u,W),cr,rec:stRec(u,rc),mv:(a.n||cr)-cr,wks:W.key-a.w0+1};
    if(Array.isArray(S.seed)&&S.seed.length&&W.ph==='ccg'){c.sd=seedOf(u);c.in=c.sd>0;C.push({a,ph:'p',pri:88,c});continue}
    if(W.ph!=='reg'||!cr)continue;a.n=cr;a.ln=`${c.T} No. ${cr} in the committee ranking`;
    if(cr>=24){c.gone=1;C.push({a,ph:'p',pri:70,c})}else if(c.mv||stDue(a,W,2))C.push({a,ph:'u',pri:Math.abs(c.mv)>=2?48:24,c})}
  if(W.ph==='reg'&&cr>=9&&cr<=16&&crPub()&&!stOpen('bub').length&&!stHad('bub',u)){const a=stNew('bub',u,W);a.n=cr;const c={...stCtx(u,W),cr,rec:stRec(u,rc)};a.ln=`${c.T} No. ${cr} in the committee ranking`;C.push({a,ph:'o',pri:58,c})}
  /* Cinderella in the playoff field */
  if(W.ph==='ccg'&&Array.isArray(S.seed))for(const a of stOpen('cin')){const sd=seedOf(a.t);if(sd>0)C.push({a,ph:'p',pri:86,c:{...stCtx(a.t,W),rec:stRec(a.t,rc),sd,why:'po'}})}
  // a late card gets a slot only if the week still has one (payoffs always do)
  return stChoose(W,C,max)}

// Season over: every open arc pays off with the final facts.
function stSeasonEnd(W,off){const C=[],u=S.u,rc=recs(),champ=off&&off.champ;
  for(const a of S.st.a.slice()){const c={...stCtx(a.t,W),rec:stRec(a.t,rc)};
    if(a.k==='unb'&&rc[a.t].l===0){Object.assign(c,{perf:1,n:rc[a.t].w,ch:champ===a.t,fin:(S.cch||[]).includes(a.t)?'Conference champions, too.':'A record to remember.'});C.push({a,ph:'p',pri:90,c})}
    else if(a.k==='hot'){if(a.t===u){c.why=off&&off.fired?'fired':'safe';c.sec=S.coach.sec}else c.why='end';C.push({a,ph:'p',pri:a.t===u?92:60,c})}
    else if(a.k==='cin'){c.why='end';C.push({a,ph:'p',pri:62,c})}
    else if(a.k==='rec'){const p=(S.pool||[]).find(x=>x.i===a.o);if(p){Object.assign(c,{U:tn(u),X:tn(a.x.r),P:`${p.st}-star ${esc(p.p)} ${esc(p.f+' '+p.l)}`,nm:esc(p.f+' '+p.l),pos:esc(p.p),st:p.st,lead:(p.ui||0)>=((p.ci||{})[a.x.r]||0)});
      c.why=p.cm!=null?(p.cm===u?'won':p.cm===a.x.r?'lost':'other'):'open';c.Z=p.cm!=null?tn(p.cm):'';C.push({a,ph:'p',pri:70,c})}}
    else if(a.k==='duel'){Object.assign(c,{A:tn(a.t),B:tn(a.o),cf:esc(cfn(a.x.cf)),ra:rc[a.t].cw+'-'+rc[a.t].cl});C.push({a,ph:'p',pri:40,c})}}
  stChoose(W,C,4);
  for(const a of S.st.a.splice(0))S.st.d.push({i:a.i,k:a.k,t:a.t,s:a.s,end:W.key,h:''})}

/* ----- plumbing ----- */
function stReset(){const st=S.st;st.prev=Object.keys(st.used||{});st.used={};st.y=S.yr;st.a=[];st.d=[];st.h={};st.wk=null;st.late=null}
function stWeek(){return{y:S.yr,ph:S.ph,wk:S.wk,key:S.wkey,lab:esc(typeof roundName==='function'?roundName():'this week'),c:[]}}
const stW=(wk,extra)=>({...wk,cards:wk.c,rk:S.rk||{},rc:recs(),gs:[],...extra});
// Run the late pass still owed for the last round (pool, rankings and field are final until the next round is played).
function stSync(){const st=S&&S.st;if(!st||!st.late)return;const L=st.late;st.late=null;if(!st.wk||st.wk.key!==L.key||st.y!==S.yr)return;
  try{stLatePass(stW(st.wk))}catch(e){if(typeof console!=='undefined')console.error('stories',e)}}
on('roundDone',()=>{if(!S||!S.st)return;stSync();if(S.st.y!==S.yr)stReset();
  const wk=stWeek();S.st.wk=wk;try{stGamePass(stW(wk,{gs:roundGames().filter(g=>g.hs!=null)}))}catch(e){if(typeof console!=='undefined')console.error('stories',e)}
  S.st.late={key:wk.key}});
on('endSeason',off=>{if(!S||!S.st)return;stSync();const wk=S.st.wk;if(!wk||wk.y!==S.yr)return;try{stSeasonEnd(stW(wk),off)}catch(e){if(typeof console!=='undefined')console.error('stories',e)}});
on('newSeason',()=>{if(S&&S.st)stReset()});
onUpgrade(S=>{const st=S.st||(S.st={});st.y??=S.yr;st.a??=[];st.d??=[];st.h??={};st.used??={};st.prev??=[];st.wk??=null;st.late??=null;st.n??=0});

/* ----- views: cards on the first recap page, one line on the hub ----- */
function stCardsFor(sh){stSync();const w=S.st&&S.st.wk;if(!w||!sh||w.y!==sh.yr||w.ph!==sh.ph||w.wk!==sh.wk)return[];return w.c}
function stCards(sh){try{const L=stCardsFor(sh);if(!L.length)return '';
  return `<div class="lab shl">Storylines</div><div class="st-cs">${L.map((x,i)=>`<div class="st-c st-${x.ph}" style="--dl:${(.15+i*.18).toFixed(2)}s;--uc:${esc(T(x.t).c1)}">${badge(x.t,38)}<div class="grow"><div class="st-k"><span class="tag ${x.ph==='p'?'y':x.ph==='o'?'t':''}">${esc(STK[x.k])}</span><span class="st-ph">${x.ph==='o'?'New story':x.ph==='p'?'Final chapter':'Chapter '+x.stg}</span></div><div class="st-h">${x.h}</div><div class="st-s">${x.s}</div></div></div>`).join('')}</div>`}catch(e){return ''}}
function stHub(){try{stSync();const st=S.st;if(!st||S.ph==='off')return '';const u=S.u;
  const A=st.a.slice().sort((x,y)=>((y.t===u||y.k==='rec'||y.k==='bub')-(x.t===u||x.k==='rec'||x.k==='bub'))||y.lw-x.lw);
  let k,line;if(A.length&&A[0].ln){k=A[0].k;line=A[0].ln}else{const c=st.wk&&st.wk.y===S.yr&&st.wk.c[0];if(!c)return '';k=c.k;line=c.h}
  const more=A.length-(A.length&&A[0].ln?1:0);
  return `<div class="card st-hub" role="note"><span class="lab">${ico('megaphone',15)} Storylines</span><span class="grow"><b>${esc(STK[k])}</b> ${line}</span>${more>0?`<span class="tag">+${more}</span>`:''}</div>`}catch(e){return ''}}

const STCSS=`.st-cs{display:grid;gap:8px}
.st-c{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:14px;background:linear-gradient(100deg,color-mix(in srgb,var(--uc) 30%,var(--pn2)),var(--pn) 72%);border:1px solid var(--ln2);animation:upsIn .45s var(--dl,0s) var(--ease) both}
.st-c.st-p{border-color:color-mix(in srgb,var(--gold) 45%,var(--ln2))}
.st-c .badge{flex:none;margin-top:2px}.st-c .grow{min-width:0}
.st-k{display:flex;align-items:center;gap:8px}.st-k .tag{height:20px;font-size:11.5px;padding:0 6px}
.st-ph{font:700 11px/1 var(--d);text-transform:uppercase;letter-spacing:.12em;color:var(--mu)}
.st-h{margin-top:6px;font:800 19px/1.08 var(--d);text-transform:uppercase;letter-spacing:.01em}
.st-s{margin-top:4px;font-size:13px;line-height:1.3;color:#c7d3cc}
.st-hub{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 12px;margin-top:10px;font-size:14px}
.st-hub .lab{flex:none;display:flex;align-items:center;gap:6px;color:var(--gold)}
.st-hub .grow{min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25;color:var(--mu)}
.st-hub .grow b{color:var(--ink);font:700 14px/1 var(--d);text-transform:uppercase;letter-spacing:.04em;margin-right:4px}
@media (prefers-reduced-motion:reduce){.st-c{animation:none}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=STCSS;document.head.appendChild(st)}
