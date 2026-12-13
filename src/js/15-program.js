/* ---------- coach, program and job security (workstream B) ----------
   Public API (other features call these; all are safe on old saves):
     addXP(n,reason)        give the coach XP (scaled by progression speed + abilities); returns XP added
     coachBonus(key)        summed effect of archetype + ability tree + program upgrades; 0 for unknown keys.
                            Recruiting: recruitHours (hours/week), visit, recruitPitch (+0.1 = +10% interest)
                            Development: growth, growthYoung (+0.1 = +10% offseason gains), injury (risk cut)
                            Game day (rating points): gameOff, gameDef, gameRun, gamePass, gameDefRun,
                            gameDefPass, composure (4th qtr, within 8), rivalry, post (postseason)
                            Program: budget, security, xp (multipliers)
     budget()               {total,spent,left,yearly} program funds this year (S.pts is the wallet)
     spendBudget(kind,amt)  pay from the wallet; true if paid (kind e.g. 'nil','recruitNil','fac')
     setting(k)             league setting: diff 0-3, clk 0-2, fire 0/1, portal (max incoming, 99 = no cap), prog
     adGoals()              this season's AD goals with live status [{k,f,tx,pr,st}] (st 1 met, -1 missed, 0 open)
   State: S.coach.{ar,rg,xp,lvl,cp,ab,unl,t5,sx,xpl}, S.set, S.bud, S.ad, S.gh, T(id).adt */
const ARCH={
  rec:{n:'Recruiter',h:'+8 recruiting hours a week. Pitches and campus visits land harder.',fx:{recruitHours:8,visit:.15,recruitPitch:.06}},
  mot:{n:'Motivator',h:'Players develop faster and stay composed late in close games.',fx:{growth:.12,composure:1.5,rivalry:.5}},
  tac:{n:'Tactician',h:'A small rating boost on both sides of the ball every Saturday.',fx:{gameOff:.8,gameDef:.8}},
  mag:{n:'Talent Magnet',h:'Elite closer on the trail: more hours, stronger visits and pitches.',fx:{recruitHours:12,visit:.25,recruitPitch:.1,growth:.04},un:'Sign two top-5 classes',ok:c=>(c.t5||0)>=2,pg:c=>Math.min(c.t5||0,2)+'/2'},
  big:{n:'Big Game Coach',h:'Shines in rivalry games, the postseason and tight finishes.',fx:{post:1.5,rivalry:1.2,composure:1.5,gameOff:.5,gameDef:.5},un:'Win four bowl games',ok:c=>(c.bw||0)>=4,pg:c=>Math.min(c.bw||0,4)+'/4'},
  arc:{n:'Program Architect',h:'Builds everything: growth, budget, recruiting and game day.',fx:{growth:.14,budget:.15,gameOff:.6,gameDef:.6,recruitHours:5,security:.2},un:'Win two national titles',ok:c=>(c.nt||0)>=2,pg:c=>Math.min(c.nt||0,2)+'/2'}};
const AX=['Recruiting','Development','Offense','Defense','Game day','Program'];
const ABIL=[
  {k:'silver',c:0,n:'Silver Tongue',h:'+4% interest from every pitch and call',max:4,fx:{recruitPitch:.04}},
  {k:'road',c:0,n:'Road Warrior',h:'+3 recruiting hours a week',max:4,fx:{recruitHours:3}},
  {k:'host',c:0,n:'Gracious Host',h:'+7% from campus visits',max:4,fx:{visit:.07}},
  {k:'iron',c:1,n:'Iron Program',h:'+5% offseason development',max:4,fx:{growth:.05}},
  {k:'mentor',c:1,n:'Mentor',h:'+6% development for freshmen and sophomores',max:4,fx:{growthYoung:.06}},
  {k:'sci',c:1,n:'Sports Science',h:'Fewer and shorter injuries',max:3,fx:{injury:.1}},
  {k:'ground',c:2,n:'Ground Game',h:'+0.5 rating on run plays',max:4,fx:{gameRun:.5}},
  {k:'air',c:2,n:'Air Raid',h:'+0.5 rating on pass plays',max:4,fx:{gamePass:.5}},
  {k:'wall',c:3,n:'Run Wall',h:'+0.5 rating against the run',max:4,fx:{gameDefRun:.5}},
  {k:'cover',c:3,n:'Coverage Kings',h:'+0.5 rating against the pass',max:4,fx:{gameDefPass:.5}},
  {k:'ice',c:4,n:'Ice Water',h:'+0.6 rating in a close fourth quarter',max:4,fx:{composure:.6}},
  {k:'rivw',c:4,n:'Rivalry Week',h:'+0.7 rating in rivalry games',max:3,fx:{rivalry:.7}},
  {k:'stage',c:4,n:'Big Stage',h:'+0.6 rating in the postseason',max:3,fx:{post:.6}},
  {k:'fund',c:5,n:'Fundraiser',h:'+6% yearly budget',max:4,fx:{budget:.06}},
  {k:'pol',c:5,n:'Politician',h:'The AD forgives 10% more of a bad year',max:3,fx:{security:.1}},
  {k:'media',c:5,n:'Media Darling',h:'+5% coach XP',max:4,fx:{xp:.05}}];
