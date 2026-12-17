// Living coaching carousel (backlog #14): seeded, headless. Usage: node tools/test-carousel.mjs
// Math.random is replaced by a seeded generator before the game loads, so every run plays the same seasons.
let seed=20261213;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const {T}=await import('./smoke.mjs');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
const HIRE=/^Carousel: .+ hire /;
const openIds=()=>T.S.cc2.bd.j.filter(j=>!j.st).map(j=>j.id);
const offersOpen=tag=>{const S=T.S,op=openIds();for(const id of S.off.offers){ok(op.includes(id),tag+': offer '+S.T[id].n+' is an open job');ok(id!==S.u,tag+': no offer from your own school')}
  const html=T.ccBoardView(S.off,()=>''),btn=[...html.matchAll(/data-a="(?:job|jbopen)" data-v="(\d+)"/g)].map(m=>+m[1]);ok(btn.length===S.off.offers.length&&btn.every(id=>op.includes(id)),tag+': every Take job button is an open job')};
const toCarousel=()=>{while(T.S.off.step<T.offSteps().length-1)T.act('next')};
const toOff=(each)=>{let g=0;while(T.S.ph!=='off'&&g++<400){if(each)each();if(T.uGame())T.act('sim');else T.completeRound()}};

// 1. Five simmed seasons, default loop only (the board is never touched): 6+ CPU changes a year reach the news.
T.newDynasty('Carousel Coach',20);ok(T.S.cc2&&Object.keys(T.S.cc2.hc).length===T.S.T.length,'every school has a head coach');
ok(T.S.T.every(t=>t.id===T.S.u||/^\S+ \S+$/.test(T.coachName(t.id))),'CPU coaches have names');ok(Object.values(T.S.cc2.hc).every(h=>h.rep>=5&&h.rep<=99),'and a reputation');
for(let y=0;y<5;y++){const yr=T.S.yr,seen=new Set(),grab=()=>{for(const n of T.S.news)if(HIRE.test(n))seen.add(n)};let taps=0,weeks=0;
  toOff(()=>{if(T.S.ph==='reg'&&T.uGame()){weeks++;taps++}});ok(taps===weeks,'one tap sims a week (interest never blocks the loop)');
  ok(T.S.cc2.bd.y===yr&&T.S.cc2.bd.j.length>=7,'board opens with 7+ jobs');offersOpen('y'+y+' day 1');
  const names0=Object.fromEntries(T.S.T.map(t=>[t.id,T.coachName(t.id)]));
  toCarousel();T.act(T.S.off.fired?'job':'stay',T.S.off.fired?String(T.S.off.offers[0]):undefined);grab();
  ok(T.S.yr===yr+1,'season rolls over');const chg=T.S.cc2.log.filter(l=>l.y===yr);
  ok(seen.size>=6,`${yr}: 6+ CPU coaching changes in the news (got ${seen.size})`);ok(chg.length===seen.size,'news matches the change log');
  for(const l of chg)if(l.t!==T.S.u)ok(T.coachName(l.t)===l.n&&(names0[l.t]!==l.n||T.S.cc2.bd.j.some(j=>j.id===l.t&&j.tree)),'the school really has a new coach'); // j.tree: the user's coordinator took the job the moment the board opened (16-staff.js)
  ok(T.S.cc2.bd.j.every(j=>j.st),'no job left open when the season starts');
  console.log(`${yr}: ${seen.size} coaching changes in the news, e.g. ${[...seen][0].replace(/&#39;/g,"'")}`)}
{const a=JSON.stringify(T.upgradeSave(T.S)),b=JSON.stringify(T.upgradeSave(JSON.parse(a)));ok(a===b,'upgrade is idempotent')}

