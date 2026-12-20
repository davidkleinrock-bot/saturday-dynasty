/* ---------- upgrades, projects and season spending: endless ways to spend the program fund ----------
   Everything here is bought from the one program fund (37b-fund.js, S.pts) and touches the user's school only, so CPU
   schools and league results never move. Three kinds of purchase:
   1. Upgrade tracks (SP_TR, area per SP_AREA). Every track is endless: tier t+1 costs c0 * 1.35^t and adds e0 * 0.8^t,
      so a track's total effect can never pass 5 * e0 (spEff) while its price keeps climbing. Tracks that continue
      something with a max (the five facility lines past level 4, Recruiting staff and Strength & equipment past 4, the
      school investments past level 3) open once that max is reached; nothing already owned changes.
   2. Projects: tracks with a build time (bld seasons, finished at the season start, spNew) and upkeep (up per tier a
      season, paid at the season start). Unpaid upkeep idles a track for that season (no effect); it is never lost.
      Luxury suites pay a yearly income (FUND_IN.suite).
   3. Season spending (SP_RC): small buys that reset each season, each round dearer (c0 * 1.5^n, a round cap).
   Effects go through existing hooks, measured from 0 so a save with nothing bought is unchanged: coachBonus
   (growth, visit, recruitPitch, recruitHours), dvM by position group, facInj/facRec/facPx, riskOf, gradeMods
   (fac, atm, aca, camp, trad, brand), GLE game-day edges (37-facilities.js), bstAttend capacity, bstMul.
   Hooks for other features: spCap() extra seats at the user's stadium, spAtm() stadium atmosphere points (both 0 by
   default), spEffK(k) any track's live effect.
   Settings: S.spd.auto (the AD spends surplus at each season start, off by default), S.spd.sw (reserve sweep: anything
   above it goes into the endowment at the season start, 0 = off by default).
   State: S.spd {t:{k:tier}, b:{k:{t,y}} builds (tier t done at the y season start), rc:{k:{y,n}}, idle:{k:y},
          auto, sw, log:[{y,tx,n}] newest first (24 kept), sch:{schoolId:{t,b,idle}}, ay (last auto year)}
   Public API: SP_TR, SP_RC, SP_AREA, spTier, spEff, spEffK, spCost, spNext, spCan, spBuy, spRc, spRcCost, spRcCan,
               spBest, spUpk, spSuite, spCap, spAtm, spAutoYear, spSweep. */