const DIFF=[{n:'Rookie',h:'Your team plays a bit above its ratings',e:3},{n:'Starter',h:'A fair fight every week',e:0},{n:'All-League',h:'Opponents play up to you',e:-2.5},{n:'Legend',h:'Every Saturday is a war',e:-5}];
const CLK=[{n:'Full',m:1},{n:'Quick',m:1.5},{n:'Rapid',m:2.5}];
const PORT=[[0,'Off'],[3,'3'],[6,'6'],[10,'10'],[99,'No cap']],PSPD=[[1,'Normal'],[1.25,'1.25x'],[1.5,'1.5x']];
const SET0={diff:1,clk:0,fire:1,portal:6,prog:1,ups:2,inj:2,rrv:2,grw:2,cpa:2};
/* Sim sliders (career2): five plain 0-4 sliders on top of the difficulty level; 2 is Normal and changes nothing.
   sld(k) gives the multiplier for the current setting. Wired in 37-sliders.js (upsets, injuries, CPU play-calling),
   50-recruiting.js (rivals' interest growth) and 35-roster.js (growth). */
const SLD=[{k:'ups',n:'Upsets',h:'How often underdogs win around the league',lv:['Rare','Fewer','Normal','More','Wild'],m:[1.45,1.2,1,.82,.65]},
  {k:'inj',n:'Injuries',h:'How often players get hurt',lv:['Rare','Fewer','Normal','More','Brutal'],m:[.5,.75,1,1.3,1.6]},
  {k:'rrv',n:'Recruiting rivals',h:'How hard other schools chase your targets',lv:['Soft','Mild','Normal','Pushy','Ruthless'],m:[.82,.91,1,1.09,1.18]},
  {k:'grw',n:'Player growth',h:'How fast players develop in season and in the offseason',lv:['Slow','Slower','Normal','Faster','Fast'],m:[.8,.9,1,1.1,1.2]},
  {k:'cpa',n:'CPU aggression',h:'How often CPU coaches go for it on 4th down and take deep shots',lv:['Cautious','Careful','Normal','Bold','Reckless'],m:[-.6,-.3,0,.3,.6]}];
const sld=k=>{const d=SLD.find(x=>x.k===k);return d?d.m[cl(Math.round(+setting(k)),0,4)]??d.m[2]:1};
const ADT=[{n:'Patient',h:'Gives a rebuild time',thr:10,loss:1},{n:'Balanced',h:'Wants steady progress',thr:15,loss:1.5},{n:'Impatient',h:'Wants to win now',thr:22,loss:2.1}];
const SGR=['win','trad','pro','brand','atm','fac','aca','camp','conf','cpres','stab'];
const setting=k=>((S&&S.set)||SET0)[k]??SET0[k];
const adtFor=t=>t.pr>=82?(t.id%3?2:1):t.pr>=68?[1,1,2,0][t.id%4]:[0,0,1][t.id%3];
const adtOf=id=>T(id).adt??1;
const adName=id=>FN[(id*7+3)%FN.length]+' '+LN[(id*13+5)%LN.length];
/* ----- XP, levels, abilities ----- */
const xpAt=l=>120*(l-1)+20*(l-1)*l;
const lvlFor=xp=>{let l=1;while(xp>=xpAt(l+1))l++;return l};
const cpFor=l=>(l-1)+Math.floor(l/5);
function coachBonus(k){if(!S||!S.coach)return 0;const c=S.coach,ab=c.ab||{};let v=((ARCH[c.ar]||{}).fx||{})[k]||0;
  for(const a of ABIL)if(ab[a.k]&&a.fx[k])v+=a.fx[k]*ab[a.k];
  if(k==='growth')v+=.1*((S.up||{}).str||0)+(((S.T&&S.T[S.u]||{}).fac||3)-3)*.04;
  return v}
