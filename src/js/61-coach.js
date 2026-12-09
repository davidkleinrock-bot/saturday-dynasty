/* ---------- coach: archetypes, XP and levels, ability tree, game-day edge ----------
   S.coach adds: arc (archetype key, v1 saves default 'mot' = Motivator), xp, ab {abilityKey: tiers bought}, tc (top-10 classes), oc/dc (62-carousel).
   Public API: coachFx(k) value of ability k at its current tier (0 when not owned), e.g. coachFx('visit')=.3 means visits +30%;
     keys: phone (recruiting hours +%), visit (+% visit gains), pitch (+% pitch gains), weight, film, youth, offx, defx, big, calm, trust, rally, fund, donor, study.
   coLevel() current level, coPts() unspent coach points, coArc() archetype record. */
const CO_ARC={
  rec:{n:'Recruiter',h:'More recruiting hours, bigger visits',free:{phone:1,visit:1}},
  mot:{n:'Motivator',h:'Players grow faster and stay composed',free:{weight:1,calm:1}},
  tac:{n:'Tactician',h:'Small rating boosts on game day',free:{offx:1,defx:1}},
  mag:{n:'Talent Magnet',h:'Recruiting at full power',req:'Two top-10 recruiting classes',ok:c=>(c.tc||0)>=2,free:{phone:1,visit:1,pitch:1}},
  sgm:{n:'Sideline General',h:'Wins the big games',req:'Three bowl wins',ok:c=>c.bw>=3,free:{offx:1,defx:1,big:1}},
  bld:{n:'Program Builder',h:'Budget, upgrades and boosters',req:'Two conference titles',ok:c=>c.cc>=2,free:{fund:1,donor:1,trust:1}},
  arc:{n:'Dynasty Architect',h:'A little of everything',req:'A national title',ok:c=>c.nt>=1,free:{weight:1,big:1,donor:1,calm:1}}};
const CO_BR=[['rec','Recruiting'],['dev','Development'],['gd','Game Day'],['ld','Leadership'],['pg','Program']];
/* [key, branch, name, description with {} for the tier value, values per tier, display unit] */
const CO_AB=[
  ['phone','rec','Phone Tree','Recruiting hours +{} every week',[.05,.1,.15],'%'],
  ['visit','rec','Campus Showcase','Campus visits {} more convincing',[.15,.3,.45],'%'],
  ['pitch','rec',"Closer's Pitch",'Pitches land {} harder',[.1,.2,.3],'%'],
  ['weight','dev','Iron Program','{} of returning players gain an extra point each offseason',[.15,.3,.45],'%'],
  ['film','dev','Film Room','Up to {} young players improve during each regular-season week',[1,2,3],''],
  ['youth','dev','Fast Track','Freshmen and sophomores gain +{} extra in the offseason',[1,2,3],''],
  ['offx','gd','Play Caller','+{} offense on game day',[1,2,3],''],
  ['defx','gd','Iron Curtain','+{} defense on game day',[1,2,3],''],
  ['big','gd','Big Stage','+{} offense and defense against ranked teams, rivals and in the postseason',[1,2,3],''],
  ['calm','ld','Steady Hand','Bad breaks from weekly decisions hurt {} less',[.33,.66,1],'%'],
  ['trust','ld','Booster Trust','Job security losses cut by {}',[.15,.3,.45],'%'],
  ['rally','ld','Bounce Back','+{} offense and defense the week after a loss',[1,2,3],''],
  ['fund','pg','Fundraiser','Program upgrades cost {} less',[.1,.2,.3],'%'],
  ['donor','pg','Donor Circle','Season budget +{}',[.1,.2,.3],'%'],
  ['study','pg','Quick Study','+{} XP from everything',[.1,.2,.3],'%']];
const CO_ABM=Object.fromEntries(CO_AB.map(a=>[a[0],a]));
const CO_LV=[1,4,8]; /* coach level needed for tier 1, 2, 3 */
const coArc=()=>CO_ARC[(S.coach&&S.coach.arc)||'mot']||CO_ARC.mot;
const coNeed=l=>100+50*l;
function coLvOf(xp){let l=1;while(l<60&&xp>=coNeed(l)){xp-=coNeed(l);l++}return{l,in:xp,need:coNeed(l)}}
const coLevel=()=>coLvOf(S.coach.xp||0).l;
const coEarned=l=>(l-1)+Math.floor((l-1)/5);
const coSpent=()=>Object.values(S.coach.ab||{}).reduce((s,b)=>s+b*(b+1)/2,0);
const coPts=()=>Math.max(0,coEarned(coLevel())-coSpent());
const coFree=k=>(coArc().free||{})[k]||0;
const coTier=k=>S&&S.coach?Math.min(3,((S.coach.ab||{})[k]||0)+coFree(k)):0;
function coachFx(k){const a=CO_ABM[k],t=coTier(k);return a&&t?a[4][t-1]:0}
const coVal=(a,t)=>a[5]==='%'?Math.round(a[4][t-1]*100)+'%':String(a[4][t-1]);
function coUnlocked(){const c=S.coach;return Object.keys(CO_ARC).filter(k=>!CO_ARC[k].ok||CO_ARC[k].ok(c))}
/* XP: give items [[label,xp]...]; Quick Study adds its bonus. Returns the total. */
function coXP(it){const c=S.coach,b0=coLevel();let t=it.reduce((s,x)=>s+x[1],0);const q=coachFx('study');if(q){const v=Math.round(t*q);it.push(['Quick Study',v]);t+=v}
  c.xp=(c.xp||0)+t;const b1=coLevel();if(b1>b0){c.lvu=1;news(`${esc(c.n)} reaches coach level ${b1}. ${coPts()} coach point${coPts()===1?'':'s'} to spend.`)}return t}