const SP_D=.8,SP_G=1.35,SP_RG=1.5;
const spPct=v=>{const x=v*100;return (x<10?x.toFixed(1):Math.round(x)).replace(/\.0$/,'')+'%'};
const spPts=v=>(Math.round(v*100)/100).toFixed(2).replace(/0$/,'');
const SP_AREA=[['fac','Facilities'],['pos','Position rooms'],['med','Medical'],['rec','Recruiting'],['gd','Game day'],['stf','Staff'],['stad','Stadium'],['camp','Campus'],['sch','School'],['ssn','This season']];
// e0 effect of the first tier; c0 first cost; w best-buy weight; bld build seasons; up upkeep per tier a season; rq() open?
const SP_TR=[
  // facilities past level 4 (the line's own effects stay; these add on top)
  {k:'f_wr',a:'fac',n:'Weight room',h:'Past level 4: more player growth',e0:.02,c0:200,w:1.3,rq:()=>facLv('wr')>=FAC_MAX,rqt:'Build the weight room to level 4 first',fx:v=>`+${spPct(v)} player growth`},
  {k:'f_tr',a:'fac',n:'Training & nutrition',h:'Past level 4: fewer injuries, faster recovery',e0:.03,c0:200,w:1.1,rq:()=>facLv('tr')>=FAC_MAX,rqt:'Build training & nutrition to level 4 first',fx:v=>`${spPct(v)} fewer injuries · wear recovers ${Math.round(v*50)} points faster`},
  {k:'f_ip',a:'fac',n:'Indoor practice',h:'Past level 4: more practice XP',e0:.03,c0:200,w:1,rq:()=>facLv('ip')>=FAC_MAX,rqt:'Build indoor practice to level 4 first',fx:v=>`+${spPct(v)} practice XP`},
  {k:'f_rl',a:'fac',n:'Recruiting lounge',h:'Past level 4: official visits land harder',e0:.03,c0:200,w:1,rq:()=>facLv('rl')>=FAC_MAX,rqt:'Build the recruiting lounge to level 4 first',fx:v=>`+${spPct(v)} interest from official visits`},
  {k:'f_st',a:'fac',n:'Stadium',h:'Past level 4: home edge and crowd',e0:.1,c0:200,w:1.2,rq:()=>facLv('st')>=FAC_MAX,rqt:'Build the stadium to level 4 first',fx:v=>`+${spPts(v)} rating on home snaps · Crowd grade +${Math.round(v*10)}`},
  {k:'b_str',a:'fac',n:'Strength & equipment',h:'Past level 4: offseason development',e0:.025,c0:150,w:1.2,rq:()=>(S.up.str|0)>=4,rqt:'Buy Strength & equipment to level 4 first',fx:v=>`+${spPct(v)} player growth`},
  {k:'b_rec',a:'rec',n:'Recruiting staff',h:'Past level 4: more recruiting hours',e0:1.5,c0:150,w:1.1,rq:()=>(S.up.rec|0)>=4,rqt:'Buy Recruiting staff to level 4 first',fx:v=>`+${Math.round(v)} recruiting hours a week`},
  // position rooms: development for one group (practice, game and offseason XP)
  {k:'r_qb',a:'pos',n:'Quarterback room',g:['QB'],e0:.02,c0:45,w:1.1,fx:v=>`+${spPct(v)} QB development`},
  {k:'r_rb',a:'pos',n:'Running backs room',g:['RB'],e0:.02,c0:40,w:.8,fx:v=>`+${spPct(v)} RB development`},
  {k:'r_wr',a:'pos',n:'Receivers room',g:['WR','TE'],e0:.02,c0:45,w:1,fx:v=>`+${spPct(v)} WR and TE development`},
  {k:'r_ol',a:'pos',n:'Offensive line room',g:['OL'],e0:.02,c0:45,w:1,fx:v=>`+${spPct(v)} OL development`},
  {k:'r_dl',a:'pos',n:'Defensive line room',g:['DL'],e0:.02,c0:45,w:1,fx:v=>`+${spPct(v)} DL development`},
  {k:'r_lb',a:'pos',n:'Linebackers room',g:['LB'],e0:.02,c0:40,w:.8,fx:v=>`+${spPct(v)} LB development`},
  {k:'r_db',a:'pos',n:'Secondary room',g:['CB','S'],e0:.02,c0:45,w:1,fx:v=>`+${spPct(v)} CB and S development`},
  {k:'r_kp',a:'pos',n:'Kicking room',g:['K','P'],e0:.03,c0:25,w:.5,fx:v=>`+${spPct(v)} K and P development`},
  // medical
  {k:'m_med',a:'med',n:'Sports medicine',h:'Doctors, scans and prevention',e0:.03,c0:60,w:1.1,fx:v=>`${spPct(v)} fewer injuries in practice and games`},
  {k:'m_reh',a:'med',n:'Rehab & recovery',h:'Injured players come back sooner',e0:.05,c0:55,w:1,fx:v=>`${spPct(v)} chance a week that an injury heals a week early`},
  {k:'m_nut',a:'med',n:'Nutrition & sports science lab',h:'Fresher legs every week',e0:.02,c0:50,w:.8,bld:1,up:1,fx:v=>`Wear recovers ${Math.round(v*100)} points faster a week`},
  // recruiting
  {k:'c_dep',a:'rec',n:'Recruiting department',h:'Analysts and assistants on the trail',e0:1.5,c0:60,w:1.2,fx:v=>`+${Math.round(v)} recruiting hours a week`},
  {k:'c_vis',a:'rec',n:'Hosted visits',h:'Bigger weekends for official visitors',e0:.03,c0:50,w:1,fx:v=>`+${spPct(v)} interest from official visits`},
  {k:'c_med',a:'rec',n:'Recruiting media',h:'Edits, graphics and a creative team',e0:.015,c0:60,w:1.1,fx:v=>`+${spPct(v)} interest from every pitch`},
  // game day
  {k:'g_ops',a:'gd',n:'Game-day operations',h:'Sideline tech, headsets, a smoother operation',e0:.06,c0:90,w:1.3,fx:v=>`+${spPts(v)} rating on every snap of your games`},
  {k:'g_anl',a:'gd',n:'Analytics department',h:'Fourth-down charts and opponent tendencies',e0:.08,c0:80,w:1.1,fx:v=>`+${spPts(v)} rating in a close second half`},
  {k:'g_trv',a:'gd',n:'Team travel',h:'Charter flights and better hotels',e0:.12,c0:50,w:.9,fx:v=>`+${spPts(v)} rating on the road`},
  // staff
  {k:'s_dev',a:'stf',n:'Staff development',h:'Clinics and visits for your assistants',e0:.6,c0:70,w:1.1,fx:v=>`Assistants under 85 gain about ${(Math.round(v*10)/10)} grade a season`},
  // stadium (projects)
  {k:'d_seat',a:'stad',n:'Seating expansion',h:'More seats, a bigger gate',e0:3000,c0:120,w:.6,bld:2,up:2,fx:v=>`+${(Math.round(v/100)*100).toLocaleString()} seats · Crowd +${Math.round(v/3000*.5*10)/10}`},
  {k:'d_box',a:'stad',n:'Luxury suites',h:'Pays the program fund every season',e0:12,c0:80,w:.9,bld:1,fx:v=>`+${Math.round(v)} to the program fund a season`},
  {k:'d_vb',a:'stad',n:'Video board',h:'Replays, hype videos, a louder building',e0:1.5,c0:70,w:.6,bld:1,up:1,fx:v=>`Crowd grade +${Math.round(v*10)/10} · gate +${Math.round(v*2)}%`},
  {k:'d_ss',a:'stad',n:'Student section',h:'Closer to the field, standing room',e0:1,c0:60,w:.8,bld:1,fx:v=>`Crowd grade +${Math.round(v*10)/10} · +${spPts(v*.05)} rating on home snaps`},
  {k:'d_lt',a:'stad',n:'Stadium lights',h:'Better lights for night games',e0:.8,c0:60,w:.6,bld:1,up:1,fx:v=>`Crowd grade +${Math.round(v*10)/10} · +${spPts(v*.1)} rating in home night games`},
  {k:'d_snd',a:'stad',n:'Sound system',h:'The band and the crowd, louder',e0:1,c0:40,w:.5,bld:1,fx:v=>`Crowd grade +${Math.round(v*10)/10}`},
  // campus (projects)
  {k:'p_bub',a:'camp',n:'Indoor practice bubble',h:'Practice through any weather',e0:.15,c0:70,w:.8,bld:1,up:1,fx:v=>`+${spPts(v)} rating in rain or snow · +${spPct(v/5)} practice XP`},
  {k:'p_dorm',a:'camp',n:'Player residence hall',h:'A home players do not want to leave',e0:.06,c0:90,w:1,bld:2,up:2,fx:v=>`${spPct(v)} less transfer risk`},
  {k:'p_aca',a:'camp',n:'Academic center wing',h:'Study rooms and tutors',e0:1.5,c0:80,w:.7,bld:2,up:1,fx:v=>`Academics +${Math.round(v*10)/10}`},
  {k:'p_tv',a:'camp',n:'Broadcast studio',h:'Your own shows and features',e0:2,c0:75,w:.7,bld:1,up:1,fx:v=>`TV spotlight +${Math.round(v*10)/10} (more TV money and merchandise)`},
  {k:'p_hof',a:'camp',n:'Hall of fame & statues',h:'Honor the program\u2019s past',e0:2,c0:50,w:.7,bld:1,fx:v=>`Tradition +${Math.round(v*10)/10} · booster gifts +${spPct(v/100)}`},
  // school investments past level 3 (one-time, for good)
  {k:'i_aca',a:'sch',n:'Academic support',h:'Past level 3: endowed tutors',e0:1.5,c0:120,w:.6,rq:()=>!!(S.sc&&(S.sc.inv.aca|0)>=3),rqt:'Set academic support to level 3 first',fx:v=>`Academics +${Math.round(v*10)/10}`},
  {k:'i_camp',a:'sch',n:'Campus life',h:'Past level 3: a student union upgrade',e0:1.5,c0:120,w:.6,rq:()=>!!(S.sc&&(S.sc.inv.camp|0)>=3),rqt:'Set campus life to level 3 first',fx:v=>`Campus life +${Math.round(v*10)/10}`},
  {k:'i_fan',a:'sch',n:'Fan experience',h:'Past level 3: tailgate lots and concourses',e0:1.5,c0:120,w:.6,rq:()=>!!(S.sc&&(S.sc.inv.fan|0)>=3),rqt:'Set fan experience to level 3 first',fx:v=>`Crowd grade +${Math.round(v*10)/10}`}];
