/* ---------- program views (workstream B): setup flow, Program tab, hub card, AD review ---------- */
const GAB={win:'Now',trad:'Trad',pro:'Pros',brand:'TV',atm:'Crowd',fac:'Facil',aca:'Acad',camp:'Campus',conf:'League',cpres:'Coach',stab:'Staff'};
const AIC={rec:'recruit',mot:'megaphone',tac:'list',mag:'eye',big:'rank',arc:'legacy'};
const FXA={recruitHours:0,visit:0,recruitPitch:0,growth:1,growthYoung:1,injury:1,gameOff:2,gameRun:2,gamePass:2,gameDef:3,gameDefRun:3,gameDefPass:3,composure:4,rivalry:4,post:4,budget:5,security:5,xp:5};
const gcol=v=>({A:'#5be38f',B:'#7fd3ff',C:'#c3d0c9',D:'#ff9b8f'})[gradeLetter(v)[0]];
const adTag=tp=>`<span class="tag ${tp===2?'b':tp===0?'g':''}">${(ADT[tp]||ADT[1]).n}</span>`;
function setRows(st,a){const row=(k,lab,h,opts)=>`<div class="srow"><div class="lab">${lab}</div><div class="seg">${opts.map(([v,n])=>`<button class="${st[k]===v?'on':''}" data-a="${a}" data-v="${k}:${v}">${n}</button>`).join('')}</div><p class="mu sm">${h}</p></div>`;
  return row('diff','Difficulty',(DIFF[st.diff]||DIFF[1]).h,DIFF.map((d,i)=>[i,d.n]))+row('clk','Quarter length','Live games only. Quick and Rapid run an accelerated clock, so games take fewer plays.',CLK.map((c,i)=>[i,c.n]))
   +row('fire','Coach firing',st.fire?'Miss the AD\'s firm goals and you can be let go (never after year one).':'Your job is safe no matter what.',[[1,'On'],[0,'Off']])
   +row('portal','Transfer portal cap','Most incoming transfers a school can add each offseason.',PORT)+row('prog','Coach progression','How fast your coach earns XP.',PSPD)}
function goalRows(gs){return gs.length?`<div class="goals">${gs.map(g=>`<div class="gl ${g.st>0?'ok':g.st<0?'no':''}"><i>${g.st>0?'✓':g.st<0?'✕':''}</i><span class="grow"><b>${esc(g.tx)}</b><span class="${g.f?'':'Gd'}">${g.f?'Firm':'Stretch'}</span></span><em>${esc(g.pr)}</em></div>`).join('')}</div>`:'<p class="mu sm" style="margin:8px 0 0">New goals arrive with the new season.</p>'}
/* ----- new dynasty flow ----- */
function grabSetup(){if(typeof document==='undefined'||!UI.su)return;const g=id=>{const e=document.getElementById(id);return e&&typeof e.value==='string'?e.value.trim():null};const su=UI.su,n=g('cname');if(n!=null)su.n=n;su.cust=su.cust||{};
  for(const [id,k] of [['sn','n'],['sm','m'],['sab','ab'],['sc1','c1'],['sc2','c2']]){const v=g(id);if(v!=null)su.cust[k]=v}}
