/* ---------- coordinators lite (backlog #15) ----------
   Two named assistants, an offensive and a defensive coordinator. Each has one archetype and two perks, all
   visible before you hire. Their effects feed the same keys the head coach uses, through coachBonus (wrapped
   once below), so they only ever touch the user's own team: game-day rating points, development, recruiting.
   State: S.staff, created only by the onUpgrade below (safe on v1 saves at any phase).
     oc, dc  {n,ar,pk:[k,k],lvl,xp,sal,y0} or null while the chair is empty. lvl 1-5, xp = wins toward the next
             level, sal = yearly salary (paid from the budget when a season starts), y0 = first season on staff.
     cand    {y,oc:[..3],dc:[..3]} the offseason candidates for season y+1 (made at season end)
     gone    [{sd,n,t,y}] coordinators hired away this offseason (cleared when the next season starts)
     tree    [{n,sd,t,y}] former assistants who became head coaches: the coaching tree, a small pitch bonus
     paid    the season whose salaries have been paid
   Flow: wins level them up. After a 9+ win season one of them may be hired as a head coach somewhere (the
   carousel board shows it). The "Coordinators" offseason step offers three candidates per chair. An empty chair
   is filled from within when the next season starts, so nothing breaks if the step is skipped. */
const STF_SD={oc:'Offensive coordinator',dc:'Defensive coordinator'},STF_MAX=5,STF_POACH_W=9;
const STF_AR={
  call:{n:'Play-caller',ic:'list',fx:{oc:{gameOff:.4},dc:{gameDef:.4}}},
  dev:{n:'Developer',ic:'team',fx:{oc:{growth:.04},dc:{growth:.04}}},
  rec:{n:'Recruiter',ic:'recruit',fx:{oc:{recruitHours:3},dc:{recruitHours:3}}}};
const STF_PK={ // s: o = offense only, d = defense only, b = either chair
  run:{s:'o',n:'Ground Game',fx:{gameRun:.4}},air:{s:'o',n:'Air Attack',fx:{gamePass:.4}},
  scr:{s:'o',n:'Opening Script',fx:{gameOff:.25}},qb:{s:'o',n:'Young Guns',fx:{growthYoung:.05}},
  wall:{s:'d',n:'Run Stuffers',fx:{gameDefRun:.4}},nofly:{s:'d',n:'No-Fly Zone',fx:{gameDefPass:.4}},
  plan:{s:'d',n:'Game Plan',fx:{gameDef:.25}},pups:{s:'d',n:'Scout Team',fx:{growthYoung:.05}},
  ice:{s:'b',n:'Cool Head',fx:{composure:.4}},riv:{s:'b',n:'Rivalry Fire',fx:{rivalry:.4}},
  stage:{s:'b',n:'Big Stage',fx:{post:.4}},road:{s:'b',n:'Road Miles',fx:{recruitHours:2}},
  close:{s:'b',n:'Living Room Closer',fx:{recruitPitch:.03}},host:{s:'b',n:'Campus Host',fx:{visit:.06}},
  iron:{s:'b',n:'Weight Room',fx:{growth:.03}}};
const STF_TX={recruitHours:v=>`+${stfNum(v)} recruiting hours a week`,visit:v=>`+${stfPct(v)}% from campus visits`,recruitPitch:v=>`+${stfPct(v)}% interest from pitches`,
  growth:v=>`+${stfPct(v)}% offseason development`,growthYoung:v=>`+${stfPct(v)}% development for underclassmen`,
  gameOff:v=>`+${stfNum(v)} rating on offense`,gameRun:v=>`+${stfNum(v)} rating on run plays`,gamePass:v=>`+${stfNum(v)} rating on pass plays`,
  gameDef:v=>`+${stfNum(v)} rating on defense`,gameDefRun:v=>`+${stfNum(v)} rating against the run`,gameDefPass:v=>`+${stfNum(v)} rating against the pass`,
  composure:v=>`+${stfNum(v)} rating in a close fourth quarter`,rivalry:v=>`+${stfNum(v)} rating in rivalry games`,post:v=>`+${stfNum(v)} rating in the postseason`};