const SP_K=Object.fromEntries(SP_TR.map(x=>[x.k,x]));
// season spending: c0 * 1.5^n for round n, up to mx rounds a season
const SP_RC=[
  {k:'nil',n:'Top up the NIL collective',h:'Move 25 into the collective; NIL deals draw from it 15% cheaper',c0:25,g:1,mx:99,fx:'+25 to the collective · booster favor +1'},
  {k:'bon',n:'Staff bonuses',h:'Keep your assistants happy and harder to poach',c0:12,mx:4,fx:'Every assistant +8 loyalty, a little less restless'},
  {k:'trv',n:'Recruiting travel budget',h:'More time on the road this season',c0:10,mx:4,fx:'+2 recruiting hours a week for the rest of the season'},
  {k:'din',n:'Donor dinner',h:'A night with the big boosters',c0:10,mx:4,fx:'Booster favor +3 · your two big boosters +4'},
  {k:'out',n:'Community outreach',h:'Camps, clinics and hospital visits',c0:10,mx:4,fx:'President +2 · board +2 · faculty +1'},
  {k:'bowl',n:'Bowl and playoff trip',h:'A first-class trip for the team',c0:15,mx:3,when:()=>isPost()&&!!uGame(),wt:'Opens in the postseason, before your game',fx:'+0.15 rating in your postseason games (each extra round adds a little less)'}];