function progSetupView(){if(!UI.draft)UI.draft=makeDraft();const su=UI.su||(UI.su={st:0,n:'',rg:0,ar:'rec',cf:0,set:{...SET0},cust:{}}),D=UI.draft,prev=S,u0=D.u;S=D;D.u=-1;try{return setupBody(su,D)}finally{D.u=u0;S=prev}}
function setupBody(su,D){const sel=UI.sel!=null&&D.T[UI.sel]?UI.sel:null,t=sel!=null?D.T[sel]:null,st=sel==null?Math.min(su.st,1):su.st,cf=cl(su.cf||0,0,CONF.length-1);
  const steps=`<div class="sus">${['Coach','School','League'].map((n,i)=>`<button class="${i===st?'on':i<st?'dn':''}" data-a="su" data-v="st:${i}" ${i===2&&sel==null?'disabled':''}><b>${i+1}</b>${n}</button>`).join('')}</div>`;
  let body='',sheet='';
  if(st===0){body=`<div class="stp"><span>1</span>Your coach</div><label class="field"><span>Coach name</span><input id="cname" maxlength="24" value="${esc(su.n)}" placeholder="Coach Kleinrock" autocomplete="off"></label>
    <div class="lab" style="margin:4px 0 8px">Home region</div><div class="chips">${REG.map((r,i)=>`<button class="chip ${su.rg===i?'on':''}" data-a="su" data-v="rg:${i}">${esc(r)}</button>`).join('')}</div>
    <div class="lab" style="margin:4px 0 8px">Archetype</div>${['rec','mot','tac'].map(k=>`<button class="arc ${su.ar===k?'on':''}" data-a="su" data-v="ar:${k}"><span class="ai">${ico(AIC[k],22)}</span><span class="grow"><b>${ARCH[k].n}</b><span>${ARCH[k].h}</span></span></button>`).join('')}
    <p class="mu sm">Recruits from your home region warm to you faster. Big careers unlock more archetypes: ${['mag','big','arc'].map(k=>ARCH[k].n).join(', ')}.</p>`;
    if(typeof xferStart==='function')body+=xferStart(); // import a save on a fresh install (82-transfer.js)
    sheet=`<div class="sheet"><button class="btn pri go" data-a="su" data-v="st:1">Choose a school ${ico('chev',20)}</button></div>`}
  if(st===1){const L=D.T.filter(x=>x.cf===cf).map(x=>({x,P:teamPrestige(x.id)})).sort((a,b)=>b.P-a.P||b.x.pr-a.x.pr);
    body=`<div class="stp"><span>2</span>Choose your program</div><div class="chips">${CONF.map((c,i)=>`<button class="chip ${cf===i?'on':''}" data-a="su" data-v="cf:${i}">${esc(cfs(i))}</button>`).join('')}</div>
    <div class="pkl">${L.map(({x,P})=>{const id=x.id,tp=x.adt??1;return `<button class="pk ${sel===id?'on':''}" style="--c:${esc(x.c1)}" data-a="su" data-v="sel:${id}">${badge(id,40)}<span class="grow"><span class="t">${esc(x.n)}</span><span class="stars">${stars(Math.round(P))}</span><span class="pg">${PILLARS.map(pk=>{const v=pillarNum(id,pk);return `<span>${pk.n} <b style="color:${gcol(v)}">${gradeLetter(v)}</b></span>`}).join('')}</span></span><span class="pr"><b>${schoolBudget(id)}</b>Budget${adTag(tp)}</span></button>${sel===id?pickDetail(D,x,P):''}`}).join('')}</div>`;
    sheet=`<div class="sheet two"><button class="btn" data-a="su" data-v="st:0">Back</button><button class="btn pri go" data-a="su" data-v="st:2" ${sel==null?'disabled':''}>${sel==null?'Pick a school':'League settings '+ico('chev',20)}</button></div>`}
  if(st===2){const a=ARCH[su.ar]||ARCH.mot;body=`<div class="stp"><span>3</span>League settings</div><div class="card" style="display:flex;align-items:center;gap:12px;margin-bottom:12px">${badge(sel,48)}<div class="grow"><div class="lab">${esc(su.n||'Coach')} · ${a.n}</div><h3 style="margin:4px 0 0">${esc((su.cust&&su.cust.n)||t.n)}</h3></div></div>
    <div class="card">${setRows(su.set,'sus')}<p class="mu sm" style="margin:0">You can change these later in Program, Settings.</p></div>`;
    sheet=`<div class="sheet two"><button class="btn" data-a="su" data-v="st:1">Back</button><button class="btn pri go" data-a="start">${ico('play',22)} Start dynasty</button></div>`}
  const c1=t?t.c1:'#2c7c44',c2=t?t.c2:'#ffffff';
  return `<div class="setup" style="--tc:${esc(c1)};--tc2:${lum(c2)>.12?esc(c2):'#ffffff'};--tct:${txtOn(c1)}">${st===0?'<div class="splash"><div class="logo">Saturday<span>Dynasty</span></div><p>Build a program. Win on Saturdays. Keep going as long as you want.</p></div>':''}<div class="pad">${steps}${body}</div>${sheet}</div>`}