function addXP(n,why){if(!S||!S.coach||!(n>0))return 0;const c=S.coach;n=Math.round(n*(1+coachBonus('xp'))*(setting('prog')||1));c.xp=(c.xp||0)+n;c.sx=(c.sx||0)+n;
  (c.xpl||(c.xpl=[])).unshift({n,w:String(why||'XP'),y:S.yr});if(c.xpl.length>12)c.xpl.length=12;
  const l=lvlFor(c.xp);if(l>(c.lvl||1)){const g=cpFor(l)-cpFor(c.lvl||1);c.cp=(c.cp||0)+g;c.lvl=l;news(`${esc(c.n)} reaches coach level ${l}. +${g} coach point${g>1?'s':''}.`)}
  return n}
function buyAbility(k){const c=S.coach,a=ABIL.find(x=>x.k===k);if(!a)return false;const t=c.ab[k]||0;if(t>=a.max||(c.cp||0)<1)return false;c.cp--;c.ab[k]=t+1;if(a.fx.recruitHours)S.hrs+=a.fx.recruitHours;return true}
function setArch(k){const c=S.coach;if(!ARCH[k]||!c.unl.includes(k)||c.ar===k||c.arY===S.yr)return false;const h0=coachBonus('recruitHours');c.ar=k;c.arY=S.yr;S.hrs=Math.max(0,Math.round(S.hrs+coachBonus('recruitHours')-h0));return true}
/* ----- game day: difficulty + coach boosts (called from play()), quarter length (from tick()) ----- */
function gameEdge(g,o,d,oc){if(!S||!S.coach||!hasU(g))return 0;const b=coachBonus,us=o===S.u,run=oc==='ri'||oc==='ro',pass=oc==='ps'||oc==='pd'||oc==='pa';
  let x=(DIFF[setting('diff')]||DIFF[1]).e+(us?b('gameOff')+(run?b('gameRun'):pass?b('gamePass'):0):b('gameDef')+(run?b('gameDefRun'):pass?b('gameDefPass'):0));
  if(g.rv??(g.rv=(T(g.h).riv===g.a)?1:0))x+=b('rivalry');if(S.ph!=='reg')x+=b('post');
  if(g.q>=4&&Math.abs(g.s[g.h]-g.s[g.a])<=8)x+=b('composure');
  if(g.ytg<=20)x+=us?b('redZoneOff'):b('redZoneDef'); // coordinator perks (16-staff.js)
  return (us?1:-1)*x/10}
const clkMul=g=>g.quiet||!S||!hasU(g)?1:(CLK[setting('clk')]||CLK[0]).m;
/* ----- budget ----- */
const BUD={fac:{n:'Facilities',h:'Raises your facilities grade and speeds up development',max:5,lv:()=>T(S.u).fac||1,cost:l=>70*l},
  staff:{n:'Recruiting staff',h:'+6 recruiting hours every week',max:4,lv:()=>S.up.rec||0,cost:l=>55*(l+1)},
  equip:{n:'Strength & equipment',h:'+10% player development each offseason',max:4,lv:()=>S.up.str||0,cost:l=>55*(l+1)}};