const SP_RCK=Object.fromEntries(SP_RC.map(x=>[x.k,x]));
const spOn=()=>!!(S&&S.spd&&S.T&&S.bst&&S.bud);
const spTier=k=>(S&&S.spd&&S.spd.t[k])|0;
const spIdle=k=>!!(S&&S.spd&&S.spd.idle[k]===S.yr);
const spSum=(e0,t)=>t>0?e0*(1-Math.pow(SP_D,t))/(1-SP_D):0;
function spEff(k,t){const x=SP_K[k];if(!x)return 0;return spSum(x.e0,t??spTier(k))}
const spEffK=k=>spOn()&&!spIdle(k)?spEff(k):0;   // the live effect: idle (upkeep unpaid) counts as nothing this season
const spCost=k=>{const x=SP_K[k];return x?Math.round(x.c0*Math.pow(SP_G,spTier(k)+spBld(k))/5)*5:0};
const spBld=k=>(S&&S.spd&&S.spd.b[k])?1:0;
const spNext=k=>{const x=SP_K[k];if(!x)return 0;const t=spTier(k)+spBld(k);return spEff(k,t+1)-spEff(k,t)};
const spUpkOf=k=>{const x=SP_K[k];return x&&x.up?x.up*spTier(k):0};
const spUpk=()=>SP_TR.reduce((a,x)=>a+spUpkOf(x.k),0);
const spSuite=()=>Math.round(spEffK('d_box'));
const spCap=()=>spOn()?Math.round(spEffK('d_seat')/100)*100:0;
const spAtm=()=>spOn()?spEffK('d_vb')+spEffK('d_ss')+spEffK('d_lt')+spEffK('d_snd')+spEffK('d_seat')/3000*.5+spEffK('f_st')*10+spEffK('i_fan'):0;
function spCan(k){const x=SP_K[k];if(!x||!spOn())return 'No such upgrade.';if(S.live)return 'Not during a game.';if(x.rq&&!x.rq())return x.rqt;if(spBld(k))return 'Already under construction.';
  const c=spCost(k);if((S.pts||0)<c)return `Costs ${c}: ${c-Math.floor(S.pts||0)} short.`;return ''}