function pickDetail(D,x,P){const id=x.id,tp=x.adt??1,A=ADT[tp],mem=D.T.filter(y=>y.cf===x.cf),place=mem.filter(y=>y.pr>x.pr).length+1,n=mem.length,
  exp=place<=n*.2?'Contender':place<=n*.5?'Bowl team':place<=n*.8?'Rebuild':'Long climb',rv=x.riv!=null?D.T[x.riv]:null,cu=UI.su.cust||{},v=(k,d)=>esc(cu[k]??d);
  return `<div class="custom" id="pkd" style="--c:${esc(x.c1)}"><div class="trio" style="margin-top:0"><div><b>${schoolBudget(id)}</b><span>Budget / yr</span></div><div><b class="sm2">${A.n}</b><span>Athletic dir.</span></div><div><b class="sm2">${exp}</b><span>Outlook</span></div></div>
  <p class="mu sm" style="margin:0 0 8px">AD ${esc(adName(id))} ${A.h.toLowerCase()}. Prestige ${P} of 5.${rv?` Rival: <b>${esc(rv.n)}</b>${x.tr?' for the '+esc(x.tr):''}.`:''}</p>
  <div class="pills">${PILLARS.map(pk=>{const v=pillarNum(id,pk);return `<div><b style="color:${gcol(v)}">${gradeLetter(v)}</b><span class="pn">${pk.n}</span><span class="ps">${pillarKs(pk).filter(k=>k!=='cpres'&&k!=='stab').map(k=>{const g=gradeNum(id,k);return `${GAB[k]} <i style="color:${gcol(g)}">${gradeLetter(g)}</i>`}).join(' · ')}</span></div>`}).join('')}</div>
  <div class="lab" style="margin:16px 0 8px">Make it yours (optional)</div>
  <div class="${x.m?'row2':''}"><label class="field"><span>School</span><input id="sn" maxlength="22" value="${v('n',x.n)}"></label>${x.m?`<label class="field"><span>Mascot</span><input id="sm" maxlength="18" value="${v('m',x.m)}"></label>`:''}</div>
  <div class="row3"><label class="field"><span>Short</span><input id="sab" maxlength="4" value="${v('ab',x.ab)}"></label><label class="field"><span>Main</span><input id="sc1" type="color" value="${v('c1',x.c1)}"></label><label class="field"><span>Trim</span><input id="sc2" type="color" value="${v('c2',x.c2)}"></label></div></div>`}
/* ----- Program tab ----- */
function programView(rc){const sg=UI.pseg||'coach';
  return `<div class="seg">${[['coach','Coach'],['staff','Staff'],['school','School'],['hist','History'],['set','Settings']].map(([k,n])=>`<button class="${sg===k?'on':''}" data-a="pseg" data-v="${k}">${n}</button>`).join('')}</div>`+({staff:staffSeg,school:schoolSeg,hist:histSeg,set:setSeg}[sg]||coachSeg)(rc||recs())}