const stfNum=v=>String(Math.round(v*100)/100),stfPct=v=>String(Math.round(v*1000)/10);
const stfMul=l=>1+.15*(cl(l||1,1,STF_MAX)-1);      // level 5 is worth 1.6x level 1
const stfNeed=l=>6+2*l;                            // wins to go from level l to l+1 (8, 10, 12, 14)
const stfTree=()=>Math.min(3,((S.staff||{}).tree||[]).length)*.02; // recruiting pitch bonus from the coaching tree
// One coordinator's effects as [[key,value,source]], at his current level. sd = 'oc' or 'dc'.
function stfFx(c,sd){const out=[];if(!c)return out;const m=stfMul(c.lvl),A=STF_AR[c.ar];
  const add=(fx,src)=>{for(const k in fx)out.push([k,k==='recruitHours'?Math.round(fx[k]*m):Math.round(fx[k]*m*1000)/1000,src])};
  if(A)add(A.fx[sd]||{},A.n);for(const k of c.pk||[])if(STF_PK[k])add(STF_PK[k].fx,STF_PK[k].n);return out}
function staffBonus(k){const st=S&&S.staff;if(!st)return 0;let v=0;
  for(const sd of['oc','dc'])for(const f of stfFx(st[sd],sd))if(f[0]===k)v+=f[1];
  if(k==='recruitPitch')v+=stfTree();return v}
// The one wrap: everything that reads coachBonus now also gets the staff.
const coachBonus0=coachBonus;
coachBonus=function(k){return coachBonus0(k)+staffBonus(k)};
const stfPayroll=()=>['oc','dc'].reduce((s,sd)=>s+((S.staff[sd]||{}).sal||0),0);
const stfCap=()=>Math.max(20,Math.round(schoolBudget(S.u)*.3))+(typeof stCapAdj==='function'?stCapAdj():0); // what the AD lets you spend on two coordinators (74-stafftree: what the one staff cap leaves them)
// Recruiting hours follow the staff the way they follow abilities: change the staff, move this week's hours.
function stfHrs(fn){const h0=staffBonus('recruitHours'),r=fn(),d=Math.round(staffBonus('recruitHours')-h0);if(d&&S.hrs!=null)S.hrs=Math.max(0,S.hrs+d);return r}
function stfName(){const st=S.staff||{},C=S.cc2||{},used=new Set([S.coach&&S.coach.n]);
  for(const sd of['oc','dc']){if(st[sd])used.add(st[sd].n);for(const c of (st.cand&&st.cand[sd])||[])used.add(c.n)}
  for(const h of Object.values(C.hc||{}))used.add(h.n);for(const f of C.fa||[])used.add(f.n);
  for(let i=0;i<40;i++){const n=pick(FN)+' '+pick(LN);if(!used.has(n))return n}return pick(FN)+' '+pick(LN)}
const stfPerks=sd=>Object.keys(STF_PK).filter(k=>STF_PK[k].s==='b'||STF_PK[k].s===sd[0]);
function stfMake(sd,lvl,ar){return{n:stfName(),ar:ar||pick(Object.keys(STF_AR)),pk:shuf(stfPerks(sd)).slice(0,2),lvl,xp:0,sal:3+4*lvl+ri(0,2),y0:S.yr+1}}
// The assistants a school starts with: named from the school, level 1, cheap. No random numbers, so an old save
// always upgrades to the same two men.
function stfDefault(sd,u){const o=sd==='oc',i=u*(o?11:19)+(o?2:9);
  return{n:FN[i%FN.length]+' '+LN[(i*7+(o?3:17))%LN.length],ar:'call',pk:o?[u%2?'run':'air','road']:[u%2?'nofly':'wall','iron'],lvl:1,xp:0,sal:5,y0:S.yr}}
// Three candidates per chair: a cheap one, a proven one and a star, one of each archetype.
function stfCands(){const st=S.staff,big=T(S.u).pr>=78?1:0,c={y:S.yr,oc:[],dc:[]};st.cand=c;
  for(const sd of['oc','dc']){const ars=shuf(Object.keys(STF_AR));[1,2,3+big].forEach((l,i)=>c[sd].push(stfMake(sd,l,ars[i])))}
  return c}
function stfHire(sd,i){const st=S.staff,L=st.cand&&st.cand[sd],c=L&&L[i];if(!c||S.ph!=='off')return false;
  if(stfPayroll()-((st[sd]||{}).sal||0)+c.sal>stfCap())return false;
  stfHrs(()=>{L.splice(i,1);st[sd]=c});news(`${tn(S.u)} hire ${esc(c.n)} as ${STF_SD[sd].toLowerCase()}.`);return true}