function schoolBudget(id){return Math.round((70+teamPrestige(id)*28)*(S&&id===S.u?1+coachBonus('budget'):1)/5)*5}
function budget(){const b=(S&&S.bud)||{sp:0,al:0},left=Math.max(0,Math.round((S&&S.pts)||0));return{total:left+(b.sp||0),spent:b.sp||0,left,yearly:b.al||0}}
function spendBudget(kind,amt){amt=Math.round(amt);if(!S||!S.bud||!(amt>0)||(S.pts||0)<amt)return false;S.pts-=amt;S.bud.sp+=amt;S.bud.by[kind]=(S.bud.by[kind]||0)+amt;return true}
function buyUpgrade(k){const u=BUD[k];if(!u)return false;const l=u.lv();if(l>=u.max||!spendBudget(k,u.cost(l)))return false;if(k==='fac')T(S.u).fac=l+1;else if(k==='staff'){S.up.rec=l+1;S.hrs+=6}else S.up.str=l+1;return true}
function budgetYear(){const al=schoolBudget(S.u),carry=Math.min(Math.max(0,S.pts||0),Math.round(al*.5));S.pts=carry+al;S.bud={y:S.yr,g:S.yr,al,carry,sp:0,by:{}}}
/* ----- athletic director ----- */
const expW=id=>cl(6+(T(id).pr-62)/6,2.5,11.5);
// Harder difficulty levels lower what the AD expects (wins), so a Legend rebuild is judged fairly.
const diffExp=()=>[0,0,.5,1.1][setting('diff')]||0;
function clsRankNow(){if(!S.pool)return S.T.length;return classRank()}   // recruiting's ranking (CPU classes are rounded out to a full class)
function newAD(mid){const u=S.u,t=T(u),tp=adtOf(u),pr=t.pr,ex=Math.round(expW(u)),N=S.T.length,rv=t.riv!=null&&S.sch.flat().some(g=>g.rv&&hasU(g));
  const fw=cl(ex-1+(tp===2?1:0)-Math.round(diffExp()),2,10),F=[{k:'win',n:fw}],X=[{k:'win',n:Math.min(12,fw+2)}];
  if(rv)(pr>=76?F:X).push({k:'riv'});
  if(pr>=84){F.push({k:'rk',n:10});X.push({k:'po'},{k:'conf'})}else if(pr>=72){F.push({k:'rk',n:25},{k:'bowl'});X.push({k:'rk',n:10},{k:'conf'})}else{F.push({k:'bowl'});X.push({k:'rk',n:25})}
  const cn=Math.max(3,Math.round(N*(pr>=84?.12:pr>=72?.28:pr>=60?.45:.6)));F.push({k:'cls',n:cn});X.push({k:'cls',n:Math.max(3,Math.round(cn*.4))});
  X.push({k:'ppg',n:pr>=75?35:28},{k:'pa',n:pr>=75?17:22});if((t.fac||1)<5)X.push({k:'fac'});
  const g=[{...F[0],f:1}],used=new Set(['win']);const take=(L,f,n)=>{for(const x of shuf(L)){if(n<=0)break;if(used.has(x.k))continue;used.add(x.k);g.push({...x,f});n--}};
  take(F.slice(1),1,tp===0?0:1);take(X,0,3-g.length);
  const ad={y:S.yr,sid:u,g,rv:0,cm:[],mid:0,warn:0};
  if(mid){const rg=S.sch.flat().find(x=>x.rv&&hasU(x)&&x.hs!=null);if(rg)ad.rv=winner(rg)===u?1:-1;if(typeof commits==='function')ad.cm=commits().map(p=>p.i)}
  return ad}