function radarSVG(){const ab=S.coach.ab||{},n=AX.length,cx=160,cy=124,R=80,ar=(ARCH[S.coach.ar]||{}).fx||{};
  const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [+(cx+Math.cos(a)*r).toFixed(1),+(cy+Math.sin(a)*r).toFixed(1)]},poly=f=>AX.map((_,i)=>pt(i,f(i)).join(',')).join(' ');
  const hv=AX.map((_,i)=>{const L=ABIL.filter(x=>x.c===i);return [L.reduce((s,x)=>s+(ab[x.k]||0),0),L.reduce((s,x)=>s+x.max,0)]}),av=AX.map((_,i)=>Object.keys(ar).some(k=>FXA[k]===i)?.32:.08);
  return `<svg viewBox="0 0 320 256" class="radar" role="img" aria-label="Coach ability radar">${[.25,.5,.75,1].map(f=>`<polygon points="${poly(()=>R*f)}" fill="none" stroke="rgba(255,255,255,${f===1?.22:.1})"/>`).join('')}${AX.map((_,i)=>{const [x,y]=pt(i,R);return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.1)"/>`}).join('')}
  <polygon points="${poly(i=>R*av[i])}" fill="none" stroke="var(--gold)" stroke-dasharray="4 3" stroke-opacity=".7"/>
  <polygon points="${poly(i=>R*Math.max(.05,hv[i][0]/hv[i][1]))}" style="fill:var(--tc);fill-opacity:.5;stroke:var(--tc2);stroke-width:2"/>
  ${AX.map((a,i)=>{const [x,y]=pt(i,R+24);return `<text x="${x}" y="${y-2}" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="12" letter-spacing=".5" fill="#f2f6f3">${a.toUpperCase()}</text><text x="${x}" y="${y+11}" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="11" fill="#97aba1">${hv[i][0]}/${hv[i][1]}</text>`}).join('')}</svg>`}
function coachSeg(rc){const c=S.coach,l=c.lvl||1,a=xpAt(l),b=xpAt(l+1),pc=cl((c.xp-a)/(b-a)*100,0,100),A=ARCH[c.ar]||ARCH.mot,ini=esc(String(c.n||'C').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase()),ab=c.ab||{};
  return `<div class="card"><div class="coach"><div class="av">${ini}</div><div style="flex:1;min-width:0"><div class="lab">Head coach · ${esc(REG[c.rg]||'')}</div><h3 style="font-size:26px;margin:4px 0 6px">${esc(c.n)}</h3><span class="tag t">${A.n}</span> <span class="tag">Level ${l}</span></div></div>
  <div class="mrow"><span>XP</span><div class="meter y"><i style="width:${pc}%"></i></div><b>${l+1}</b></div><div class="mu sm" style="margin-top:4px">${(c.xp-a).toLocaleString()} / ${(b-a).toLocaleString()} XP to level ${l+1}${c.sx?` · +${c.sx} this season`:''}</div>
  <div class="stats3"><div><b>${c.w+(S.ph!=='off'?rc[S.u].w:0)}-${c.l+(S.ph!=='off'?rc[S.u].l:0)}</b><span>Career</span></div><div><b class="Gd">${c.nt}</b><span>Natl titles</span></div><div><b>${c.cc}</b><span>Conf titles</span></div></div>
  <div class="mrow"><span>Reputation</span><div class="meter"><i style="width:${c.rep}%"></i></div><b>${c.rep}</b></div><div class="mrow"><span>Job security</span><div class="meter ${c.sec<30?'r':''}"><i style="width:${c.sec}%"></i></div><b>${c.sec}</b></div></div>
  <h2>Ability tree <span class="tag ${c.cp>0?'y':''}" style="margin-left:auto">${c.cp} coach pt${c.cp===1?'':'s'}</span></h2><div class="card">${radarSVG()}<p class="mu sm" style="margin:4px 0 0;text-align:center">Filled: your abilities. Dashed: your archetype's strengths. Earn a point each level.</p></div>
  ${AX.map((x,i)=>`<div class="abg"><div class="lab">${x}</div>${ABIL.filter(z=>z.c===i).map(z=>{const t=ab[z.k]||0,mx=t>=z.max,can=!mx&&c.cp>0;return `<div class="abr"><div class="grow"><div class="t">${z.n}</div><div class="s">${z.h} per tier</div><div class="pips">${Array.from({length:z.max},(_,j)=>`<i class="${j<t?'on':''}"></i>`).join('')}</div></div><button class="btn sm ${can?'pri':''}" data-a="ab" data-v="${z.k}" ${can?'':'disabled'} aria-label="Upgrade ${z.n}">${mx?'Max':ico('plus',18)}</button></div>`}).join('')}</div>`).join('')}
  <h2>Archetype</h2>${Object.entries(ARCH).map(([k,x])=>{const un=c.unl.includes(k),on=c.ar===k;return `<div class="arc ${on?'on':''} ${un?'':'lk'}"><span class="ai">${ico(AIC[k],22)}</span><span class="grow"><b>${x.n}</b><span>${un?x.h:'Locked: '+x.un+' ('+x.pg(c)+')'}</span></span>${on?'<span class="tag t">Active</span>':un?`<button class="btn sm" data-a="arch" data-v="${k}" ${c.arY===S.yr?'disabled':''}>Switch</button>`:''}</div>`}).join('')}
  <p class="mu sm">You can switch archetype once per season.</p>
  <h2>Recent XP</h2>${c.xpl.length?`<div class="list">${c.xpl.slice(0,6).map(x=>`<div class="li"><div class="grow"><div class="t">${esc(x.w)}</div><div class="s">${x.y}</div></div><span class="res W">+${x.n}</span></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Win games, hit goals and sign recruits to earn XP.</p></div>'}`}
function schoolSeg(){const u=S.u,t=T(u),c=S.coach,tp=adtOf(u),A=ADT[tp]||ADT[1],B=budget(),P=teamPrestige(u),pv=gradePrev(),fire=setting('fire');
  return `<div class="card"><div class="coach"><div class="av adv">AD</div><div style="flex:1;min-width:0"><div class="lab">Athletic director</div><h3 style="margin:4px 0 6px">${esc(adName(u))}</h3>${adTag(tp)} <span class="mu sm">${A.h}</span></div></div>
  <div class="mrow"><span>Job security</span><div class="meter ${c.sec<30?'r':c.sec<50?'y':''}"><i style="width:${c.sec}%"></i></div><b>${c.sec}</b></div>
  ${hotSeat()?'<div class="hot">Hot seat. Hit your firm goals or you may be let go.</div>':''}
  <div class="lab" style="margin-top:14px">${S.ad&&S.ad.y?S.ad.y:S.yr} goals</div>${goalRows(adGoals())}
  <p class="mu sm" style="margin:10px 0 0">Firm goals are expectations: miss one and security drops. Stretch goals add security and XP. ${!fire?'Firing is off in league settings.':c.ten<1?'First-year coaches cannot be fired.':''}</p></div>
  <h2>Budget <span class="tag y" style="margin-left:auto">${B.left} available</span></h2><div class="card"><div class="stats3" style="margin:0 0 6px"><div><b>${B.yearly}</b><span>Yearly</span></div><div><b>${B.spent}</b><span>Spent</span></div><div><b class="Gd">${B.left}</b><span>Available</span></div></div><p class="mu sm" style="margin:0">The yearly budget grows with prestige. Wins and boosters add funds; up to half of what you don't spend carries over.</p></div>
  <div class="upg" style="margin-top:10px">${Object.entries(BUD).map(([k,x])=>{const l=x.lv(),mx=l>=x.max,cs=x.cost(l);return `<div class="up"><div class="t">${x.n}</div><div class="pips">${Array.from({length:x.max},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div><div class="s">${x.h}</div><button class="btn sm ${!mx&&B.left>=cs?'pri':''}" data-a="bup" data-v="${k}" ${mx||B.left<cs?'disabled':''}>${mx?'Maxed':cs}</button></div>`}).join('')}</div>
  <h2>My school</h2><div class="card" style="display:flex;align-items:center;gap:12px">${badge(u,52)}<div class="grow"><h3 style="margin:0 0 4px">${tn(u)}</h3><span class="stars">${stars(Math.round(P))}</span> <span class="mu sm">Prestige ${P}</span></div></div>
  ${PILLARS.map(pk=>{const pvN=pillarNum(u,pk);return `<div class="pilh"><span class="glt" style="color:${gcol(pvN)}">${gradeLetter(pvN)}</span><div class="grow"><div class="t">${pk.n}</div><div class="s">${esc(pk.h)}</div></div></div><div class="list">${pillarKs(pk).map(k=>{const g=GRADES.find(x=>x.k===k)||{n:k,h:''},v=gradeNum(u,k),p=pv&&pv.v[k],d=p==null?0:v-p;return `<div class="li"><span class="glt sm" style="color:${gcol(v)}">${gradeLetter(v)}</span><div class="grow"><div class="t">${esc(g.n)}</div><div class="s">${esc(g.h)}</div></div>${d>=2?`<i class="dl up">▲${d}</i>`:d<=-2?`<i class="dl dn">▼${-d}</i>`:'<i class="dl mu">–</i>'}</div>`}).join('')}</div>`}).join('')}<p class="mu sm">Arrows compare with the end of last season. Playing time and Close to home depend on each recruit, so they show on his card.</p>`}
function histSeg(){if(S.rb&&(UI.hseg==='rb'||UI.hseg==='rbl'))return rbTabs()+rbView(); // record book (56-records.js)
  const c=S.coach,R0=S.rec[S.u]||{},rk={py:'Passing yards',pt:'Passing TDs',ry:'Rushing yards',cy:'Receiving yards',sk:'Sacks',w:'Wins'},tr=[];
  for(const h of S.hist){if(h.post==='National champions')tr.push([h,'National champions',1]);if(h.cc)tr.push([h,'Conference champions']);if(/^Won the /.test(h.post||''))tr.push([h,h.post.slice(8)+' champions'])}
  const tt=T(S.u);
  return `${S.rb?rbTabs():''}<div class="card"><div class="tcase">${[[c.nt,'Natl titles',1],[c.cc,'Conf titles'],[c.bw,'Bowl wins'],[c.po,'Playoff trips'],[c.t5||0,'Top-5 classes'],[c.yrs,'Seasons']].map(([v,l,y])=>`<div><b class="${y?'Gd':''}">${v}</b><span>${l}</span></div>`).join('')}</div></div>
  <h2>Trophy room</h2>${tr.length?`<div class="list">${tr.map(([h,n,y])=>`<div class="li"><span class="ti2" ${y?'':'style="opacity:.75"'}>${ico('legacy',20)}</span><div class="grow"><div class="t">${esc(n)}</div><div class="s">${h.y} · ${esc(h.n)} · ${h.w}-${h.l}</div></div></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Win a bowl or a title and it goes on the shelf here.</p></div>'}
  ${tt.tr&&tt.riv!=null?`<h2>Rivalry</h2><div class="card troph"><div class="ti">${ico('legacy',28)}</div><div style="flex:1"><h3>${esc(tt.tr)}</h3><div class="mu sm">vs ${tn(tt.riv)}, every year</div></div><div style="text-align:right"><div class="num">${c.rw}-${c.rl}</div><div class="lab">Your record</div></div></div>`:''}
  ${typeof awHistSeg==='function'?awHistSeg():''}
  <h2>Season by season</h2>${S.hist.length?`<div class="list">${S.hist.map(h=>`<div class="li"><div class="wk"><b style="font-size:17px">${h.y}</b></div><div class="grow"><div class="t">${esc(h.n)} · ${h.w}-${h.l}</div><div class="s">${esc(h.post)}${h.cc?' · Conf champs':''}</div></div><span class="tag ${h.post==='National champions'?'y':''}">${h.rk<=25?'#'+h.rk:'NR'}</span></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Your first season is under way.</p></div>'}
  ${S.rb?`<h2>Record book</h2><button class="card rb-go" data-a="hseg" data-v="rb"><span class="ti2">${ico('legacy',20)}</span><span class="grow"><b>School and league records</b><span class="mu sm">Single game, season and career marks, plus coach milestones</span></span>${ico('chev',16)}</button>`:''}
  <h2>Champions</h2>${S.champs.length?`<div class="list">${S.champs.slice(0,20).map(x=>`<div class="li ${x.id===S.u?'me':''}"><span class="rk" style="width:44px">${x.y}</span>${badge(x.id,28)}<div class="grow t">${esc(T(x.id)?T(x.id).n:x.n)}</div></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Crowned after the first playoff.</p></div>'}`}
function setSeg(){const t=T(UI.edit??S.u),dk=UI.dk||{};
  return `<h2>League settings</h2><div class="card">${setRows(S.set,'set')}</div>${slCard()}${flSetOpts()}
  ${typeof xferCard==='function'?xferCard():''}
  <details class="set" data-k="edit" ${dk.edit||UI.edit!=null?'open':''}><summary>Edit a school</summary><div><label class="field"><span>School to edit</span><select id="eid">${S.T.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.n)}${x.id===S.u?' (yours)':''}</option>`).join('')}</select></label><label class="field"><span>School</span><input id="en" maxlength="22" value="${esc(t.n)}"></label>
  <div class="row3"><label class="field"><span>Short</span><input id="eab" maxlength="4" value="${esc(t.ab)}"></label><label class="field"><span>Main</span><input id="ec1" type="color" value="${esc(t.c1)}"></label><label class="field"><span>Trim</span><input id="ec2" type="color" value="${esc(t.c2)}"></label></div><button class="btn pri wide" data-a="saveTeam">Save school</button></div></details>
  <details class="set" data-k="save" ${dk.save?'open':''}><summary>Save file</summary><div><p class="mu sm">Your dynasty saves to your account after every game. A save code is a spare copy you can keep anywhere.</p><button class="btn sm" data-a="copy">Copy save code</button><label class="field" style="margin-top:12px"><span>Paste a save code</span><textarea id="code" spellcheck="false"></textarea></label><button class="btn sm" data-a="load">Load save code</button>
  <div style="border-top:1px solid var(--ln);margin-top:16px;padding-top:14px"><div class="lab" style="margin-bottom:8px">Start over</div><button class="btn sm" data-a="reset" style="${UI.reset?'background:#a4161a;color:#fff;border-color:#a4161a':''}">${UI.reset?'Tap again to erase':'Erase this dynasty'}</button></div></div></details>`}
/* ----- hub card, offseason AD review, nav dot ----- */
function progHubCard(){if(!S.ad||!S.coach)return '';const c=S.coach,hot=hotSeat(),tp=adtOf(S.u),l=c.lvl||1,pc=cl((c.xp-xpAt(l))/(xpAt(l+1)-xpAt(l))*100,0,100),L=S.lastRes;
  return `<button class="card adc" data-a="pgo" data-v="${c.cp>0?'coach':'school'}"><div class="adh"><span class="lab">Job security</span>${hot?'<span class="tag b">Hot seat</span>':adTag(tp)}<b class="${c.sec<30?'L':''}">${c.sec}</b></div><div class="meter ${c.sec<30?'r':c.sec<50?'y':''}"><i style="width:${c.sec}%"></i></div>
  ${goalRows(adGoals())}<div class="xpl"><span class="tag t">Lv ${l}</span><div class="meter y"><i style="width:${pc}%"></i></div>${c.cp>0?`<span class="tag y">${c.cp} coach pt${c.cp>1?'s':''}</span>`:L&&L.xp?`<span class="mu sm">+${L.xp} XP</span>`:''}</div></button>`}
function progAdReview(){const o=S.off,r=o&&o.ad;if(!r)return '';const A=ADT[r.tp]||ADT[1];
  return `<div class="card" style="margin-bottom:10px"><div class="lab">AD review · ${A.n} · ${esc(adName(S.u))}</div><div style="display:flex;align-items:baseline;gap:10px;margin:6px 0 2px"><span class="num" style="font-size:40px">${r.a}</span><b class="${r.d>=0?'W':'L'}" style="font-size:20px">${r.d>=0?'+':''}${r.d}</b><span class="mu sm">job security</span></div>${goalRows(r.res)}
  ${o.xp?`<div class="mu sm" style="margin-top:10px">+${o.xp.toLocaleString()} coach XP this season · Level ${S.coach.lvl}</div>`:''}${(o.unl||[]).map(k=>`<div style="margin-top:8px"><span class="tag y">Unlocked archetype: ${ARCH[k].n}</span></div>`).join('')}</div>`}
// Dot for unspent coach points, or for funds that cover an upgrade until you have looked at the budget this year.
const progDot=()=>!!(S.coach&&(S.coach.cp>0||(!(S.bud&&S.bud.seen)&&Object.values(BUD).some(x=>{const l=x.lv();return l<x.max&&S.pts>=x.cost(l)}))));
/* ----- actions (called first from act) ----- */
function progAct(a,v){
  if(!S){if(a==='su'||a==='sus'){grabSetup();const su=UI.su;if(!su)return true;const [k,x]=String(v).split(':');
      if(a==='sus'){if(k in SET0)su.set[k]=+x}else if(k==='sel'){if(UI.sel!==+x){UI.sel=+x;su.cust={}}}else if(k==='ar'){if(ARCH[x])su.ar=x}else su[k]=+x;
      if(k==='st'||k==='cf')UI.anim=1;render();
      if(typeof document!=='undefined'&&document.querySelector){if(k==='st'){const m=document.querySelector('.setup');if(m)m.scrollTop=0}if(k==='sel'){const d=document.getElementById('pkd');if(d&&d.scrollIntoView)d.scrollIntoView({behavior:'smooth',block:'nearest'})}}return true}
    if(a==='start'){if(UI.sel==null||!UI.su)return true;grabSetup();startDynasty(UI.su,UI.sel,UI.draft);UI.draft=null;UI.su=null;UI.tab='home';UI.pseg='coach';UI.anim=1;save();render();return true}
    return false}
  if(S.live)return false;
  if(a==='pseg'){UI.pseg=v;if(v==='school'&&S.bud)S.bud.seen=1;UI.anim=1;render();return true}
  if(a==='hseg'){UI.hseg=v;UI.anim=1;render();const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0;return true}
  if(a==='pgo'){UI.tab='legacy';UI.pseg=v;if(v==='school'&&S.bud)S.bud.seen=1;UI.open=null;UI.anim=1;render();const m=typeof document!=='undefined'&&document.getElementById('main');if(m)m.scrollTop=0;return true}
  if(a==='ab'){const x=ABIL.find(z=>z.k===v);if(x&&buyAbility(v)){save();render();toast(`${x.n} is now tier ${S.coach.ab[v]}`)}return true}
  if(a==='arch'){if(setArch(v)){save();render();toast(`You are now a ${ARCH[v].n}`)}else toast('You can switch archetype once per season');return true}
  if(a==='bup'){if(buyUpgrade(v)){save();render();toast(`${BUD[v].n} upgraded`)}else toast('Not enough funds');return true}
  if(a==='set'){const [k,x]=String(v).split(':');if(k in SET0){S.set[k]=+x;save();render()}return true}
  return false}
/* ----- styles ----- */
const PCSS=`.sus{display:flex;gap:6px;margin:14px 0 0}.sus button{flex:1;min-height:44px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu);display:flex;align-items:center;justify-content:center;gap:6px}
.sus button b{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--pn3);font-size:12px}.sus button.on{color:var(--ink);border-color:var(--tc2)}.sus button.on b,.sus button.dn b{background:var(--tc);color:var(--tct)}
.arc{display:flex;align-items:center;gap:12px;width:100%;padding:12px;margin-bottom:8px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);text-align:left;min-height:64px}
.arc.on{border-color:var(--tc2);box-shadow:0 0 0 1px var(--tc2);background:linear-gradient(120deg,color-mix(in srgb,var(--tc) 35%,var(--pn2)),var(--pn))}.arc.lk{opacity:.6}
.arc .ai{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--pn3);color:var(--gold)}.arc .grow{flex:1;min-width:0}
.arc b{display:block;font:800 18px/1.05 var(--d);text-transform:uppercase}.arc .grow>span{display:block;font-size:13px;color:var(--mu);line-height:1.3;margin-top:3px}.arc .btn{flex:none}
.pkl{display:flex;flex-direction:column;gap:8px}
.pk{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border-radius:14px;background:linear-gradient(110deg,color-mix(in srgb,var(--c) 32%,var(--pn2)),var(--pn) 65%);border:1px solid var(--ln);text-align:left;min-height:64px}
.pk:active{transform:scale(.98)}.pk.on{border-color:#fff;box-shadow:0 0 0 2px #fff}.pk .grow{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.pk .t{font:800 19px/1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pk .pg{display:flex;flex-wrap:wrap;width:100%;gap:4px 10px;font:700 11px/1 var(--d);text-transform:uppercase;letter-spacing:.05em;color:var(--mu);white-space:nowrap}.pk .pg b{font-size:14px}.pk .pg>span{flex:none}
.pk .pr{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font:700 10px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}.pk .pr b{font:800 22px/1 var(--d);color:var(--ink)}
#pkd{margin:0}.pills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:4px}.pills>div{border-radius:12px;background:var(--pn);border:1px solid var(--ln);padding:10px;min-width:0}
.pills b{font:800 26px/1 var(--d);margin-right:6px}.pills .pn{font:800 16px/1 var(--d);text-transform:uppercase;letter-spacing:.05em}.pills .ps{display:block;margin-top:6px;font:700 11px/1.35 var(--d);text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}.pills .ps i{font-style:normal}
.pilh{display:flex;align-items:center;gap:10px;margin:14px 0 6px}.pilh .t{font:800 18px/1 var(--d);text-transform:uppercase;letter-spacing:.04em}.pilh .s{font-size:12px;color:var(--mu);margin-top:3px}.glt.sm{font-size:20px}
.sheet.two{display:flex;gap:8px}.sheet.two>.btn:first-child{flex:none;min-height:60px}
.srow .lab{margin:4px 0 6px}.srow .seg{margin-bottom:4px}.srow .seg button{min-height:44px;font-size:14px;padding:0 2px}.srow p{margin:2px 0 12px}
.radar{display:block;width:100%;max-width:360px;margin:0 auto}
.abg{margin-top:14px}.abg>.lab{margin-bottom:6px}
.abr{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);margin-bottom:6px}.abr .grow{flex:1;min-width:0}
.abr .t{font:800 16px/1 var(--d);text-transform:uppercase}.abr .s{font-size:12px;color:var(--mu);margin:3px 0 7px}.abr .btn{flex:none;min-width:52px;min-height:44px}
.goals{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.gl{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--ln)}
.gl>i{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:800 14px/1 var(--d);font-style:normal;border:2px solid var(--ln2);color:var(--mu)}
.gl.ok>i{background:var(--win);border-color:var(--win);color:#04210f}.gl.no>i{background:var(--loss);border-color:var(--loss);color:#2a0702}
.gl .grow{flex:1;min-width:0}.gl .grow b{display:block;font:700 15px/1.1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gl .grow span{display:block;margin-top:2px;font:700 11px/1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}.gl .grow span.Gd{color:var(--gold)}
.gl em{font:800 15px/1 var(--d);font-style:normal;color:var(--ink);white-space:nowrap}
.adc{display:block;width:100%;text-align:left;margin-top:12px}.adh{display:flex;align-items:center;gap:8px;margin-bottom:8px}.adh b{margin-left:auto;font:800 26px/1 var(--d)}
.xpl{display:flex;align-items:center;gap:8px;margin-top:10px}.xpl .meter{flex:1}
.hot{margin-top:10px;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--loss) 18%,var(--pn3));color:#ffd1cb;font:700 14px/1.2 var(--d);text-transform:uppercase;letter-spacing:.03em}
.tcase{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center}.tcase>div{padding:10px 4px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}
.tcase b{display:block;font:800 28px/1 var(--d)}.tcase span{display:block;margin-top:4px;font:700 11px/1.1 var(--d);text-transform:uppercase;letter-spacing:.08em;color:var(--mu)}
.glt{flex:none;width:40px;text-align:center;font:800 26px/1 var(--d)}
.ti2{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--gold) 20%,var(--pn3));color:var(--gold)}
.av.adv{font-size:22px;background:var(--pn3);color:var(--ink);border-color:var(--ln2)}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=PCSS;document.head.appendChild(st)}