// pay with a ledger line of its own: the fund wrapper logs the kind's label, which is moved to a line for this purchase
function spPay(kind,c,tx){const lab=FUND_OUT[kind],L=S.fund&&S.fund.log,y=S.yr;if(!spendBudget(kind,c))return false;
  if(L){const e=L.find(x=>x.y===y&&x.tx===lab&&x.n<0);if(e){e.n+=c;if(!e.n)L.splice(L.indexOf(e),1)}fundLog(tx,-c)}
  const G=S.spd.log;G.unshift({y,tx:String(tx),n:-c});if(G.length>24)G.length=24;return true}
// recruiting hours bought mid-week reach this week's hours at once (as the coach tree does)
function spHrs(fn){const h0=coachBonus('recruitHours'),r=fn(),d=Math.round(coachBonus('recruitHours')-h0);if(d&&S.hrs!=null)S.hrs=Math.max(0,S.hrs+d);return r}
const spDoneY=x=>S.yr+(x.bld||0);
function spBuy(k,auto){const e=spCan(k);if(e)return e;const x=SP_K[k],c=spCost(k),t=spTier(k)+1,lvT=x.k[0]==='f'&&x.k[1]==='_'?`level ${FAC_MAX+t}`:`tier ${t}`;
  if(!spPay(x.bld?'proj':'upg',c,`${x.n} ${lvT}${auto?' (AD)':''}`))return 'Not enough in the program fund.';
  if(x.bld){S.spd.b[k]={t,y:spDoneY(x)};news(`${tn(S.u)} break ground on ${x.n.toLowerCase()} (${lvT}), ready for the ${spDoneY(x)} season.`)}
  else spHrs(()=>{S.spd.t[k]=t});
  return ''}
/* ----- season spending ----- */
const spRcN=k=>{const r=S&&S.spd&&S.spd.rc[k];return r&&r.y===S.yr?r.n|0:0};
const spRcCost=k=>{const x=SP_RCK[k];if(!x)return 0;return x.g?x.c0:Math.round(x.c0*Math.pow(SP_RG,spRcN(k))/5)*5};
function spRcCan(k){const x=SP_RCK[k];if(!x||!spOn())return 'Not available.';if(S.live)return 'Not during a game.';if(x.when&&!x.when())return x.wt;if(spRcN(k)>=x.mx)return 'Done for this season.';
  if(k==='nil'&&!S.sc)return 'Not available.';const c=spRcCost(k);if((S.pts||0)<c)return `Costs ${c}: ${c-Math.floor(S.pts||0)} short.`;return ''}
function spRc(k){const e=spRcCan(k);if(e)return e;const x=SP_RCK[k],c=spRcCost(k),n=spRcN(k)+1;
  if(!spPay('ssn',c,x.n+(x.mx<99?` (${n})`:'')))return 'Not enough in the program fund.';
  spHrs(()=>{S.spd.rc[k]={y:S.yr,n}});
  if(k==='nil'){S.sc.col.bal+=25;polFavor('bst',1)}
  else if(k==='bon'){const st=S.staff;if(st){for(const p of Object.values(st.tr||{}))if(p){p.loy=cl((p.loy??50)+8,0,100);p.amb=cl((p.amb??50)-2,0,100)}for(const sd of['oc','dc'])if(st[sd]){st[sd].loy=cl((st[sd].loy??55)+8,0,100)}}}
  else if(k==='din'){polFavor('bst',3);for(const b of (S.pol&&S.pol.big)||[])b.f=cl(b.f+4,0,100)}
  else if(k==='out'){polFavor('pres',2);polFavor('brd',2);polFavor('fac',1)}
  return ''}
/* ----- best buys: effect per point of cost, weighted by how much it matters on Saturdays ----- */
function spBest(n,all){const L=[];for(const x of SP_TR){if(x.rq&&!x.rq())continue;if(spBld(x.k))continue;const c=spCost(x.k),t=spTier(x.k);
  const s=(x.w||1)*Math.pow(SP_D,t)/c;L.push({k:x.k,c,s,ok:(S.pts||0)>=c})}
  for(const f of FAC){if(facLv(f.k)>=FAC_MAX)continue;const x=SP_K['f_'+f.k],c=facCost(f.k);L.push({k:'L_'+f.k,c,s:2.2*(x?x.w:1)/c,ok:(S.pts||0)>=c})} // the base lines first: twice the effect a level
  L.sort((a,b)=>b.s-a.s);const A=all?L:L.filter(x=>x.ok);return (A.length?A:L).slice(0,n||3)}