on('userGameEnd',gm=>{const u=S.u,won=winner(gm)===u,op=oth(gm,u),it=[];
  if(won){it.push(['Win',60]);if((S.rk[op]||99)<=25)it.push(['Ranked win',40]);if(gm.rv)it.push(['Rivalry win',30]);if(gm.cf!=null)it.push(['Conference title game',80]);else if(S.ph==='po3')it.push(['National title game',150]);else if(S.ph!=='reg'&&S.ph!=='ccg')it.push(['Postseason win',60])}
  else it.push(['Game played',15]);
  const l0=coLevel(),t=coXP(it);S.lastXP={t,it,lv:coLevel(),up:coLevel()>l0?1:0,k:S.wkey}});
on('endSeason',off=>{const c=S.coach,it=[['Season complete',50]],u=S.u,ad=off.ad;
  if(ad)for(const g of ad.res)if(g.st>0)it.push([g.f?'Goal met':'Stretch goal met',g.f?120:180]);
  const cr=pgClsRank();if(cr){it.push([cr<=10?'Top-10 class':cr<=25?'Top-25 class':'Signing class',cr<=10?150:cr<=25?90:40]);if(cr<=10)c.tc=(c.tc||0)+1}
  if((S.cch||[]).includes(u))it.push(['Conference title',150]);if((S.seed||[]).includes(u))it.push(['Playoff berth',100]);if(off.champ===u)it.push(['National title',300]);
  const before=new Set(c.arcs||coUnlocked());const t=coXP(it);off.xp={t,it,lv:coLevel()};
  const now=coUnlocked(),nw=now.filter(k=>!before.has(k));c.arcs=now;if(nw.length){off.arcNew=nw;for(const k of nw)news(`New coach archetype unlocked: ${CO_ARC[k].n}.`)}
  /* Iron Program and Fast Track: extra offseason growth on top of normal progression */
  const w=coachFx('weight'),y=coachFx('youth');if(w||y){let n=0;for(const p of S.ros){if(p.y<2)continue;const b=p.o;if(w&&R()<w)p.o++;if(y&&p.y<=3)p.o+=y;p.o=Math.min(p.o,p.pt);if(p.o>b)n++}
    if(n){calcUR();off.ovrA=ovr(u);off.coDev=n}}});
/* Film Room: young players improve during regular-season weeks */
on('roundPlayed',()=>{if(!S||S.ph!=='reg')return;const n=coachFx('film');if(!n)return;const c=shuf(S.ros.filter(p=>p.y<=2&&p.o<p.pt)).slice(0,n);let k=0;for(const p of c)if(R()<.6){p.o++;p.ug=(p.ug|0)+1;k++}if(k)calcUR()});
/* Game-day edge: abilities and coordinators add to S.mod once per round, for the user's next game. */
function coGD(){if(!S||S.ph==='off')return;const k=S.yr*1000+S.wkey;if(S.gdm&&S.gdm.k===k)return;const gm=uGame();S.gdm={k,o:0,d:0,it:[]};if(!gm)return;
  const it=S.gdm.it,add=(n,o,d)=>{o=Math.round(o*10)/10;d=Math.round(d*10)/10;if(o||d){it.push([n,o,d]);S.gdm.o+=o;S.gdm.d+=d}},op=oth(gm,S.u),c=S.coach;
  add('Play Caller',coachFx('offx'),0);add('Iron Curtain',0,coachFx('defx'));
  if((S.rk[op]||99)<=25||gm.rv||S.ph!=='reg'){const b=coachFx('big');add('Big Stage',b,b)}
  if(S.lastRes&&!S.lastRes.won){const b=coachFx('rally');add('Bounce Back',b,b)}
  if(c.oc)add('Coordinator '+c.oc[0],cl((c.oc[1]-60)/15,-1,2.5),0);if(c.dc)add('Coordinator '+c.dc[0],0,cl((c.dc[1]-60)/15,-1,2.5));
  S.mod.off=(S.mod.off||0)+S.gdm.o;S.mod.def=(S.mod.def||0)+S.gdm.d}