// 2. The live board: three days, offers shrink, a filled job can never be taken.
let lost=0,shown=0;
for(let k=0;k<8;k++){T.newDynasty('Board Coach',30+k*5);for(const p of T.S.ros)p.o=Math.min(96,p.o+14);T.calcUR();toOff();toCarousel();const S=T.S,bd=S.cc2.bd;
  ok(/Day 1 of 3/.test(T.ccBoardView(S.off,()=>''))&&/data-a="ccday"/.test(T.ccBoardView(S.off,()=>'')),'board shows day 1 and a Next day button');
  const first=S.off.offers.slice();if(first.length)shown++;offersOpen('board day 1');
  for(let d=1;d<=3;d++){const open0=openIds().length,filled0=bd.j.filter(j=>j.st).length;T.act('ccday');ok(bd.d===d,'day advances');ok(bd.j.filter(j=>j.st).length>filled0||!open0,'jobs fill on day '+(d+1));offersOpen('board after tap '+d);
    for(const id of first)if(!openIds().includes(id)){ok(!S.off.offers.includes(id),'a filled job leaves the offers');const yr=S.yr;T.act('job',String(id));ok(T.S.yr===yr&&T.S.u!==id,'a filled job cannot be taken')}}
  ok(openIds().length===0,'a coach who stays sees every job fill by the last day');ok(!/data-a="ccday"/.test(T.ccBoardView(S.off,()=>'')),'no Next day after the last day');T.act('ccday');ok(bd.d===3,'no fourth day');
  if(first.length&&!S.off.offers.length)lost++;T.act('stay')}
ok(shown>=3&&lost===shown,`hesitation costs: offers were lost in ${lost}/${shown} dynasties that had any`);

// 3. A fired user always has an offer, on every day, and taking it works.
for(let k=0;k<12;k++){T.newDynasty('Fired Coach',k*6);for(const p of T.S.ros)p.o=Math.max(40,p.o-22);T.calcUR();
  toOff(()=>{T.S.coach.sec=0;T.S.coach.ten=3});const S=T.S;ok(S.off.fired,'user was fired');
  ok(S.off.offers.length>=1,'fired: at least one offer');offersOpen('fired day 1');ok(S.cc2.bd.j.some(j=>j.id===S.u),'the old job is on the board');toCarousel();
  const days=k%4;for(let d=0;d<days;d++){T.act('ccday');ok(S.off.offers.length>=1,'fired: still an offer after '+(d+1)+' day(s)');offersOpen('fired after tap '+(d+1))}
  ok(!/data-a="stay"/.test(T.ccBoardView(S.off,()=>'')),'a fired coach cannot stay');
  const old=S.u,to=S.off.offers[S.off.offers.length-1],yr=S.yr;T.act('job',String(to));ok(T.S.u===to&&T.S.yr===yr+1,'took the job');
  ok(T.coachName(to)==='Fired Coach'&&T.coachName(old)!=='Fired Coach'&&T.S.cc2.log.some(l=>l.y===yr&&l.t===old),'the old school hired someone else');ok(T.S.cc2.u===to,'carousel follows the user')}

// 4. In-season interest: only from week 10, only when overachieving, from a bigger school; listening costs security.
let calls=0,listened=0;
for(let k=0;k<10&&listened<3;k++){T.newDynasty('Hot Coach',40+k*3);for(const p of T.S.ros)p.o=Math.min(97,p.o+18);T.calcUR();const u=T.S.u;let card=null;
  toOff(()=>{const S=T.S,I=S.cc2.int,pend=I&&I.y===S.yr?I.s.filter(s=>s.st==='p'):[];
    if(S.ph==='reg'&&S.wk<10)ok(!pend.length&&!T.ccHubCard(),'no calls before week 10');
    ok(!I||I.s.length<=2,'at most two schools call');
    if(pend.length&&!card){card=pend[0];calls++;const h=T.ccHubCard();ok(/Listen/.test(h)&&/Not interested/.test(h)&&h.includes(S.T[card.id].n),'hub card with both answers');ok(/A bigger school is calling/.test(T.hubReport(T.recs())),'card is on the hub');
      ok(S.T[card.id].pr>=S.T[u].pr+3,'the caller is a bigger school');const sec=S.coach.sec=50;
      if(k%3===2){T.act('ccint',card.id+':n');ok(S.coach.sec===sec&&card.st==='n','saying no costs nothing')}
      else{T.act('ccint',card.id+':l');ok(S.coach.sec===sec-3&&card.st==='l','listening lowers security a little');listened++;T.act('ccint',card.id+':l');ok(S.coach.sec===sec-3,'only once')}}});
  if(card&&card.st==='l'&&!T.S.off.fired){ok(T.S.off.offers.includes(card.id),'the school you listened to makes an offer');offersOpen('listened')}
  
  T.act('next')}
ok(calls>=3&&listened>=2,`interest calls happened (${calls} calls, ${listened} listened)`);
// A team that is not overachieving hears nothing.
T.newDynasty('Cold Coach',3);for(const p of T.S.ros)p.o=Math.max(40,p.o-20);T.calcUR();toOff(()=>ok(!T.ccHubCard(),'no calls for a struggling coach'));
console.log('carousel tests OK');