// A coordinator leaves to be a head coach: he takes an open job on the carousel board (or a small school makes
// room), and the user's coaching tree grows.
function stfLeave(sd){const st=S.staff,c=st[sd],u=S.u;if(!c)return null;const C=S.cc2,bd=C&&C.bd&&C.bd.y===S.yr?C.bd:null;let to=null;
  const rep=cl(Math.round(28+c.lvl*6+T(u).pr*.2),20,80);
  if(bd){try{const tk=new Set(bd.of.concat(bd.hold==null?[]:[bd.hold],[u]));
      let j=bd.j.filter(j=>!j.st&&!tk.has(j.id)&&T(j.id).pr<=T(u).pr+3).sort((a,b)=>T(b.id).pr-T(a.id).pr)[0];
      if(!j){const on=new Set(bd.j.map(q=>q.id)),t=shuf(S.T.filter(t=>t.id!==u&&!on.has(t.id)&&t.pr<=T(u).pr)).sort((a,b)=>a.pr-b.pr)[0];if(t)j=ccVacate(t.id,'f',recs()[t.id])}
      if(j){C.hc[j.id]={n:c.n,rep,y0:bd.y+1,bad:0};j.st=1;j.by=c.n;j.br=rep;j.fd=bd.d;j.tree=1;to=j.id;
        C.log.unshift({y:bd.y,t:j.id,o:j.o,n:c.n});if(C.log.length>60)C.log.length=60}}catch(e){to=null}}
  stfHrs(()=>{st[sd]=null});st.tree.unshift({n:c.n,sd,t:to,y:S.yr});if(st.tree.length>12)st.tree.length=12;
  (st.gone||(st.gone=[])).push({sd,n:c.n,t:to,y:S.yr});
  if(S.coach)S.coach.rep=cl((S.coach.rep||0)+2,0,100);
  const old=to!=null&&bd?bd.j.find(j=>j.id===to).o:''; // on the board it reads like every other carousel hire
  news(to!=null?`Carousel: ${tn(to)} hire ${esc(c.n)}, ${tn(u)}'s ${STF_SD[sd].toLowerCase()}, to replace ${esc(old)}. Your coaching tree grows.`:`Coaching tree: another school hires ${esc(c.n)}, ${tn(u)}'s ${STF_SD[sd].toLowerCase()}, as head coach.`);
  return{sd,n:c.n,t:to}}
// Odds that a coordinator is hired away. Zero unless the season had 9+ wins.
const stfPoachP=(c,o)=>!c||!o||o.w<STF_POACH_W?0:cl(.04+.04*c.lvl+(o.w-STF_POACH_W)*.025+(o.champ===S.u?.08:0),0,.45);
function stfPoach(o){const st=S.staff;if(!st||!o||o.w<STF_POACH_W)return null;
  for(const sd of shuf(['oc','dc']))if(st[sd]&&R()<stfPoachP(st[sd],o))return stfLeave(sd); // one a year at most
  return null}
function stfWin(){const st=S.staff;if(!st)return;
  for(const sd of['oc','dc']){const c=st[sd];if(!c||c.lvl>=STF_MAX)continue;c.xp=(c.xp||0)+1;
    if(c.xp>=stfNeed(c.lvl))stfHrs(()=>{c.xp-=stfNeed(c.lvl);c.lvl++;news(`${STF_SD[sd]} ${esc(c.n)} reaches level ${c.lvl}. His perks grow.`)})}}
function stfFill(){const st=S.staff;
  for(const sd of['oc','dc']){if(st[sd])continue;stfHrs(()=>{const L=(st.cand&&st.cand[sd])||[],c=L.slice().sort((a,b)=>a.sal-b.sal)[0];
      st[sd]=c&&stfPayroll()+c.sal<=stfCap()?c:{...stfDefault(sd,S.u),n:stfName(),y0:S.yr}});
    news(`${tn(S.u)} promote ${esc(st[sd].n)} to ${STF_SD[sd].toLowerCase()}.`)}}