/* Phone Tree for the original recruiting hours (the newer recruiting module reads coachFx('phone') itself when S.rcx exists) */
const coHrs=()=>{if(!S||S.ph==='off'||S.rcx||!coachFx('phone'))return;S.hrs+=Math.round(hrsWk()*coachFx('phone'))};
on('newSeason',()=>{coGD();coHrs()});on('ranked',coHrs);on('roundReady',coGD);
/* Built-in action from inside an ACT override */
function coBuiltin(a,v){const f=ACT[a];delete ACT[a];try{act(a,v)}finally{ACT[a]=f}}
/* Steady Hand: soften the bad side of weekly decisions */
ACT.ev=v=>{const m0={...S.mod};coBuiltin('ev',v);const k=coachFx('calm');if(!k||!S)return;let ch=0;for(const s of ['off','def']){const d=(S.mod[s]||0)-(m0[s]||0);if(d<0){S.mod[s]=Math.round(((m0[s]||0)+d*(1-k))*10)/10;ch=1}}if(ch){save();render()}};
/* Fundraiser: upgrades cost less */
const coUpCost=k=>Math.round(upCost(k)*(1-coachFx('fund')));
ACT.up=v=>{if(!UPG[v])return;const reb=upCost(v)-coUpCost(v),l0=upLvl(v);S.pts+=reb;coBuiltin('up',v);if(upLvl(v)===l0){S.pts-=reb;save();render()}};
ACT.cab=k=>{const a=CO_ABM[k];if(!a)return;const b=(S.coach.ab||{})[k]||0,t=coTier(k);if(t>=3)return;const cost=b+1;if(coPts()<cost||coLevel()<CO_LV[t]){toast(coLevel()<CO_LV[t]?'Reach coach level '+CO_LV[t]+' first':'Not enough coach points');return}
  S.coach.ab=S.coach.ab||{};S.coach.ab[k]=b+1;save();render();toast(`${a[2]} now tier ${coTier(k)}`)};
const coCanSwitch=()=>S.ph==='off'||(S.ph==='reg'&&S.wk===0&&!S.sch.flat().some(g=>g.hs!=null));
ACT.carc=k=>{if(!CO_ARC[k]||!coUnlocked().includes(k)||!coCanSwitch())return;S.coach.arc=k;save();render();toast('You are now a '+CO_ARC[k].n)};
ACT.sarc=k=>{if(CO_ARC[k]&&!CO_ARC[k].req){UI.arc=k;const nm=document.getElementById('cname'),keep=nm?nm.value:'';render();const n2=document.getElementById('cname');if(n2)n2.value=keep}};ACT.sarc.pre=1;
/* Career XP for saves that predate coach levels */
const coXP0=c=>Math.round((c.w||0)*75+(c.l||0)*15+(c.cc||0)*150+(c.nt||0)*300+(c.bw||0)*80+(c.po||0)*100+(c.yrs||0)*120);
MIG.push(s=>{const c=s&&s.coach;if(!c)return;const nw=!(s.sch&&s.sch.length)&&!(s.hist&&s.hist.length);
  if(!c.arc)c.arc=nw&&typeof UI!=='undefined'&&UI.arc&&CO_ARC[UI.arc]?UI.arc:'mot';if(typeof c.xp!=='number')c.xp=coXP0(c);if(!c.ab||typeof c.ab!=='object')c.ab={};if(c.tc==null)c.tc=0;if(s.gdm===undefined)s.gdm=null});