/* ----- the season start: builds finish, suites pay, upkeep, staff development, the AD, the sweep ----- */
function spNew(){if(!spOn())return;const P=S.spd;if(P.ny===S.yr)return;P.ny=S.yr;
  for(const k in P.b){const b=P.b[k];if(b&&b.y<=S.yr){spHrs(()=>{P.t[k]=Math.max(P.t[k]|0,b.t)});delete P.b[k];const x=SP_K[k];if(x)news(`${x.n} ${x.k[0]==='f'&&x.k[1]==='_'?'level '+(FAC_MAX+b.t):'tier '+b.t} opens at ${tn(S.u)}.`)}}
  const su=spSuite();if(su>0)fundAdd(su,'Luxury suites','suite');
  P.idle={};const up=SP_TR.filter(x=>spUpkOf(x.k)>0).sort((a,b)=>(b.w||1)-(a.w||1));let miss=[];
  for(const x of up){const c=spUpkOf(x.k);if((S.pts||0)>=c&&spendBudget('upk',c))continue;P.idle[x.k]=S.yr;miss.push(x.n)}
  if(miss.length){const G=P.log;G.unshift({y:S.yr,tx:`Upkeep unpaid: ${miss.join(', ')} idle this season`,n:0});if(G.length>24)G.length=24}
  const g=spEffK('s_dev');if(g>0&&S.staff&&S.staff.tr)for(const p of Object.values(S.staff.tr)){if(!p||p.g>=85)continue;p.sdf=(p.sdf||0)+g;const d=Math.floor(p.sdf);if(d>0){p.sdf-=d;p.g=Math.min(85,p.g+d)}}
  if(P.auto)spAutoYear();if(P.sw>0)spSweep()}
// the AD spends what is above a reserve on the best buys (a few a season)
function spAutoYear(){const P=S.spd;if(P.ay===S.yr)return [];P.ay=S.yr;const keep=Math.max(150,spUpk()*2+60),got=[];
  for(let i=0;i<5;i++){const b=spBest(1)[0];if(!b||!b.ok||(S.pts||0)-b.c<keep)break;if(b.k[0]==='L'){if(!facBuy(b.k.slice(2)))break;got.push(FAC.find(f=>f.k===b.k.slice(2)).n)}else{if(spBuy(b.k,1))break;got.push(SP_K[b.k].n)}}
  if(got.length){const G=P.log;G.unshift({y:S.yr,tx:`The AD bought ${got.length}: ${got.join(', ')}`,n:0});if(G.length>24)G.length=24}return got}
function spSweep(){const P=S.spd;if(!(P.sw>0)||!S.sc||typeof scEndow!=='function')return 0;const n=Math.floor((S.pts||0)-P.sw);if(n<5)return 0;return scEndow(n)?0:n}
/* ----- effects ----- */
const spGrp={};for(const x of SP_TR)if(x.g)for(const p of x.g)spGrp[p]=x.k;
const coachBonusSp=coachBonus;
coachBonus=function(k){let v=coachBonusSp(k);if(!spOn())return v;
  if(k==='growth')v+=spEffK('f_wr')+spEffK('b_str');
  else if(k==='visit')v+=spEffK('f_rl')+spEffK('c_vis');
  else if(k==='recruitPitch')v+=spEffK('c_med');
  else if(k==='recruitHours')v+=spEffK('b_rec')+spEffK('c_dep')+2*spRcN('trv');
  return v};