on('userGameDone',(gm,g,won)=>{if(won)stfWin()});
on('newSeason',()=>{const st=S.staff;if(!st)return; // a brand-new dynasty gets its staff from the upgrade, after this
  stfFill();st.cand=null;st.gone=[];
  if(st.paid!==S.yr){st.paid=S.yr;const n=Math.min(stfPayroll(),Math.max(0,Math.round(S.pts||0)));if(n>0)spendBudget('coord',n)}});
// endSeason is hooked from the upgrade (first load), so it runs after the carousel has opened its board.
let stfHooked=0;
function stfEnd(o){const st=S.staff;if(!st||!o)return;st.gone=[];const p=stfPoach(o);stfCands();if(p)o.stf=p}
onUpgrade(s=>{const st=s.staff??={};
  st.oc=st.oc===undefined?stfDefault('oc',s.u):st.oc;st.dc=st.dc===undefined?stfDefault('dc',s.u):st.dc;
  st.cand??=null;st.gone??=[];st.tree??=[];st.paid??=s.yr;
  for(const sd of['oc','dc']){const c=st[sd];if(c){c.lvl=cl(c.lvl|0||1,1,STF_MAX);c.xp??=0;c.sal??=5;c.pk??=[];c.y0??=s.yr;if(!STF_AR[c.ar])c.ar='call'}}
  if(s.ph==='off'&&s.off&&(!st.cand||st.cand.y!==s.yr))stfCands(); // a save from before coordinators, loaded in the offseason
  if(!stfHooked){stfHooked=1;on('endSeason',stfEnd)}
  if(typeof offStep==='function')offStep({k:'staff',n:'Coordinators',at:95,v:stfStepView})});

/* ----- views ----- */
const stfIni=n=>esc(String(n||'').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase());
const stfPerkRows=(c,sd)=>`<ul class="stf-pk">${stfFx(c,sd).map(f=>`<li><b>${esc(f[2])}</b><span>${STF_TX[f[0]]?STF_TX[f[0]](f[1]):''}</span></li>`).join('')}</ul>`;
function stfCard(c,sd,o={}){const A=STF_AR[c.ar]||STF_AR.call,mx=c.lvl>=STF_MAX;
  return `<div class="card stf ${o.on?'on':''}"><div class="stf-h"><div class="av stf-av">${stfIni(c.n)}</div><div class="grow"><div class="lab">${o.lab||STF_SD[sd]}</div><h3>${esc(c.n)}</h3>
    <span class="tag t">${ico(A.ic,13)} ${A.n}</span> <span class="tag">Level ${c.lvl}</span> <span class="tag y">${c.sal} a year</span></div></div>
  ${stfPerkRows(c,sd)}
  ${o.bar?`<div class="mrow"><span>${mx?'Top level':'Level '+(c.lvl+1)}</span><div class="meter y"><i style="width:${mx?100:cl((c.xp||0)/stfNeed(c.lvl)*100,0,100)}%"></i></div><b>${mx?'Max':(c.xp||0)+'/'+stfNeed(c.lvl)}</b></div><div class="mu sm" style="margin-top:4px">${mx?'He has nothing left to learn as an assistant.':'Wins level him up. Each level adds 15% to every perk.'}</div>`:''}${o.foot||''}</div>`}
const stfTotals=()=>{const t={};for(const sd of['oc','dc'])for(const f of stfFx(S.staff[sd],sd))t[f[0]]=(t[f[0]]||0)+f[1];return t};
function staffSeg(){const st=S.staff;if(!st)return '';const tot=stfTotals(),tr=st.tree||[],tb=stfTree(),w=S.ph==='off'&&S.off?S.off.w:recs()[S.u].w;
  const chair=sd=>st[sd]?stfCard(st[sd],sd,{bar:1}):`<div class="card stf vac"><div class="lab">${STF_SD[sd]}</div><h3>Chair open</h3><p class="mu sm" style="margin:4px 0 0">Hire a replacement in the offseason's Coordinators step, or someone is promoted from within.</p></div>`;
  return `${chair('oc')}${chair('dc')}
  <h2>What your staff adds <span class="tag y" style="margin-left:auto">${stfPayroll()} of ${stfCap()} payroll</span></h2><div class="card"><ul class="stf-pk tot">${Object.keys(tot).map(k=>`<li><span>${STF_TX[k]?STF_TX[k](tot[k]):''}</span></li>`).join('')||'<li><span>No coordinators on staff.</span></li>'}</ul>
  <p class="mu sm" style="margin:8px 0 0">These stack with your own archetype and abilities. Salaries come out of the program fund when the season starts.</p></div>
  <h2>Coaching tree${tb?` <span class="tag g" style="margin-left:auto">+${stfPct(tb)}% pitches</span>`:''}</h2>${tr.length?`<div class="list">${tr.map(x=>`<div class="li">${x.t!=null&&S.T[x.t]?badge(x.t,30):''}<div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${x.t!=null&&S.T[x.t]?'Head coach at '+tn(x.t):'Head coach elsewhere'}</div></div><span class="tag">${x.sd==='oc'?'OC':'DC'} to ${x.y}</span></div>`).join('')}</div>`
    :'<div class="card empty"><p class="mu" style="margin:0">No assistant of yours has become a head coach yet.</p></div>'}
  <p class="mu sm">After a season with ${STF_POACH_W} or more wins, another school may hire one of your coordinators as its head coach. Each one who goes adds 2% to your recruiting pitches (up to 6%) and 2 reputation.${S.ph!=='off'?` You have ${w} win${w===1?'':'s'} this season.`:''}</p>`}
