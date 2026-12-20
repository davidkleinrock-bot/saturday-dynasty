/* ---------- sections: the top section bar, section homes, sub pages and the status strip ----------
   Every dynasty screen is: header · section bar · (sub page title) · main · footer (Play/Sim bar on Coach Central,
   then the status strip). A section home is ONE rotating feature card plus a short list of big menu rows, each
   opening its own sub page with a back control, so no screen is an endless scroll.
   Sections (UI.tab): home Coach Central · recruit Recruiting · team Team · legacy Program · league League · records Records.
   Screen state only, nothing saved: UI.pg (the section whose sub page is open, else null), UI.hk (Coach Central page),
   UI.fc (feature card index per section). The sub pages reuse the existing segment views (UI.rseg, UI.pseg, UI.lseg,
   UI.hseg, UI.rt), so every deep link that sets one of those still lands on the right page. */
Object.assign(IC,{arrowL:'<path d="m15 6-6 6 6 6"/>',whistle:'<circle cx="9" cy="14" r="5"/><path d="M13 11 21 7v4l-6 2M9 14h.01"/>',star2:IC.recruit});
const MNS=[['home','Coach Central','home'],['recruit','Recruiting','recruit'],['team','Team','team'],['legacy','Program','head'],['league','League','globe'],['records','Records','legacy']];
const mnName=k=>(MNS.find(x=>x[0]===k)||MNS[0])[1];
const mnTx=h=>String(h==null?'':h).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim(); // plain text of a stored html line (already escaped)
function mnSafe(f,d){try{return f()}catch(e){if(typeof console!=='undefined'&&console.error)console.error('menus:',e&&e.message);return d}}
const mnSubOpen=tab=>UI.pg===tab||(tab==='recruit'&&UI.rpid!=null&&!!S.pool.find(p=>p.i===UI.rpid));
const reducedMo=()=>{try{return typeof window!=='undefined'&&window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};

/* ----- the section bar ----- */
function mnBar(tab){const i=Math.max(0,MNS.findIndex(x=>x[0]===tab)),N=MNS.length,pv=MNS[(i+N-1)%N],nx=MNS[(i+1)%N];
  return `<nav class="secbar" aria-label="Sections"><button class="sb-ar pv" data-a="tab" data-v="${pv[0]}" aria-label="Previous section: ${pv[1]}">${ico('arrowL',22)}</button>
  <div class="sb-tabs" role="tablist">${MNS.map(([k,n,ic])=>`<button role="tab" aria-selected="${k===tab}" class="sb-t ${k===tab?'on':''}" data-a="tab" data-v="${k}">${ico(ic,17)}<span>${n}</span>${navDot(k,tab)}</button>`).join('')}</div>
  <button class="sb-ar nx" data-a="tab" data-v="${nx[0]}" aria-label="Next section: ${nx[1]}">${ico('chev',22)}</button></nav>`}

/* ----- shared pieces: feature card and menu rows ----- */
// items: {k kicker html, t title html, s line html, vis html, a/v action, bg colour, cls}
function mnFeat(tab,items){items=items.filter(Boolean);if(!items.length)return '';const n=items.length,i=(((UI.fc||{})[tab]|0)%n+n)%n;
  return `<div class="mn-fc" data-fc="${tab}" data-n="${n}" data-i="${i}" role="region" aria-roledescription="carousel" aria-label="Featured">
  <div class="mn-ft" style="transform:translateX(${-i*100}%)">${items.map((x,j)=>`<button class="mn-fs ${x.cls||''}" data-a="${x.a}" data-v="${esc(String(x.v??''))}" ${j===i?'':'tabindex="-1" aria-hidden="true"'} style="--fb:${esc(x.bg||'var(--tc)')}"><span class="mn-fv">${x.vis||''}</span><span class="mn-fx"><span class="lab">${x.k||''}</span><b>${x.t||''}</b><span class="mn-fd">${x.s||''}</span></span><span class="mn-fm">More${ico('chev',14)}</span></button>`).join('')}</div>
  ${n>1?`<div class="mn-dots">${items.map((_,j)=>`<button data-a="mnfc" data-v="${tab}:${j}" class="${j===i?'on':''}" aria-label="Story ${j+1} of ${n}"><i></i></button>`).join('')}</div>`:''}</div>`}
// rows: {n name, s status line (html), v 'tab:key' for a sub page, or a/v for any action, ic icon, tag, tt tag tone, hot}
const mnRow=r=>`<button class="mn-row ${r.hot?'mhot':''}" data-a="${r.a||'mnrow'}" data-v="${esc(String(r.v))}"><span class="mn-ri">${ico(r.ic||'list',20)}</span><span class="grow"><b>${r.n}</b><small>${r.s||''}</small></span>${r.tag!=null&&r.tag!==''?`<span class="mn-rt ${r.tt||''}">${r.tag}</span>`:''}${ico('chev',18)}</button>`;
const mnRows=L=>`<div class="mn-rows">${L.filter(Boolean).map(mnRow).join('')}</div>`;
const mnBig=(v,c)=>`<span class="mn-big ${c||''}">${v}</span>`;
const mnVs=(a,b)=>`<span class="mn-vs">${badge(a,40)}<i>vs</i>${badge(b,40)}</span>`;

/* ----- body: section home or sub page ----- */
function mnBody(tab,rc){if(tab==='recruit')return recruitView(); // recruiting draws its own home, lists and prospect page (91-recruit-views.js)
  return mnSubOpen(tab)?mnPage(tab,rc):mnHome(tab,rc)}
function mnHome(tab,rc){const H={home:hubHome,team:teamHome,legacy:progHome,league:lgHome,records:recHome}[tab]||hubHome;return H(rc)}
const HUBP={game:'Game week',ev:'Decision',report:'Weekly report',sched:'Schedule',sbld:'Edit schedule'},TEAMP={ros:'Roster',dep:'Depth chart',prac:'Practice',sch:'Schedule',man:'Manage roster'},
  PROGP={coach:'Coach',staff:'Staff',school:'School & AD',set:'Settings',trophy:'Trophy room',boost:'Budget & facilities'},RECP={hist:'Trophy room',rb:'School records',rbl:'League records'};
function mnTitle(tab){switch(tab){
  case'home':return HUBP[UI.hk]||'Game week';case'team':return TEAMP[UI.rseg]||'Roster';case'legacy':return PROGP[UI.pseg]||'Coach';
  case'league':if(UI.lseg==='sched'&&UI.sid!=null)return tn(UI.sid);return esc((LSEG.find(x=>x[0]===UI.lseg)||LSEG[0])[1]);
  case'records':return RECP[UI.hseg]||'Trophy room';case'recruit':return UI.rpid!=null?'Prospect':recTitle()}return ''}
function mnSubHead(tab){if(!mnSubOpen(tab))return '';const back=tab==='recruit'&&UI.rpid!=null&&UI.pg==='recruit'?'Board':tab==='league'&&UI.lseg==='sched'&&UI.lgRet==='sub'?'Back':tab==='home'&&UI.hk==='sbld'?(UI.sbw!=null?'Weeks':'Schedule'):mnName(tab);
  return `<div class="mn-sh"><button class="mn-bk" data-a="mnback" aria-label="Back to ${esc(back)}">${ico('arrowL',20)}<span>${esc(back)}</span></button><h1>${mnTitle(tab)}</h1></div>`}
function mnPage(tab,rc){
  if(tab==='home'){const k=UI.hk||'game';
    if(k==='ev')return hubEv()||`<div class="card empty"><p class="mu" style="margin:0">No decision is waiting this week.</p></div>`;
    if(k==='report')return hubReport(rc);
    if(k==='sched'){UI.sid=null;return (typeof sbEntry==='function'?sbEntry():'')+schedView(rc)}
    if(k==='sbld')return typeof sbView==='function'?sbView():'';
    if(k==='camp'&&typeof cbView==='function')return cbView();
    return hubTop(rc)+hubEv()+(typeof gpView==='function'?gpView():'')}
  if(tab==='team')return rosterView(true);
  if(tab==='legacy'){const sg=UI.pseg||'coach';return({staff:staffSeg,school:schoolSeg,set:setSeg,trophy:trophySeg,boost:boostSeg,power:typeof powerSeg==='function'?powerSeg:coachSeg}[sg]||coachSeg)(rc)}
  if(tab==='league')return lgBody(UI.lseg||'news',rc);
  if(tab==='records'){const h=UI.hseg||'hist';if(S.rb&&(h==='rb'||h==='rbl'))return rbView();UI.hseg='hist';return S.rb?histSeg().replace(rbTabs(),''):histSeg()}
  return ''}

/* ----- Coach Central ----- */
function hubReport(rc){const parts=[hubRecap(rc),typeof ccHubCard==='function'?ccHubCard():'',flHubRecruit(),lyHubStory(),progHubCard(rc),typeof awHubCard==='function'?awHubCard():''].filter(Boolean).join('');
  return parts||`<div class="card empty"><p class="mu" style="margin:0">Nothing to report yet. Play your first game.</p></div>`}
function hubFeat(rc){const u=S.u,gm=uGame(),L=S.lastRes,F=[];
  if(gm){const op=oth(gm,u),A=T(u),O=T(op);F.push({k:`${S.ph==='reg'?wkLab(S.wk):esc(gLabel(gm))} · ${gm.h===u?'Home':isNeu(gm)?'Neutral':'Road'}${gm.rv?' · Rivalry':''}`,t:`${vsAt(gm)} ${tagOf(op)}${tn(op)}`,
    s:`${recStr(op,rc)} · Offense ${A.off} v ${O.off} · Defense ${A.def} v ${O.def}`,vis:mnVs(u,op),a:'mnrow',v:'home:game',bg:O.c1})}
  else{const I=uIdle();F.push({k:esc(roundName()),t:esc(I.t),s:I.s,vis:badge(u,58),a:'mnrow',v:'home:game'})}
  if(S.ev&&gm)F.push({k:`${ico('bolt',14)} Decision this week`,t:S.ev.tx,s:'Choose before kickoff.',vis:`<span class="mn-ico">${ico('bolt',40)}</span>`,a:'mnrow',v:'home:ev',bg:'#8a6a12',cls:'gold'});
  if(L)F.push({k:'Last result',t:`${L.won?'Win':'Loss'} ${L.us}-${L.them} vs ${tn(L.op)}`,s:`${esc(L.lab)} · ${S.rk[u]<=25?'Now #'+S.rk[u]:'Unranked'}, ${recStr(u,rc)}`,vis:mnBig(L.won?'W':'L',L.won?'W':'L'),a:'mnrow',v:'home:report',bg:T(L.op).c1});
  mnSafe(()=>{const C=S.cc2,I=C&&C.int;if(I&&I.y===S.yr&&S.ph!=='off'){const s=I.s.find(x=>x.st==='p');if(s)F.push({k:`${ico('phone',14)} Phone call`,t:`${tn(s.id)} want to talk`,s:'A bigger school is calling. Listen or turn them down.',vis:badge(s.id,56),a:'mnrow',v:'home:report',bg:T(s.id).c1})}});
  mnSafe(()=>{stSync();const st=S.st,A=st&&(st.a||[]).filter(a=>a.ln&&(a.t===u||a.k==='rec'||a.k==='bub')).sort((x,y)=>y.lw-x.lw);if(A&&A.length&&S.ph!=='off')F.push({k:`${ico('megaphone',14)} Story`,t:esc(STK[A[0].k]||'Storyline'),s:A[0].ln,vis:badge(A[0].t!=null&&S.T[A[0].t]?A[0].t:u,56),a:'mnrow',v:'home:report'})});
  mnSafe(()=>{if(!S.rw||S.ph==='off')return;const vs=visitStakes();if(vs){F.push({k:`${ico('home2',14)} Recruits on campus`,t:`${vs.vs.length} official visit${vs.vs.length>1?'s':''} this week`,s:vs.tx,vis:mnBig(vs.vs.length),a:'tab',v:'recruit'});return}
    const x=(S.rw.sum||[]).find(x=>'chx'.includes(x.k));if(x)F.push({k:`${ico('recruit',14)} Recruiting`,t:x.k==='c'||x.k==='h'?'A new commitment':'Board news',s:x.tx,vis:mnBig(commits().length,'sm'),a:'tab',v:'recruit'})});
  if(typeof cbHubFeat==='function')mnSafe(()=>{const x=cbHubFeat();if(x)F.splice(1,0,x)});
  return F.slice(0,6)}
function homeView(rc){return hubHome(rc)} // Coach Central home (the old long hub is now its sub pages)
function hubHome(rc){const u=S.u,gm=uGame(),L=S.lastRes,left=S.ph==='reg'?S.sch.slice(S.wk).filter(w=>w.some(hasU)).length:0,cc=mnSafe(()=>/cc-call/.test(ccHubCard()),false);
  const news=S.news[0]?mnTx(S.news[0]):'Scores, polls, standings and the playoff picture.';
  const rows=[{v:'home:game',ic:'play',n:'Game week',s:gm?`${vsAt(gm)} ${tagOf(oth(gm,u))}${tn(oth(gm,u))} · ${S.ph==='reg'?wkLab(S.wk):esc(gLabel(gm))}`:esc(uIdle().t)},
    S.ev&&gm?{v:'home:ev',ic:'bolt',n:'Decision',s:'One choice for the staff before kickoff',tag:'1',tt:'y',hot:1}:null,
    {v:'home:report',ic:'megaphone',n:'Weekly report',s:cc?'A school is calling about you':L?`${L.won?'W':'L'} ${L.us}-${L.them} vs ${esc(T(L.op).ab)} · stories, goals, awards`:'Stories, goals and awards',hot:cc,tag:cc?'Call':'',tt:'y'},
    {v:'home:sched',ic:'season',n:'Schedule',s:`${recStr(u,rc)}${S.ph==='reg'?` · ${left} game${left===1?'':'s'} left`:' · season results'}`,tag:typeof sbOpen==='function'&&sbOpen()&&S.ph==='reg'?'Edit':'',tt:'y'},
    {a:'tab',v:'league',ic:'globe',n:'The League',s:esc(news)}];
  if(typeof cbHubRow==='function'){const r=mnSafe(()=>cbHubRow(),null);if(r)rows.splice(1,0,r)}
  if(typeof muHubRow==='function'){const r=mnSafe(()=>muHubRow(),null);if(r)rows.splice(1,0,r)} // Matchup (97h-matchup.js)
  return mnFeat('home',hubFeat(rc))+mnRows(rows)}

/* ----- Team ----- */
function teamHome(rc){ensureAll();const u=S.u,r=S.ur,inj=S.ros.filter(p=>p.inj>0),tg=teamGP(),risky=mnSafe(()=>S.ros.filter(p=>riskOf(p,tg).v>=25).length,0),gm=uGame();
  const st=POS.flatMap(p=>starters(p)),best=st.slice().sort((a,b)=>b.o-a.o)[0],left=S.ph==='reg'?S.sch.slice(S.wk).filter(w=>w.some(hasU)).length:0;
  const F=[{k:'Team overall',t:`${ovr(u)} overall`,s:`Offense ${r.off} · Defense ${r.def} · ${S.ros.length} players`,vis:mnBig(ovr(u)),a:'mnrow',v:'team:ros'}];
  if(best)F.push({k:'Best player',t:`${esc(best.f+' '+best.l)}`,s:`${best.p} · ${yrl(best)} · ${best.o} overall`,vis:mnBig(best.o),a:'pl',v:best.i});
  if(inj.length)F.push({k:'Injuries',t:`${inj.length} player${inj.length>1?'s':''} out`,s:inj.slice(0,3).map(p=>`${p.p} ${esc(p.l)} (${p.inj} wk)`).join(' · '),vis:mnBig(inj.length,'L'),a:'rgrp',v:'INJ'});
  if(risky)F.push({k:'Retention',t:`${risky} at risk of leaving`,s:'Talk to them before the season ends.',vis:mnBig(risky,'Gd'),a:'rgrp',v:'RISK'});
  mnSafe(()=>{const rp=S.prac&&S.prac.rep;if(rp&&S.ph!=='off')F.push({k:'Practice report',t:'This week in practice',s:'Who stood out and who wore down.',vis:`<span class="mn-ico">${ico('whistle',40)}</span>`,a:'mnrow',v:'team:prac'})});
  const rows=[{v:'team:ros',ic:'team',n:'Roster',s:`${S.ros.length} players · ${inj.length} injured`},{v:'team:dep',ic:'list',n:'Depth chart',s:best?`QB1 ${esc((starters('QB')[0]||best).l)} · starters and backups`:'Starters and backups'},
    {v:'team:prac',ic:'whistle',n:'Practice',s:'Practice plan and game-day rotation'},typeof dvTeamRow==='function'?mnSafe(()=>dvTeamRow(),null):null,{v:'team:man',ic:'pen',n:'Manage roster',s:`${mnSafe(()=>Math.max(0,spotsLeft()),0)} open spot${mnSafe(()=>spotsLeft(),0)===1?'':'s'} · release players${S.ph==='off'?' · cut-down day':''}`},{v:'team:sch',ic:'season',n:'Schedule',s:`${recStr(u,rc)}${S.ph==='reg'?` · ${left} left${gm?` · next ${vsAt(gm)} ${esc(T(oth(gm,u)).ab)}`:''}`:''}`},
    {a:'rgrp',v:'INJ',ic:'x',n:'Injuries',s:inj.length?`${inj.length} out this week`:'Nobody hurt',tag:inj.length||'',tt:'L'},{a:'rgrp',v:'RISK',ic:'eye',n:'At risk',s:risky?`${risky} could leave · retention talks`:'Nobody likely to leave',tag:risky||'',tt:'y'}];
  return mnFeat('team',F)+mnRows(rows)}

/* ----- Program ----- */
function progHome(rc){const c=S.coach,l=c.lvl||1,a=xpAt(l),b=xpAt(l+1),B=budget(),st=S.staff||{},hot=hotSeat(),gl=mnSafe(()=>adGoals(),[])||[];
  const aff=Object.values(BUD).some(x=>{const v=x.lv();return v<x.max&&B.left>=x.cost(v)})||mnSafe(()=>FAC.some(f=>facLv(f.k)<FAC_MAX&&B.left>=facCost(f.k)),false);
  const F=[{k:'Head coach',t:`${esc(c.n)} · level ${l}`,s:`${(c.xp-a).toLocaleString()} / ${(b-a).toLocaleString()} XP to level ${l+1}${c.cp>0?` · ${c.cp} coach point${c.cp>1?'s':''} to spend`:''}`,vis:mnBig(l),a:'mnrow',v:'legacy:coach'},
    {k:'Job security',t:`${c.sec} / 100${hot?' · hot seat':''}`,s:`${gl.length} goal${gl.length===1?'':'s'} from the athletic director this season.`,vis:mnBig(c.sec,c.sec<30?'L':''),a:'mnrow',v:'legacy:school'},
    {k:'Program fund',t:`${B.left} to spend`,s:aff?'You can afford a facility or an upgrade.':`Yearly allocation ${B.yearly} · boosters ${mnSafe(()=>(S.bud.inc&&S.bud.inc.boost)||0,0)} this season.`,vis:`<span class="mn-ico">${ico('coin',40)}</span>`,a:'mnrow',v:'legacy:boost'}];
  F.push(...mnSafe(()=>rwProgFeat(),[]));
  if(st.oc&&st.dc)F.push({k:'Coordinators',t:`${esc(st.oc.n)} · ${esc(st.dc.n)}`,s:`Offense level ${st.oc.lv||st.oc.l||1} · Defense level ${st.dc.lv||st.dc.l||1}`,vis:`<span class="mn-ico">${ico('head',40)}</span>`,a:'mnrow',v:'legacy:staff'});
  const rows=[{v:'legacy:coach',ic:'head',n:'Coach',s:`Level ${l} · abilities and archetype`,tag:c.cp>0?c.cp+' pt'+(c.cp>1?'s':''):'',tt:'y',hot:c.cp>0},
    {v:'legacy:staff',ic:'whistle',n:'Staff',s:mnSafe(()=>tbOn()?`Payroll ${payAll()} of ${tbCap()} · ${2+STC.filter(x=>tbP(x.k)).length} on staff`:'',``)||(st.oc&&st.dc?`OC ${esc(st.oc.n)} · DC ${esc(st.dc.n)}`:'Your coordinators')},
    mnSafe(()=>S.pol?{v:'legacy:power',ic:IC.dome?'dome':'rank',n:'Power & politics',s:S.pol.dem?esc(POL_P[S.pol.dem.w].n)+' wants an answer':`Power ${polPow()} · ${S.pol.pc} capital · requests and power moves`,tag:S.pol.dem?'1':'',tt:'y',hot:!!S.pol.dem}:null,null),
    {v:'legacy:school',ic:'rank',n:'School & AD',s:`Job security ${c.sec} · ${gl.length} goal${gl.length===1?'':'s'} · school grades`,hot:hot},
    {v:'legacy:boost',ic:'coin',n:'Budget & facilities',s:mnSafe(()=>`${B.left} in the program fund · ${facSum()} of ${FAC.length*FAC_MAX} facility levels`,''),tag:aff&&!(S.bud&&S.bud.seen)?'Build':'',tt:'y'},
    {v:'legacy:trophy',ic:'legacy',n:'Trophy room',s:mnSafe(()=>{const n=troCount(),h=rwHeld(S.u);return `${n} piece${n===1?'':'s'} on the shelves${h.length?' · '+esc(h[0].tr)+' held':''}`},'Titles, trophies and awards')},
    {v:'legacy:set',ic:'gear',n:'Settings',s:'League sliders, sound, save file, edit a school'},
    {a:'tab',v:'records',ic:'legacy',n:'Records',s:'Trophy room and record books'}];
  return mnFeat('legacy',F)+mnRows(rows)}

/* ----- League ----- */
function lgHome(rc){const u=S.u,one=S.T.map(t=>t.id).sort((a,b)=>S.rk[a]-S.rk[b])[0],cf=T(u).cf,cp=standings(cf).indexOf(u)+1,F=[];
  mnSafe(()=>{stSync();const st=S.st,A=st&&(st.a||[]).filter(a=>a.ln&&!(a.t===u||a.k==='rec'||a.k==='bub')).sort((x,y)=>y.lw-x.lw).slice(0,4);
    for(const a of A||[])F.push({k:'Top story',t:esc(STK[a.k]||'Storyline'),s:a.ln,vis:badge(a.t!=null&&S.T[a.t]?a.t:one,56),a:'mnrow',v:'league:news',bg:S.T[a.t]?T(a.t).c1:'#4f6884'})});
  F.unshift({k:'Number one',t:`#1 ${tn(one)}`,s:`${recStr(one,rc)} · ${esc(cfs(T(one).cf))} · Media poll`,vis:badge(one,58),a:'mnrow',v:'league:t25',bg:T(one).c1});
  for(const n of S.news.slice(0,6-F.length))F.push({k:'Around the league',t:esc(mnTx(n).slice(0,90)),s:'',vis:`<span class="mn-ico">${ico('globe',40)}</span>`,a:'mnrow',v:'league:news',bg:'#4f6884'});
  const now=roundGames(),pend=now.filter(g=>g.hs==null).length,P=mnSafe(()=>postProj(),null),us=P?P.field.indexOf(u)+1:0,ub=P&&P.bowls.find(hasU),wl=(S.aw&&S.aw.wl)||[];
  const st={news:esc(S.news[0]?mnTx(S.news[0]):'Quiet so far'),scores:now.length?`${esc(roundName())} · ${now.length} game${now.length>1?'s':''}${pend?'':' · final'}`:'Last round results',
    t25:`#1 ${tn(one)} · you ${S.rk[u]<=25?'#'+S.rk[u]:'unranked'}`,conf:`${tn(u)} ${ordn(cp)} in ${esc(cfs(cf))}`,
    post:isPost()||S.ph==='off'?'Bracket and bowl results':us?`Projected #${us} seed`:ub?`Projected: ${esc(ub.n)}`:'Outside the picture for now',
    awards:wl[0]?`${esc(wl[0].n)} leads the ${esc(awardName('top'))} race`:'Award watch',records:'League record book'};
  const ic={news:'megaphone',scores:'list',t25:'rank',conf:'list',post:'legacy',awards:'star2',records:'pen'};
  return mnFeat('league',F.slice(0,6))+mnRows(LSEG.map(([k,n])=>({v:'league:'+k,ic:ic[k],n:esc(n==='Playoff'?'Playoff & bowls':n),s:st[k]})))}

/* ----- Records ----- */
function recHome(rc){const c=S.coach,u=S.u,t=T(u),ch=S.champs[0],F=[];
  F.push({k:'Trophy case',t:`${c.nt} national · ${c.cc} conference titles`,s:`${c.yrs} season${c.yrs===1?'':'s'} · ${c.bw} bowl win${c.bw===1?'':'s'} · ${c.po} playoff trip${c.po===1?'':'s'}`,vis:mnBig(c.nt,'Gd'),a:'mnrow',v:'records:hist'});
  if(ch)F.push({k:`${ch.y} champions`,t:esc(T(ch.id)?T(ch.id).n:ch.n),s:'Last season’s national champions.',vis:badge(ch.id,58),a:'mnrow',v:'records:hist',bg:T(ch.id).c1});
  if(t.tr&&t.riv!=null)F.push({k:'Rivalry',t:esc(t.tr),s:`vs ${tn(t.riv)} · your record ${c.rw}-${c.rl}`,vis:mnVs(u,t.riv),a:'mnrow',v:'records:hist',bg:T(t.riv).c1});
  const R0=S.rec[u]||{},rk=Object.keys(R0)[0];if(rk&&R0[rk])F.push({k:'School record',t:`${R0[rk].v.toLocaleString()} · ${esc(R0[rk].n)}`,s:`${R0[rk].y}`,vis:`<span class="mn-ico">${ico('pen',40)}</span>`,a:'mnrow',v:S.rb?'records:rb':'records:hist'});
  const rows=[{v:'records:hist',ic:'legacy',n:'Trophy room',s:`Titles, rivalry, awards, season by season, champions`},
    S.rb?{v:'records:rb',ic:'pen',n:'School records',s:'Single game, season and career marks · coach milestones'}:null,
    S.rb?{v:'records:rbl',ic:'globe',n:'League records',s:'The best marks across every school'}:null,
    {a:'mnrow',v:'league:awards',ic:'star2',n:'Award watch',s:'This season’s races'}];
  return mnFeat('records',F)+mnRows(rows)}

/* ----- the status strip: what needs doing, what remains ----- */
function mnStrip(tab){if(!S||!S.coach)return '';const c=S.coach,l=c.lvl||1,a=xpAt(l),b=xpAt(l+1),pc=cl((c.xp-a)/(b-a)*100,0,100),gm=uGame(),C=[];
  const cell=(a,v,val,lab,cls,lbl)=>`<button class="ms-c ${cls||''}" data-a="${a}" data-v="${esc(String(v))}" aria-label="${esc(lbl||mnTx(lab))}"><b>${val}</b><span>${lab}</span></button>`;
  if(S.ev&&gm)C.push(cell('mnhub','ev',ico('bolt',18),'Decision','mhot','Decision waiting: choose before kickoff'));
  if(S.rw&&(S.ph!=='off'||isOffRec())&&recOpen())C.push(S.rw.auto?cell('tab','recruit',ico('head',18),'Assistants','','Recruiting: assistants are on'):cell('tab','recruit',`${S.hrs}<small>h</small>`,'Recruit left',S.hrs>=5?'y':'',`${S.hrs} recruiting hours left this week`));
  if(gm&&!(tab==='home'&&S.ph!=='off'&&(!mnSubOpen('home')||['game','ev'].includes(UI.hk||'game'))))C.push(cell('mnhub','game',`${badge(oth(gm,S.u),20)}<em>${vsAt(gm)} ${esc(T(oth(gm,S.u)).ab)}</em>`,S.ph==='reg'?wkLab(S.wk):'Next game','ng',`Next game ${vsAt(gm)} ${T(oth(gm,S.u)).n}`));
  if(c.cp>0)C.push(cell('pgo','coach',c.cp,`Coach pt${c.cp>1?'s':''}`,'y',`${c.cp} unspent coach points`));
  else if(progDot())C.push(cell('pgo','school',ico('coin',18),'Upgrade','y','Funds cover an upgrade'));
  const xp=`<button class="ms-c ms-xp" data-a="pgo" data-v="coach" aria-label="Coach level ${l}, ${(c.xp-a).toLocaleString()} of ${(b-a).toLocaleString()} XP"><b>Lv ${l}</b><span class="ms-bar"><i style="width:${pc.toFixed(0)}%"></i></span><span>${(c.xp-a).toLocaleString()}/${(b-a).toLocaleString()} XP</span></button>`;
  return `<div class="mstrip" role="group" aria-label="This week">${C.slice(0,3).join('')}${xp}</div>`}

/* ----- after render: centre the active section tab, wire the feature card ----- */
let MNT=null;
function mnFcGo(el,i){const n=+el.dataset.n;i=((i%n)+n)%n;el.dataset.i=i;(UI.fc||(UI.fc={}))[el.dataset.fc]=i;const tr=el.querySelector('.mn-ft');if(tr)tr.style.transform=`translateX(${-i*100}%)`;
  el.querySelectorAll('.mn-dots button').forEach((d,j)=>d.classList.toggle('on',j===i));
  el.querySelectorAll('.mn-fs').forEach((s,j)=>{if(j===i){s.removeAttribute('tabindex');s.removeAttribute('aria-hidden')}else{s.setAttribute('tabindex','-1');s.setAttribute('aria-hidden','true')}})}
function mnAfter(app,tab){if(typeof document==='undefined'||!app.querySelector)return;
  const bar=app.querySelector('.sb-tabs'),o=bar&&bar.querySelector('.on');if(o&&o.offsetLeft!=null)bar.scrollLeft=Math.max(0,o.offsetLeft-(bar.clientWidth-o.offsetWidth)/2);
  if(MNT){clearInterval(MNT);MNT=null}const el=app.querySelector('.mn-fc');if(!el||+el.dataset.n<2||!el.addEventListener)return;
  el._p=0;let x0=null,y0=0,dx=0,drag=0;const tr=el.querySelector('.mn-ft'),W=()=>el.clientWidth||1;
  el.addEventListener('pointerdown',e=>{el._p=Date.now();x0=e.clientX;y0=e.clientY;dx=0;drag=0},{passive:true});
  el.addEventListener('pointermove',e=>{if(x0==null)return;dx=e.clientX-x0;if(!drag&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(e.clientY-y0))drag=1;if(drag&&tr){tr.style.transition='none';tr.style.transform=`translateX(calc(${-(+el.dataset.i)*100}% + ${dx}px))`}},{passive:true});
  const end=()=>{if(x0==null)return;if(tr)tr.style.transition='';if(drag){if(Math.abs(dx)>W()*.18)mnFcGo(el,+el.dataset.i+(dx<0?1:-1));else mnFcGo(el,+el.dataset.i);el._sw=Date.now()}x0=null;el._p=Date.now()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('pointerleave',end);
  el.addEventListener('click',e=>{if(el._sw&&Date.now()-el._sw<350){e.stopPropagation();e.preventDefault()}},true); // a swipe is not a tap
  el.addEventListener('focusin',()=>{el._p=Date.now()});
  if(reducedMo())return; // no auto-advance with reduced motion
  MNT=setInterval(()=>{if(!el.isConnected){clearInterval(MNT);MNT=null;return}if(document.hidden||Date.now()-(el._p||0)<9000||(el.contains&&el.contains(document.activeElement)&&document.activeElement!==document.body))return;mnFcGo(el,+el.dataset.i+1)},6000)}

/* ----- actions (checked early in act) ----- */
function mnScroll0(){const m=typeof document!=='undefined'&&document.getElementById&&document.getElementById('main');if(m)m.scrollTop=0}
function mnAct(a,v){if(!S||UI.menu||S.live)return false;
  if(a==='tab'){if(v==='hist'){v='records'}UI.pg=null;UI.rpid=null;if(v==='records'&&UI.hseg!=='rb'&&UI.hseg!=='rbl')UI.hseg='hist';if(v!=='league'&&UI.lseg==='sched'){UI.lseg=UI.lsegB||'news';UI.sid=null}return false} // the 'tab' handler in act does the rest
  if(a==='mnfc'){const [t,i]=String(v).split(':');const el=typeof document!=='undefined'&&document.querySelector&&document.querySelector(`.mn-fc[data-fc="${t}"]`);(UI.fc||(UI.fc={}))[t]=+i;if(el){el._p=Date.now();mnFcGo(el,+i)}else render();return true}
  if(a==='mnrow'){const [t,k]=String(v).split(':');UI.tab=t;UI.pg=t;UI.open=null;
    if(t==='home')UI.hk=k;else if(t==='team'){UI.rseg=k;if(k==='ros')UI.rgrp=UI.rgrp==='INJ'||UI.rgrp==='RISK'?'STR':UI.rgrp}else if(t==='legacy')UI.pseg=k;else if(t==='league'){UI.lseg=k;UI.sid=null}else if(t==='records')UI.hseg=k;else if(t==='recruit'){UI.rt=k;UI.rpid=null}
    if(t==='legacy'&&k==='school'&&S.bud)S.bud.seen=1;UI.anim=1;render();mnScroll0();return true}
  if(a==='mnhub'){UI.tab='home';UI.pg='home';UI.hk=v;UI.rpid=null;UI.anim=1;render();mnScroll0();return true}
  if(a==='mnback'){const tab=normTab();
    if(tab==='home'&&UI.hk==='sbld'){if(UI.sbw!=null)UI.sbw=null;else UI.hk='sched';UI.anim=1;render();mnScroll0();return true} // builder: week -> all weeks -> Schedule
    if(tab==='recruit'&&UI.rpid!=null){UI.rpid=null;UI.anim=1;render();const m=document.getElementById&&document.getElementById('main');if(m&&UI.rsy)m.scrollTop=UI.rsy;return true}
    if(tab==='league'&&UI.lseg==='sched'){UI.sid=null;UI.lseg=UI.lsegB||'news';if(UI.lgRet!=='sub')UI.pg=null;UI.lgRet=null;UI.anim=1;render();mnScroll0();return true}
    UI.pg=null;UI.anim=1;render();mnScroll0();return true}
  // deep links that set a segment open that section's sub page; their own handlers do the rest
  if(a==='pgo'){if(v==='hist'){UI.tab='records';UI.pg='records';UI.hseg='hist';UI.anim=1;render();mnScroll0();return true}UI.pg='legacy';return false}
  if(a==='ev'&&UI.pg==='home'&&UI.hk==='ev'){UI.pg=null;return false} // decision made: back to Coach Central
  if(a==='play'||a==='sim'||a==='adv'||a==='simend'){if(UI.pg==='home')UI.pg=null;return false}
  if(a==='rportal'){UI.pg='recruit';return false}
  if(a==='ropen'){if(normTab()!=='recruit'){UI.tab='recruit'}const m=typeof document!=='undefined'&&document.getElementById&&document.getElementById('main');UI.rsy=m?m.scrollTop:0;return false}
  if(a==='go'){UI.pg='league';return false}
  if(a==='team'){if(v==='me'||+v===S.u)UI.pg='team';else{UI.lgRet=normTab()==='league'&&mnSubOpen('league')&&UI.lseg!=='sched'?'sub':UI.lgRet==='sub'&&UI.lseg==='sched'?'sub':'home';UI.pg='league'}return false}
  if(a==='rgrp'){UI.pg='team';UI.tab='team';return false}
  if(['lseg','rseg','pseg','hseg'].includes(a)){UI.pg=normTab();return false}
  return false}

const MNCSS=`
nav.secbar{flex:none;display:flex;align-items:stretch;gap:0;padding:0;background:linear-gradient(180deg,#0d1411,#0a100e);border-top:0;border-bottom:1px solid var(--ln);backdrop-filter:none;grid-template-columns:none}
nav.secbar .sb-ar{flex:none;width:44px;min-height:50px;display:grid;place-items:center;color:var(--ink);background:rgba(255,255,255,.04);border-right:1px solid var(--ln)}
nav.secbar .sb-ar.nx{border-right:0;border-left:1px solid var(--ln)}nav.secbar .sb-ar:active{background:rgba(255,255,255,.12)}
nav.secbar .sb-ar svg{width:22px;height:22px;transform:none}
.sb-tabs{flex:1;display:flex;overflow-x:auto;scrollbar-width:none;scroll-behavior:smooth;-webkit-mask:linear-gradient(90deg,transparent,#000 18px,#000 calc(100% - 18px),transparent);mask:linear-gradient(90deg,transparent,#000 18px,#000 calc(100% - 18px),transparent)}
.sb-tabs::-webkit-scrollbar{display:none}
nav.secbar .sb-t{flex:none;flex-direction:row;gap:7px;min-height:50px;padding:0 14px;color:var(--mu);font:800 16px/1 var(--d);letter-spacing:.05em;white-space:nowrap}
nav.secbar .sb-t svg{width:17px;height:17px;transform:none;opacity:.8}
nav.secbar .sb-t.on{color:var(--ink);background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 55%,transparent),color-mix(in srgb,var(--tc) 22%,transparent))}
nav.secbar .sb-t.on svg{color:var(--tc2);transform:none;opacity:1}
nav.secbar .sb-t.on::before{top:auto;bottom:0;left:10px;right:10px;height:3px;border-radius:3px 3px 0 0;background:var(--tc2)}
nav.secbar .dot{position:static;margin-left:-3px;align-self:flex-start;margin-top:12px;box-shadow:none}
#app.lgl nav.secbar{background:linear-gradient(180deg,#0e141b,#0a0f15)}#app.lgl nav.secbar .sb-t.on{background:linear-gradient(180deg,rgba(207,219,231,.22),rgba(207,219,231,.06))}#app.lgl nav.secbar .sb-t.on::before{background:#cfdbe7}
.mn-sh{flex:none;display:flex;align-items:center;gap:10px;min-height:52px;padding:4px max(10px,env(safe-area-inset-right,0px)) 4px max(8px,env(safe-area-inset-left,0px));background:var(--bg2);border-bottom:1px solid var(--ln)}
.mn-bk{flex:none;display:flex;align-items:center;gap:2px;min-height:44px;min-width:44px;padding:0 12px 0 6px;border-radius:22px;background:var(--pn2);border:1px solid var(--ln2);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.06em;color:var(--ink)}
.mn-bk:active{background:var(--pn3)}.mn-bk span{max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-sh h1{margin:0;flex:1;min-width:0;font:800 22px/1 var(--d);text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
main.mn-main{padding-bottom:18px}
.mn-foot{flex:none;position:relative;z-index:6;background:rgba(8,12,11,.97);border-top:1px solid var(--ln);padding:0 0 env(safe-area-inset-bottom,0px)}
.mn-foot .cta{position:relative;left:auto;right:auto;bottom:auto;margin:8px max(10px,env(safe-area-inset-right,0px)) 0 max(10px,env(safe-area-inset-left,0px));box-shadow:0 6px 18px rgba(0,0,0,.45)}
.mstrip{display:flex;gap:6px;padding:7px max(10px,env(safe-area-inset-right,0px)) 7px max(10px,env(safe-area-inset-left,0px))}
.ms-c{flex:1 1 0;min-width:0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 4px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);color:var(--ink)}
.ms-c:active{background:var(--pn3)}
.ms-c b{display:flex;align-items:center;gap:5px;font:800 18px/1 var(--d);text-transform:uppercase;white-space:nowrap}.ms-c b small{font-size:12px;margin-left:1px;opacity:.8}
.ms-c b em{font-style:normal;font-size:16px}.ms-c b svg{width:18px;height:18px}
.ms-c>span{font:700 10.5px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ms-c.y{border-color:color-mix(in srgb,var(--gold) 45%,var(--ln))}.ms-c.y b{color:var(--gold)}
.ms-c.mhot{background:color-mix(in srgb,var(--gold) 18%,var(--pn));border-color:var(--gold)}.ms-c.mhot b{color:var(--gold)}
.ms-xp{flex:1.25 1 0}.ms-bar{display:block;width:80%;height:5px;border-radius:3px;background:var(--pn3);overflow:hidden}.ms-bar i{display:block;height:100%;background:var(--gold);border-radius:3px}
.mn-fc{position:relative;border-radius:18px;overflow:hidden;background:var(--pn);border:1px solid var(--ln2);touch-action:pan-y;user-select:none;-webkit-user-select:none;box-shadow:0 10px 26px rgba(0,0,0,.45)}
.mn-ft{display:flex;transition:transform .45s var(--ease)}
.mn-fs{flex:0 0 100%;position:relative;display:flex;align-items:center;gap:14px;min-height:150px;padding:12px 16px 40px;text-align:left;color:var(--ink);background:linear-gradient(115deg,color-mix(in srgb,var(--fb) 62%,#000) 0%,color-mix(in srgb,var(--fb) 26%,var(--pn)) 55%,var(--pn) 100%)}
.mn-fs::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.04) 22px 24px);pointer-events:none}
.mn-fs>*{position:relative}
.mn-fv{flex:none;width:92px;display:grid;place-items:center}.mn-fv .badge{filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
.mn-fx{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.mn-fx .lab{display:flex;align-items:center;gap:5px;color:color-mix(in srgb,var(--tc2) 70%,#fff)}.mn-fx .lab svg{width:14px;height:14px}
.mn-fx b{font:800 23px/1.02 var(--d);text-transform:uppercase;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mn-fd{font-size:13.5px;line-height:1.3;color:#cfdad4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mn-fm{position:absolute;right:12px;bottom:15px;display:flex;align-items:center;gap:2px;font:800 12px/1 var(--d);text-transform:uppercase;letter-spacing:.1em;color:var(--mu)}.mn-fm svg{width:14px;height:14px}
.mn-fs.gold .lab{color:var(--gold)}
.mn-dots{position:absolute;left:4px;bottom:0;display:flex}
.mn-dots button{width:44px;height:44px;display:grid;place-items:center}.mn-dots i{display:block;width:8px;height:8px;border-radius:4px;background:rgba(255,255,255,.3);transition:width .25s,background .25s}
.mn-dots button.on i{width:20px;background:var(--tc2)}
.mn-vs{display:flex;align-items:center;gap:2px}.mn-vs i{font:800 13px/1 var(--d);text-transform:uppercase;color:var(--gold);font-style:normal}.mn-vs .badge{width:40px}
.mn-big{display:grid;place-items:center;min-width:76px;height:76px;padding:0 8px;border-radius:18px;background:rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.2);font:800 42px/1 var(--d);color:#fff}
.mn-big.W{color:var(--win);border-color:color-mix(in srgb,var(--win) 50%,transparent)}.mn-big.L{color:var(--loss);border-color:color-mix(in srgb,var(--loss) 50%,transparent)}.mn-big.Gd{color:var(--gold);border-color:color-mix(in srgb,var(--gold) 50%,transparent)}.mn-big.sm{font-size:34px}
.mn-ico{display:grid;place-items:center;width:76px;height:76px;border-radius:50%;background:rgba(0,0,0,.3);color:var(--tc2);box-shadow:0 0 0 2px rgba(255,255,255,.18) inset}.mn-fs.gold .mn-ico{color:var(--gold)}
.mn-rows{display:grid;gap:6px;margin-top:12px}
.mn-row{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:7px 10px 7px 8px;text-align:left;border-radius:14px;background:linear-gradient(180deg,var(--pn2),var(--pn));border:1px solid var(--ln);color:var(--ink)}
.mn-row:active{background:var(--pn3);transform:scale(.99)}
.mn-row>svg.ic:last-child{flex:none;color:var(--mu2)}
.mn-ri{flex:none;width:40px;height:40px;border-radius:11px;display:grid;place-items:center;background:color-mix(in srgb,var(--tc) 30%,var(--pn3));color:var(--tc2)}
.mn-row b{display:block;font:800 19px/1 var(--d);text-transform:uppercase;letter-spacing:.02em}
.mn-row small{display:block;margin-top:4px;font-size:13px;line-height:1.2;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-row.mhot{border-color:color-mix(in srgb,var(--gold) 55%,var(--ln));background:linear-gradient(180deg,color-mix(in srgb,var(--gold) 12%,var(--pn2)),var(--pn))}.mn-row.mhot .mn-ri{background:color-mix(in srgb,var(--gold) 25%,var(--pn3));color:var(--gold)}
.mn-rt{flex:none;min-width:26px;padding:5px 8px;border-radius:9px;background:var(--pn3);font:800 14px/1 var(--d);text-transform:uppercase;text-align:center}.mn-rt.y{background:var(--gold);color:#1a1200}.mn-rt.L{background:var(--loss);color:#2a0600}
#app.lgl .mn-ri{background:#1d2733;color:#cfdbe7}#app.lgl .mn-dots button.on i{background:#cfdbe7}#app.lgl .mn-fx .lab{color:#cfdbe7}
.rwk{margin-top:12px;padding:12px 12px 10px}
.rwh{display:flex;justify-content:space-between;align-items:center;gap:8px}.rwh .mu{color:var(--mu2)}
.rwhr{display:flex;align-items:center;gap:12px;margin:8px 0 10px}.rwhr .big{flex:none;font:800 34px/1 var(--d);font-variant-numeric:tabular-nums}.rwhr .big span{font-size:14px;color:var(--mu);margin-left:4px;letter-spacing:.04em;text-transform:uppercase}.rwhr .hbar{flex:1;margin:0}
.rwg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.rwc{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:64px;padding:7px 2px;border-radius:12px;background:var(--pn2);border:1px solid var(--ln2);color:var(--ink)}
.rwc:active{background:var(--pn3)}.rwc b{font:800 21px/1 var(--d)}.rwc span{font:800 12px/1 var(--d);text-transform:uppercase;letter-spacing:.06em}.rwc small{font-size:11px;line-height:1.1;color:var(--mu);text-align:center}
.rwc.y{border-color:color-mix(in srgb,var(--gold) 50%,var(--ln2))}.rwc.y b{color:var(--gold)}
.rwm{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin-top:8px;padding:6px 10px;border-radius:12px;text-align:left;background:color-mix(in srgb,var(--gold) 10%,var(--pn2));border:1px solid color-mix(in srgb,var(--gold) 40%,var(--ln));color:var(--ink)}
.rwm .grow{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rwm b{flex:none;font:800 14px/1 var(--d);text-transform:uppercase;color:var(--gold)}
.rwk .acts{margin-top:8px}
.chips.rch{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -14px 10px;padding:0 14px}.chips.rch::-webkit-scrollbar{display:none}.chips.rch .chip{flex:none;min-height:44px}.chips.rch .chip b{margin-left:4px;opacity:.75}
.ndc.fx{margin-left:auto;display:flex;align-items:center;gap:4px}.ndc.fx svg{width:15px;height:15px}
.rnote{margin:0 0 8px}
.rneeds{flex-wrap:nowrap}.rneeds{overflow-x:auto;scrollbar-width:none;margin-left:-14px;margin-right:-14px;padding:2px 14px}.rneeds::-webkit-scrollbar{display:none}.rneeds>*{flex:none}
.rpi .rtrack{display:block;height:8px}.rpi .rtrack .th{box-shadow:0 0 0 2px var(--pn)}
.rpln{margin:10px 0 0;font-size:12.5px}.chips.rch .chip{padding:0 13px;font-size:15px}
.rpage{padding-bottom:6px}.rpage .pch{position:relative}
.rpi{margin:12px 0 4px;padding:10px 12px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln)}
.rpil{display:flex;justify-content:space-between;margin-bottom:8px;font:700 14px/1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu)}.rpil b{color:var(--ink)}
.rpas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.rpa{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:84px;padding:8px 4px;border-radius:16px;background:linear-gradient(180deg,var(--pn3),var(--pn2));border:1px solid var(--ln2);color:var(--ink)}
.rpa svg{color:var(--tc2)}.rpa b{font:800 20px/1 var(--d);text-transform:uppercase}.rpa span{font:700 12px/1.1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu);text-align:center}
.rpa:active{transform:scale(.97)}.rpa.on{background:linear-gradient(180deg,var(--tc),color-mix(in srgb,var(--tc) 60%,#000));border-color:var(--tc2);color:var(--tct)}.rpa.on svg,.rpa.on span{color:inherit}
.rpa:disabled{opacity:.42}.rpa.on:disabled{opacity:.8}
.rpw{margin:8px 2px 0;font-size:13px;line-height:1.3;color:var(--mu)}.rpw p{margin:3px 0}.rpw b{font:800 12px/1 var(--d);text-transform:uppercase;letter-spacing:.06em;color:var(--ink);margin-right:4px}
.seg.rpt{margin-top:14px}.seg.rpt button{font-size:14px;padding:0 4px}
.how-l{margin:0;padding-left:18px;font-size:14px;line-height:1.4}.how-l li{margin:6px 0}
@media (prefers-reduced-motion:reduce){.mn-ft,.mn-dots i{transition:none}.sb-tabs{scroll-behavior:auto}}
@media (max-height:700px){.mn-fs{min-height:122px}.mn-row{min-height:52px}}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=MNCSS;document.head.appendChild(st)}