const dvMSp=dvM;
dvM=function(p,k){const m=dvMSp(p,k);if(k==='tr'||!p||!p.p||!spOn())return m;const g=spGrp[p.p];return g?m*(1+spEffK(g)):m};
const facInjSp=facInj;facInj=function(){const v=facInjSp();return spOn()?v*(1-spEffK('f_tr'))*(1-spEffK('m_med')):v};
const facRecSp=facRec;facRec=function(){const v=facRecSp();return spOn()?v+spEffK('f_tr')*.5+spEffK('m_nut'):v};
const facPxSp=facPx;facPx=function(){const v=facPxSp();return spOn()?v*(1+spEffK('f_ip'))*(1+spEffK('p_bub')/5):v};
const riskOfSp=riskOf;
riskOf=function(p,tg){const r=riskOfSp(p,tg),e=spOn()?spEffK('p_dorm'):0;if(!r||!r.v||e<=0)return r;return {...r,v:Math.max(0,Math.round(r.v*(1-e))),why:[...(r.why||[]),`Residence hall: ${spPct(e)} less likely to leave.`]}};
const bstAttendSp=bstAttend;
bstAttend=function(id,gm){const a=bstAttendSp(id,gm);if(!spOn()||id!==S.u)return a;const x=spCap();if(!x)return a;const f=a.cap?a.n/a.cap:1,cap=a.cap+x,n=a.n+Math.round(x*(a.sell?1:f*.9)/10)*10;return {...a,cap,n,sell:!!a.sell}};
const bstMulSp=bstMul;bstMul=()=>bstMulSp()*(spOn()?1+spEffK('p_hof')/100:1);
for(const [g,f] of [['fac',()=>Math.min(4,.5*(spTier('f_wr')+spTier('f_tr')+spTier('f_ip')+spTier('f_rl')+spTier('f_st')))],['atm',()=>spAtm()],['aca',()=>spEffK('p_aca')+spEffK('i_aca')],['camp',()=>spEffK('i_camp')],['trad',()=>spEffK('p_hof')],['brand',()=>spEffK('p_tv')]])
  (gradeMods[g]||(gradeMods[g]=[])).push(id=>spOn()&&id===S.u?f():0);
const spNeu=g=>typeof gdNeutral==='function'&&gdNeutral(g);
const spSd=o=>o===S.u?1:-1;
const spGLE=(g,o)=>{if(!spOn())return 0;let x=spEffK('g_ops');const home=g.h===S.u&&!spNeu(g);
  if(home){x+=spEffK('f_st')+spEffK('d_ss')*.05;if(g.ko===2)x+=spEffK('d_lt')*.1}
  else if(g.a===S.u&&!spNeu(g))x+=spEffK('g_trv');
  if(g.q>=3&&Math.abs((g.s[g.h]|0)-(g.s[g.a]|0))<=8)x+=spEffK('g_anl');
  if(g.wx&&g.wx.now)x+=spEffK('p_bub');
  if(isPost())x+=spSum(.15,spRcN('bowl'));
  return x?spSd(o)*x:0};GLE.push(spGLE);
// gate receipts: the video board sells more (the gate itself follows attendance, which the seats already raise)
on('userGameDone',gm=>{if(!spOn()||gm.h!==S.u||spNeu(gm))return;const v=spEffK('d_vb');if(v<=0)return;const a=bstAttend(S.u,gm),n=Math.round(a.n/1000*SC_GATE*v*.02*10)/10;
  const P=S.spd;P.gf=(P.gf||0)+n;const w=Math.floor(P.gf);if(w>0){P.gf-=w;fundAdd(w,'Gate receipts','gate')}});
// rehab: an injured player may heal a week early
on('roundDone',()=>{if(!spOn())return;const c=spEffK('m_reh');if(c<=0)return;for(const p of S.ros)if(p.inj>0&&p.injk!==S.wkey&&rtH((p.i|0)*31+7,(S.wkey|0)*13+S.yr)<c){p.inj--;if(!p.inj)p.ijn=null}});
on('newSeason',()=>{try{spNew()}catch(e){if(typeof console!=='undefined')console.error('spend',e)}});
on('jobChange',(old,id)=>{const P=S.spd;if(!P)return;P.sch[old]={t:{...P.t},b:{...P.b}};const o=P.sch[id]||{t:{},b:{}};P.t={...o.t};P.b={...o.b};P.idle={}});
Object.assign(FUND_IN,{suite:'Luxury suites'});
Object.assign(FUND_OUT,{upg:'Upgrades',proj:'Projects',upk:'Upkeep',ssn:'Season spending'});
onUpgrade(s=>{const P=s.spd??={};P.t??={};P.b??={};P.rc??={};P.idle??={};P.auto??=0;P.sw??=0;P.log??=[];P.sch??={};P.ny??=null;P.ay??=null;
  if(P.ny==null&&s.sch&&s.sch.length)P.ny=s.yr}); // a save already under way: this season's start has passed (no upkeep, no build to finish)