function goalStat(g,F){const u=S.u,rc=recs()[u],gp=Math.max(1,rc.w+rc.l),fin=!!F||S.ph==='off',post=S.ph!=='reg'&&S.ph!=='ccg',rk=S.rk[u]||99,ad=S.ad||{};let tx='',pr='',st=0;
  const inPost=()=>{const reg=new Set([...S.sch.flat(),...(S.ccg||[])]);return allGames().some(x=>!reg.has(x)&&hasU(x))};
  switch(g.k){
    case'win':tx=`Win ${g.n} games`;pr=`${rc.w}/${g.n}`;st=rc.w>=g.n?1:fin?-1:0;break;
    case'riv':{const r=T(u).riv;tx=`Beat ${r!=null?T(r).n:'your rival'}`;st=ad.rv||(fin?-1:0);pr=st>0?'Won':st<0?'Lost':'Pending';break}
    case'rk':tx=`Finish in the top ${g.n}`;pr=rk<=25?'#'+rk:'NR';st=fin?(rk<=g.n?1:-1):0;break;
    case'conf':tx=`Win the ${cfn(T(u).cf)}`;st=post?((S.cch||[]).includes(u)?1:-1):0;pr=st>0?'Champs':st<0?'Missed':'Pending';break;
    case'po':tx='Make the playoff';st=post?((S.seed||[]).includes(u)?1:-1):0;pr=st>0?'In':st<0?'Out':'Pending';break;
    case'bowl':tx='Reach the postseason';st=post?(inPost()?1:-1):0;pr=st>0?'In':st<0?'Out':rc.w+' wins';break;
    case'cls':{const cr=F&&F.cls?F.cls:clsRankNow();tx=`Sign a top-${g.n} class`;pr='#'+cr;st=fin?(cr<=g.n?1:-1):0;break}
    case'ppg':tx=`Score ${g.n}+ points a game`;pr=rc.w+rc.l?(rc.pf/gp).toFixed(1):'–';st=fin?(rc.pf/gp>=g.n?1:-1):0;break;
    case'pa':tx=`Allow under ${g.n} points a game`;pr=rc.w+rc.l?(rc.pa/gp).toFixed(1):'–';st=fin?(rc.pa/gp<g.n?1:-1):0;break;
    case'fac':tx='Upgrade the facilities';st=S.bud&&S.bud.by.fac?1:fin?-1:0;pr=st>0?'Done':'Open';break}
  if(g.r!=null&&!F)st=g.r;
  return{k:g.k,f:g.f,tx,pr,st}}
function adGoals(){return S&&S.ad&&S.ad.sid===S.u?S.ad.g.map(g=>goalStat(g)):[]}
// Season-end review, called from endSeason before job offers. Returns the report stored in S.off.ad.
function adReview(dw,cc,champ,clsRank){const c=S.coach,ad=S.ad,A=ADT[adtOf(S.u)]||ADT[1],res=[];let d=Math.round(dw*2)+(cc?6:0)+(champ?20:0);
  if(ad&&ad.sid===S.u&&ad.y===S.yr)for(const g of ad.g){const s=goalStat(g,{cls:clsRank}),met=s.st===1;g.r=met?1:-1;res.push({...s,st:g.r,met});d+=g.f?(met?5:-Math.round(7*A.loss)):(met?8:0)}
  if(d<0)d=Math.round(d*(1-Math.min(.6,coachBonus('security'))));
  const b=c.sec;c.sec=cl(Math.round(c.sec+d),0,100);
  const fired=!!setting('fire')&&(c.ten||0)>=2&&c.sec<A.thr;
  return{b,a:c.sec,d,res,fired,tp:adtOf(S.u),hot:c.sec<30}}
const hotSeat=()=>!!setting('fire')&&(S.coach.ten||0)>=1&&S.coach.sec<30;
/* ----- my school: grade snapshots for trend arrows ----- */
function gradeSnap(id){const v={};for(const k of SGR)v[k]=gradeNum(id,k);return v}
function gradePrev(){return (S.gh||[]).find(h=>h.y<S.yr&&h.sid===S.u)}
/* ----- hooks ----- */
(gradeMods.home||(gradeMods.home=[])).push((id,ctx)=>S.coach&&id===S.u&&ctx&&ctx.rg!=null&&ctx.rg===S.coach.rg&&ctx.rg!==(T(id).rg??T(id).cf)?8:0);
(gradeMods.cpres||(gradeMods.cpres=[])).push(id=>S.coach&&id===S.u?Math.min(12,(S.coach.lvl||1)-1):0);
on('newSeason',()=>{const c=S.coach;c.sx=0;S.lastRes=null; // last year's bowl result should not headline week 0
  for(const t of S.T)t.adt??=adtFor(t);
  if(!S.bud||S.bud.g!==S.yr)budgetYear();if(!S.ad||S.ad.y!==S.yr||S.ad.sid!==S.u)S.ad=newAD();
  if(!S.gh.length)S.gh.push({y:S.yr-1,sid:S.u,v:gradeSnap(S.u)})});