function stfStepView(o,nx){const st=S.staff;if(!st)return nx();if(!st.cand||st.cand.y!==S.yr)stfCands();
  const gone=st.gone||[],sd=UI.stfSd==='dc'||UI.stfSd==='oc'?UI.stfSd:(gone[0]&&!st[gone[0].sd]?gone[0].sd:!st.oc?'oc':!st.dc?'dc':'oc'),cur=st[sd],pay=stfPayroll(),cap=stfCap(),L=st.cand[sd]||[];
  const lost=gone.map(x=>`<div class="ev stf-gone"><div class="lab">${ico('phone',16)} Hired away</div><h3>${esc(x.n)} is a head coach now</h3><p>${x.t!=null&&S.T[x.t]?tn(x.t)+' gave':'Another school gave'} your ${STF_SD[x.sd].toLowerCase()} his own program after your ${o.w}-win season. Your coaching tree grows: recruiting pitches now land ${stfPct(stfTree())}% harder and your reputation is up 2.</p></div>`).join('');
  const now=cur?stfCard(cur,sd,{on:1,lab:cur.y0>S.yr?'Hired for '+(S.yr+1):'On staff'})
    :`<div class="card stf vac"><div class="lab">${STF_SD[sd]}</div><h3>Chair open</h3><p class="mu sm" style="margin:4px 0 0">Pick one of the three below. If you leave it open, an assistant is promoted from within.</p></div>`;
  const cands=L.map((c,i)=>{const tot=pay-((cur||{}).sal||0)+c.sal,ok=tot<=cap;
    return stfCard(c,sd,{lab:['Up and comer','Proven hand','Big name'][Math.min(2,c.lvl-1)]||'Candidate',foot:`<button class="btn ${ok?'pri':''} wide stf-hire" data-a="stfhire" data-v="${sd}:${i}" ${ok?'':'disabled'}>${ok?(cur?'Hire and replace '+esc(cur.n.split(' ').pop()):'Hire'):'Over the payroll cap'}</button>`})}).join('');
  return `<h1>Your coordinators</h1><p class="mu" style="margin:0 0 12px">Every perk is on the card: what you see is what you get. Payroll for ${S.yr+1}: <b class="Gd">${pay}</b> of ${cap}.</p>${lost}
  <div class="seg">${['oc','dc'].map(k=>`<button class="${sd===k?'on':''}" data-a="stfsd" data-v="${k}">${k==='oc'?'Offense':'Defense'}${st[k]?'':' · open'}</button>`).join('')}</div>
  ${now}<h2>Candidates</h2>${cands||'<div class="card empty"><p class="mu" style="margin:0">No one else is available this year.</p></div>'}${nx()}`}
function stfAct(a,v){if(!S||!S.staff)return false;
  if(a==='stfsd'){UI.stfSd=v==='dc'?'dc':'oc';UI.anim=1;render();return true}
  if(a==='stfhire'){const [sd,i]=String(v).split(':');if(sd!=='oc'&&sd!=='dc')return true;const c=((S.staff.cand||{})[sd]||[])[+i];
    if(stfHire(sd,+i)){save();render();toast(`${c.n} joins your staff`)}else toast('That hire does not fit the payroll');return true}
  return false}