/* ---------- coach screen ---------- */
function coRadar(){const N=CO_BR.length,cx=170,cy=132,r=84,SH=['Recruit','Develop','Game day','Lead','Program'],lv=coLevel(),ang=i=>-Math.PI/2+i*2*Math.PI/N,pt=(i,f)=>[cx+Math.cos(ang(i))*r*f,cy+Math.sin(ang(i))*r*f];
  const val=b=>cl(28+CO_AB.filter(a=>a[1]===b).reduce((s,a)=>s+coTier(a[0]),0)*7.4+Math.min(lv,30)*.6,8,100)/100;
  const poly=f=>CO_BR.map((_,i)=>pt(i,typeof f==='function'?f(i):f).map(v=>v.toFixed(1)).join(',')).join(' ');
  const grid=[.25,.5,.75,1].map(f=>`<polygon points="${poly(f)}" fill="none" stroke="rgba(255,255,255,${f===1?.22:.09})" stroke-width="1"/>`).join('')+CO_BR.map((_,i)=>{const [x,y]=pt(i,1);return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.1)"/>`}).join('');
  const vs=CO_BR.map(b=>val(b[0])),lab=CO_BR.map((b,i)=>{const [x,y]=pt(i,1.14),a=x<cx-8?'end':x>cx+8?'start':'middle';return `<text x="${x.toFixed(1)}" y="${(y+(y>cy?12:-16)).toFixed(1)}" text-anchor="${a}" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="13" letter-spacing=".06em" fill="#97aba1">${SH[i].toUpperCase()}</text><text x="${x.toFixed(1)}" y="${(y+(y>cy?27:0)).toFixed(1)}" text-anchor="${a}" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="15" fill="#f2f6f3">${Math.round(vs[i]*100)}</text>`}).join('');
  return `<svg class="co-radar" viewBox="0 0 340 262" aria-label="Coach skill chart">${grid}<polygon points="${poly(i=>vs[i])}" fill="var(--tc)" fill-opacity=".45" stroke="var(--tc2)" stroke-width="2.5" stroke-linejoin="round"/>${CO_BR.map((_,i)=>{const [x,y]=pt(i,vs[i]);return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--tc2)"/>`}).join('')}${lab}</svg>`}
function coachView(){const c=S.coach,L=coLvOf(c.xp||0),a=coArc(),p=coPts(),ini=esc(String(c.n||'C').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase()),un=coUnlocked(),sw=coCanSwitch();c.lvu=0;
  const abl=CO_BR.map(([b,bn])=>`<div class="co-br"><div class="lab">${bn}</div>${CO_AB.filter(x=>x[1]===b).map(x=>{const t=coTier(x[0]),fr=coFree(x[0]),bo=(c.ab||{})[x[0]]||0,mx=t>=3,need=CO_LV[Math.min(2,t)],lock=!mx&&L.l<need,cost=bo+1;
    return `<div class="co-ab"><div class="grow"><div class="t">${esc(x[2])}</div><div class="co-pips">${[0,1,2].map(i=>`<i class="${i<fr?'fr':i<t?'on':''}"></i>`).join('')}</div><div class="s">${esc(x[3].replace('{}',coVal(x,Math.max(1,mx?3:t+1))))}${t&&!mx?` <span class="mu">(now ${coVal(x,t)})</span>`:''}</div></div>${mx?'<span class="tag y">Max</span>':`<button class="btn sm ${!lock&&p>=cost?'pri':''}" data-a="cab" data-v="${x[0]}" ${lock||p<cost?'disabled':''}>${lock?'Lv '+need:cost+' pt'+(cost>1?'s':'')}</button>`}</div>`}).join('')}</div>`).join('');
  const arcs=Object.entries(CO_ARC).map(([k,x])=>{const on=c.arc===k,ok=un.includes(k);return `<button class="co-arc ${on?'on':''} ${ok?'':'lk'}" data-a="carc" data-v="${k}" ${on||!ok||!sw?'disabled':''}><b>${esc(x.n)}</b><span>${esc(ok?x.h:'Unlock: '+x.req)}</span></button>`}).join('');
  return `<div class="card"><div class="coach"><div class="av">${ini}</div><div style="flex:1;min-width:0"><div class="lab">Head coach · ${esc(a.n)}</div><h3 style="font-size:26px;margin:4px 0 2px">${esc(c.n)}</h3><div class="mu sm">${c.w}-${c.l} career · ${c.yrs} season${c.yrs===1?'':'s'} · ${c.nt} title${c.nt===1?'':'s'}</div></div><div class="co-lv"><b>${L.l}</b><span>Level</span></div></div>
  <div class="mrow"><span>XP</span><div class="meter y"><i style="width:${Math.round(L.in/L.need*100)}%"></i></div><b style="font-size:13px">${L.need-L.in}</b></div><div class="mu sm" style="text-align:right;margin-top:2px">${(L.need-L.in).toLocaleString()} XP to level ${L.l+1}</div>
  <div class="mrow"><span>Reputation</span><div class="meter"><i style="width:${c.rep}%"></i></div><b>${c.rep}</b></div></div>
  <div class="card co-rc">${coRadar()}</div>
  ${slot('coach.staff')}
  <h2>Abilities <span class="tag ${p?'y':''}" style="margin-left:auto">${p} point${p===1?'':'s'}</span></h2><p class="mu sm" style="margin:-4px 0 10px">Earn XP from wins, goals and signing classes. Each level gives a coach point. Gold pips come free with your archetype.</p>${abl}
  <h2>Archetype</h2><p class="mu sm" style="margin:-4px 0 10px">${sw?'Switch any time before your first game of the season.':'You can switch in the offseason or before the first game.'}</p><div class="co-arcs">${arcs}</div>
  ${slot('coach.carousel')}`}
Object.assign(TEST,{coachFx,coLevel,coPts,coLvOf,coUnlocked,coXP0,coachView,coGD,CO_AB,CO_ARC});