on('userGameDone',(gm,g,won)=>{const c=S.coach,op=oth(gm,S.u),rk=S.rk[op]||99,my=S.rk[S.u]||99,A=ADT[adtOf(S.u)]||ADT[1];let x,d;
  if(won){x=30+(rk<=25?25:0)+(rk<=10?15:0)+(gm.rv?30:0)+(S.ph==='reg'?0:S.ph==='ccg'?60:S.ph==='po3'||S.ph==='p4'?150:gm.b||(S.ph==='po1'&&gm.n)?60:80);d=1+(rk<=25?1:0)+(gm.rv?2:0)}
  else{x=8;d=-((gm.rv?2:0)+(my<=25&&rk>25?1:0)+(A.loss>1?1:0))}
  if(gm.rv&&S.ad)S.ad.rv=won?1:-1;
  c.sec=cl(c.sec+d,0,100);const n=addXP(x,won?'Win vs '+T(op).n:'Loss vs '+T(op).n);if(S.lastRes)S.lastRes.xp=n;
  if(S.ad&&!S.ad.warn&&hotSeat()){S.ad.warn=1;news(`Hot seat: athletic director ${esc(adName(S.u))} is unhappy with the direction at ${tn(S.u)}.`);emit('hotSeat',{id:S.u,user:1,sec:c.sec,n:c.n})}});
on('roundDone',()=>{const ad=S.ad;if(!ad)return;
  if(typeof commits==='function'){let x=0;for(const p of commits())if(!ad.cm.includes(p.i)){ad.cm.push(p.i);x+=8*(p.st||2)}if(x)addXP(x,'Recruiting commits')}
  if(S.ph==='reg'&&S.wk===6&&!ad.mid&&ad.sid===S.u){ad.mid=1;const gs=adGoals(),ok=gs.filter(x=>x.st>=0).length;news(`Midseason check-in: AD ${esc(adName(S.u))} is ${S.coach.sec>=60?'pleased':S.coach.sec>=35?'watching closely':'losing patience'}. ${ok}/${gs.length} goals on track.`)}});
on('endSeason',o=>{const c=S.coach;
  if(o.cc)addXP(120,'Conference title');if(o.champ===S.u)addXP(250,'National title');
  if(o.clsRank<=5)addXP(140,'Top-5 recruiting class');else if(o.clsRank<=10)addXP(90,'Top-10 recruiting class');else if(o.clsRank<=25)addXP(45,'Top-25 recruiting class');
  for(const r of (o.ad&&o.ad.res)||[])if(r.met)addXP(r.f?60:110,'AD goal: '+r.tx);
  if(o.clsRank<=5)c.t5=(c.t5||0)+1;o.unl=[];
  for(const k in ARCH){const a=ARCH[k];if(a.ok&&!c.unl.includes(k)&&a.ok(c)){c.unl.push(k);o.unl.push(k);news(`New coach archetype unlocked: ${a.n}.`)}}
  o.xp=c.sx;S.gh=S.gh.filter(h=>h.y!==S.yr);S.gh.unshift({y:S.yr,sid:S.u,v:gradeSnap(S.u)});if(S.gh.length>6)S.gh.length=6});
// National signing day settles the class: the AD's class goal and the class XP are judged on the final rank,
// not on the commits held when the season ended.
const clsXP=r=>r<=5?140:r<=10?90:r<=25?45:0;
on('classFinal',(rank,r0)=>{const o=S.off,c=S.coach;if(!o||!(rank>0))return;r0=r0||rank;let xp=0;
  const dx=clsXP(rank)-clsXP(r0);if(dx>0)xp+=addXP(dx,`#${rank} recruiting class`);if(rank<=5&&r0>5)c.t5=(c.t5||0)+1;else if(rank>5&&r0<=5&&c.t5>0)c.t5--;
  const ad=o.ad,A=ADT[(ad&&ad.tp)??adtOf(S.u)]||ADT[1];
  if(ad&&ad.res)for(const r of ad.res){if(r.k!=='cls')continue;const g=S.ad&&S.ad.sid===S.u&&S.ad.g.find(x=>x.k==='cls'),n=g?g.n:+((r.tx.match(/\d+/)||[0])[0]);if(!n)continue;
    const met=rank<=n;r.pr='#'+rank;if(met===!!r.met)continue;const w=r.f?5+Math.round(7*A.loss):8,d=met?w:-w;
    r.met=met;r.st=met?1:-1;if(g)g.r=r.st;c.sec=cl(c.sec+d,0,100);ad.d+=d;ad.a=c.sec;if(met)xp+=addXP(r.f?60:110,'AD goal: '+r.tx)}
  if(ad){const fired=!!setting('fire')&&(c.ten||0)>=2&&c.sec<A.thr;if(fired!==!!o.fired){o.fired=ad.fired=fired;const others=S.T.filter(t=>t.id!==S.u);
    o.offers=fired?shuf(others.filter(t=>t.pr<o.prB-4)).slice(0,3).map(t=>t.id):[];if(fired&&!o.offers.length)o.offers=shuf(others).slice(0,3).map(t=>t.id)}}
  if(xp)o.xp=(o.xp||0)+xp});
onUpgrade(s=>{const c=s.coach;
  s.up??={str:0,rec:0};s.up.str??=0;s.up.rec??=0;
  c.ar??=(s.up.rec>s.up.str?'rec':'mot');c.rg??=(T(s.u).rg??T(s.u).cf??0)%REG.length;c.unl??=['rec','mot','tac'];c.ab??={};c.t5??=0;c.xpl??=[];c.sx??=0;c.sec??=60;c.ten??=0;
  if(c.xp==null){c.xp=Math.round((c.w||0)*30+(c.nt||0)*250+(c.cc||0)*120+(c.bw||0)*60+(c.po||0)*80+(c.rw||0)*30);c.lvl=lvlFor(c.xp);c.cp=2+cpFor(c.lvl)}
  c.lvl??=lvlFor(c.xp);c.cp??=0;
  s.set??={};for(const k in SET0)s.set[k]??=SET0[k];
  for(const t of s.T)t.adt??=adtFor(t);
  s.gh??=[];const fresh=!s.sch||!s.sch.length;if(fresh)return;
  if(!s.bud)s.bud={y:s.yr,g:s.yr,al:schoolBudget(s.u),carry:0,sp:0,by:{}};
  if(!s.ad)s.ad=s.ph==='off'?{y:s.yr,sid:s.u,g:[],rv:0,cm:[],mid:1,warn:0}:newAD(true);
  if(!s.gh.length)s.gh.push({y:s.yr-1,sid:s.u,v:gradeSnap(s.u)})});
/* ----- new dynasty from the setup flow ----- */
function makeDraft(){const prev=S;try{newDynasty('Coach',0);return S}finally{S=prev}}
function startDynasty(su,sel,draft){const cu=su.cust||{},hx=x=>/^#[0-9a-f]{6}$/i.test(x||'')?x:'';
  newDynasty(su.n||'Coach',sel,{n:cu.n,m:cu.m,ab:cu.ab,c1:hx(cu.c1),c2:hx(cu.c2)});
  if(draft)for(const t of S.T){const o=draft.T[t.id];if(!o)continue;for(const k in o){const v=o[k];if(k==='id'||(v!=null&&typeof v==='object'))continue;if(t.id===sel&&['n','m','ab','c1','c2'].includes(k))continue;t[k]=v}}
  const c=S.coach;c.ar=ARCH[su.ar]?su.ar:'mot';c.rg=+su.rg||0;S.set={...SET0,...(su.set||{})};
  S.ros=genRoster(T(sel));if(S.rw)S.rw.pid0=S.pid;calcUR();upgradeSave(S);rankAll();S.prk={...S.rk};
  S.pts=20;budgetYear();S.ad=newAD();S.gh=[{y:S.yr-1,sid:S.u,v:gradeSnap(S.u)}];S.hrs=hrsWk();newEvent();
  S.news=S.news.filter(n=>!/season kicks off/.test(n));news(`${S.yr} season kicks off. ${tn(S.u)} open the year ranked ${S.rk[S.u]<=25?'#'+S.rk[S.u]:'outside the top 25'}.`)}
