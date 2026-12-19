/* ---------- Program > School: one dashboard for the school economy (76-school.js) ----------
   econSeg(): rating tiles (letter, number, arrow vs last season; tap for "why it moved" in a sheet, UI.scw), the fund
   bar (in / spent / committed / left) with a next-season forecast, the classroom score, school investments, the capital
   campaign, the endowment, the NIL collective, a donor pledge, the five power players, drill-downs to Budget &
   facilities, Power & politics and School & AD (all kept), and the Year in review receipt.
   Offseason step 'school' (Year in review, at 85): the receipt and the campaign pick.
   Taps (scAct, ahead of progAct): scw scwx scinv scsh sccol scauto sccmp scdw scgive scend scwd scchair. */
PROGP.econ='School';
const SC_TILE=[['aca','Academics'],['camp','Campus life'],['fac','Facilities'],['atm','Crowd'],['brand','TV spotlight'],['trad','Tradition'],['pro','Pro pipeline']];
const SC_HOW={aca:'Academic support, the classroom score, president favor, an Academic Center and an endowed chair raise it, at most 2 a season. Cut the support and it slides back.',
  camp:'Campus life spending, winning, bowl wins, home sellouts and a Student Village raise it, at most 2 a season.',
  fac:'Built on Budget & facilities: five facility lines, every level counts.',
  atm:'Prestige sets the base. Fan experience, sellouts, the home record and the stadium line add to it, at most 3 a season.',
  brand:'Rankings, TV games and buzz. It also drives merchandise and TV money.',
  trad:'Follows prestige slowly, at most 3 a season: win for years and it climbs.',
  pro:'Players drafted in the last four drafts, and a fading memory of recent drafts above the league average.'};
const scArrow=d=>d>=1?`<i class="sc-ar up">\u25B2${d}</i>`:d<=-1?`<i class="sc-ar dn">\u25BC${-d}</i>`:'<i class="sc-ar mu">\u2013</i>';
function scPrevV(){const C=S.sc;if(C.snap&&C.snap.y>=S.yr-1&&(S.ph==='off'?C.snap.y===S.yr:C.snap.y===S.yr-1))return C.snap.b;const p=gradePrev();return p?p.v:null}
function scTiles(){const u=S.u,pv=scPrevV();return `<div class="sc-tiles">${SC_TILE.map(([k,n])=>{const v=gradeNum(u,k),p=pv&&pv[k],d=p==null?0:v-p;
  return `<button class="sc-tile" data-a="scw" data-v="${k}" aria-label="${n}: ${gradeLetter(v)}, ${v}. Why it moved"><span class="sc-tl">${n}</span><span class="sc-tg" style="color:${gcol(v)}">${gradeLetter(v)}</span><span class="sc-tn">${v}${scArrow(d)}</span></button>`}).join('')}</div>`}
function scFund(){const b=S.bud||{},I=fundIn().filter(x=>x.k!=='carry'),inS=I.reduce((a,x)=>a+x.v,0),car=(b.inc&&b.inc.carry)||0,sp=b.sp||0,left=Math.max(0,Math.round(S.pts||0)),F=scForecast(),com=F.inv+F.pay,tot=Math.max(1,car+inS);
  const w=x=>cl(x/tot*100,0,100).toFixed(1);
  return `<div class="card sc-fund"><div class="stats3" style="margin:0 0 8px"><div><b class="W">+${inS}</b><span>In this season</span></div><div><b class="L">-${sp}</b><span>Spent</span></div><div><b class="Gd">${left}</b><span>Left</span></div></div>
  <div class="sc-bar" role="img" aria-label="${car} carried over, ${inS} came in, ${sp} spent, ${left} left"><i class="s" style="width:${w(sp)}%"></i><i class="l" style="width:${w(left)}%"></i></div>
  <div class="sc-leg"><span><i class="s"></i>Spent</span><span><i class="l"></i>Left</span><span>${car} carried in</span></div>
  <p class="mu sm" style="margin:8px 0 0">Next season, already committed: <b>${com}</b> (staff pay ${F.pay}, school investments ${F.inv}). Forecast to start next season with about <b>${Math.max(0,F.net)}</b>: ${F.carry} carried over, allocation ${F.al}, conference share ${F.cf}${F.ei?`, endowment interest ${F.ei}`:''}, minus what is committed.</p>
  <div class="sc-in">${I.map(x=>`<span class="tag">${esc(x.n)} +${x.v}</span>`).join('')}</div></div>`}
function scClassCard(){const C=S.sc,R=csRoll(),cur=csCalc(),K=C.cs,pen=scPen(),pos=v=>cl((v-30)/69*100,0,100).toFixed(1);
  const st=K.b>=2?'Two seasons under 60. A third costs a scholarship and 2 recruiting hours a week.':K.b===1?'Warning: under 60. Another season there and the faculty and president lose patience.':R>=80?'Honor roll: capital, president favor and a small grant each season.':R<64?'Close to the 60 line. Academic support and study hall help.':'In good standing. 80 or more makes the honor roll.';
  return `<div class="card sc-cs"><div class="sc-csh"><div><div class="lab">Classroom score</div><b class="sc-big ${R<60?'L':R>=80?'W':''}">${R}</b><span class="mu sm"> average of the last ${Math.max(1,Math.min(4,K.h.length))} season${K.h.length>1?'s':''} · par 70</span></div><span class="tag ${cur.v<60?'r':cur.v>=70?'g':'y'}">This season ${cur.v}</span></div>
  <div class="sc-cm"><i style="width:${pos(R)}%"></i><em style="left:${pos(60)}%"><span>60</span></em><em style="left:${pos(80)}%"><span>80</span></em></div>
  <p class="sm" style="margin:10px 0 6px">${st}${pen?` <b class="L">Penalty this season: ${pen.sch?'one fewer scholarship':''}${pen.sch&&pen.hrs?', ':''}${pen.hrs?pen.hrs+' fewer recruiting hours a week':''}.</b>`:''}</p>
  <details class="sc-det" data-k="scp" ${(UI.dk||{}).scp?'open':''}><summary>What goes into it</summary><div class="list">${cur.parts.map(([n,d])=>`<div class="li"><div class="grow t" style="font-size:15px">${esc(n)}</div><b class="${d>0?'W':d<0?'L':'mu'}">${d>0?'+':''}${d}</b></div>`).join('')}</div><p class="mu sm" style="margin:6px 0 0">Average student rating ${cur.avg} of 5. Recruits who care about academics arrive as better students.</p></details>
  <button class="btn wide sc-tog ${C.sh?'on':''}" data-a="scsh" role="switch" aria-checked="${C.sh?'true':'false'}"><span class="grow"><b>Study hall</b><small>Classroom score +3 and faculty favor · practice XP -3%</small></span><span class="sc-sw"><i></i></span></button></div>`}
function scInvCard(){const C=S.sc;return `<div class="sc-inv">${Object.keys(SC_INV).map(k=>{const x=SC_INV[k],l=C.inv[k]|0,pd=C.paid&&C.paid.y===S.yr?C.paid[k]|0:0,up=l<3?SC_COST[l+1]-SC_COST[Math.max(l,pd)]:0;
  return `<div class="card sc-iv"><div class="grow"><b>${x.n}</b><span class="mu sm">${x.h}</span><div class="pips" style="margin:6px 0 2px">${[1,2,3].map(i=>`<i class="${i<=l?'on':''}"></i>`).join('')}</div>
  <span class="sm">Level ${l}: ${SC_COST[l]} a year · ${GRADES.find(g=>g.k===x.g).n} heads ${x.t[l]?'+'+x.t[l]:'to its base'}</span></div>
  <div class="sc-step"><button class="btn" data-a="scinv" data-v="${k}:${l-1}" ${l<=0||S.live?'disabled':''} aria-label="Lower ${x.n}">\u2212</button><b>${l}</b><button class="btn pri" data-a="scinv" data-v="${k}:${l+1}" ${l>=3||S.live?'disabled':''} aria-label="Raise ${x.n}${up>0?', costs '+up+' now':''}">+</button></div></div>`}).join('')}
  <p class="mu sm" style="margin:0">Paid from the program fund at the start of each season. Raising a level mid-season pays the difference now. The grade eases toward the level's target, about 2 a season, and slides back if you cut it.</p></div>`}
function scCmpCard(){const C=S.sc,c=scCmpRun(),P=S.pol||{pc:0};
  if(c){const X=SC_CMP[c.k],dw=C.dw&&C.dw.y===S.yr?C.dw.n:0,lft=c.end-S.yr+(S.ph==='off'?0:1);return `<div class="card sc-cmp"><div class="lab">${esc(X.n)} campaign</div><div class="sc-cmh"><b class="sc-big">${Math.round(c.got)}</b><span class="mu"> of ${c.goal} pledged</span><span class="tag y" style="margin-left:auto">${lft>0?lft+' season'+(lft>1?'s':'')+' left':'Last season'}</span></div>
    <div class="meter y"><i style="width:${cl(c.got/c.goal*100,0,100).toFixed(0)}%"></i></div>
    <p class="mu sm" style="margin:8px 0">Finish: ${esc(X.h)}, and the board is delighted. Fall short: ${esc(X.ph)} if half is raised, and the board is let down. Wins, rivalry wins and booster favor bring pledges every week; regular booster gifts dip 15% while it runs.</p>
    <button class="btn wide sc-act" data-a="scdw" ${dw>=2||P.pc<10||S.live?'disabled':''}><b>Donor weekend</b><small>${dw>=2?'Both used this season':'10 political capital for about '+Math.round(14+polF('bst')/5+3)+' in pledges · '+(2-dw)+' left this season'}</small></button>
    <button class="btn wide sc-act" data-a="scgive" data-v="20" ${(S.pts||0)<20||S.live?'disabled':''}><b>Give 20 from the program fund</b><small>Counts toward the goal right away</small></button></div>`}
  const H=C.cmpH[0],off=S.ph==='off';
  return `<div class="card sc-cmp"><p class="sm" style="margin:0 0 8px">${off?'Pick one project. Boosters and alumni pledge over the next three seasons; the goal is '+SC_GOAL+'.':'A capital campaign starts in the offseason. Pick a project there, or here once the season ends.'}</p>
  ${off?Object.keys(SC_CMP).map(k=>`<button class="btn wide sc-act" data-a="sccmp" data-v="${k}"><b>${esc(SC_CMP[k].n)}</b><small>${esc(SC_CMP[k].h)} · goal ${SC_GOAL} in three seasons</small></button>`).join(''):''}
  ${H?`<p class="mu sm" style="margin:8px 0 0">Last campaign: ${esc(SC_CMP[H.k].n)}, ${H.got} of ${H.goal} (${H.y}), ${H.ok?'finished':'fell short'}.</p>`:''}</div>`}
function scEndCard(){const C=S.sc,E=C.end,b=Math.floor(E.bal),pts=S.pts||0,l=S.live;
  return `<div class="card sc-end"><div class="sc-cmh"><b class="sc-big">${b}</b><span class="mu"> locked · ${Math.round(E.bal*.05)} a year in interest</span></div>
  <p class="mu sm" style="margin:6px 0 8px">Money you lock away pays 5% a year into the program fund, for good. Taking it out costs 20% and the president's favor. It stays with this school if you leave.</p>
  <div class="sc-row2"><button class="btn" data-a="scend" data-v="25" ${pts<25||l?'disabled':''}>Lock 25</button><button class="btn" data-a="scend" data-v="50" ${pts<50||l?'disabled':''}>Lock 50</button><button class="btn" data-a="scwd" data-v="25" ${b<1||l?'disabled':''}>Take out 25</button></div>
  ${E.chair?'<p class="sm" style="margin:10px 0 0"><span class="tag g">Academic chair endowed</span> alumni give more and academics carry +2.</p>':`<button class="btn wide sc-act" data-a="scchair" ${pts<SC_CHAIR||l?'disabled':''}><b>Endow an academic chair · ${SC_CHAIR}</b><small>One time: president +6, political capital +5, faculty +4, academics +2 over time</small></button>`}</div>`}
function scColCard(){const C=S.sc,K=C.col;return `<div class="card"><p class="sm" style="margin:0 0 8px">Send a share of every booster gift to the NIL collective. NIL deals draw from it first, 15% cheaper. What goes there does not reach the program fund.</p>
  <div class="sc-seg" role="radiogroup" aria-label="Share of booster gifts to the collective">${[0,10,20,30,40,50].map(p=>`<button data-a="sccol" data-v="${p}" role="radio" aria-checked="${K.pct===p?'true':'false'}" class="${K.pct===p?'on':''}">${p}%</button>`).join('')}</div>
  <p class="mu sm" style="margin:8px 0 0">Collective: <b>${Math.floor(K.bal)}</b> on hand · ${K.sp} spent on NIL so far${K.pct>=30?' · boosters like a strong collective':''}.</p></div>`}
function scPowChips(){if(!S.pol)return '';return `<div class="sc-chips">${Object.keys(POL_P).map(k=>{const f=Math.round(polF(k));return `<button data-a="mnrow" data-v="legacy:power" aria-label="${POL_P[k].n} favor ${f}"><b class="${f>=60?'W':f<40?'L':''}">${f}</b><span>${esc({ad:'AD',pres:'President',brd:'Board',bst:'Boosters',fac:'Faculty'}[k])}</span></button>`}).join('')}</div>`}
function scReview(rv){if(!rv)return '';const sp=rv.sp,tot=Object.values(sp).reduce((a,b)=>a+b,0),G=k=>(GRADES.find(g=>g.k===k)||{n:k}).n;
  return `<div class="card sc-rv"><div class="lab">${rv.y} year in review</div>
  <div class="sc-rvl"><span>Spent on the school</span><b>${tot}</b></div>${[['inv','School investments'],['fac','Facilities'],['camp','Campaign gifts'],['endow','Endowment'],['chair','Academic chair'],['staff','Recruiting staff'],['equip','Strength program']].filter(([k])=>sp[k]).map(([k,n])=>`<div class="sc-rvl sub"><span>${n}</span><b>${sp[k]}</b></div>`).join('')}
  <div class="lab" style="margin-top:10px">Ratings, start of season \u2192 now</div>${rv.ch.map(x=>{const d=x.a-x.b;return `<div class="sc-rvl"><span>${esc(G(x.k))}</span><b>${gradeLetter(x.b)} \u2192 <span style="color:${gcol(x.a)}">${gradeLetter(x.a)}</span> ${d?`<em class="${d>0?'W':'L'}">${d>0?'+':''}${d}</em>`:''}</b></div>`}).join('')}
  ${rv.bought.length?`<div class="lab" style="margin-top:10px">What it bought</div><ul class="sc-ul">${rv.bought.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
  <p class="mu sm" style="margin:8px 0 0">Classroom score ${rv.cs} this season, ${rv.R} on average.</p></div>`}
function econSeg(){if(!scOn())return '<div class="card empty"><p class="mu" style="margin:0">The school page opens once the season is set up.</p></div>';const C=S.sc,u=S.u,P=teamPrestige(u),d=C.don,rv=C.rv&&C.rv.y>=S.yr-1?C.rv:null;
  return `<div class="card sc-hd" style="--c1:${esc(T(u).c1)}">${badge(u,48)}<div class="grow"><h3 style="margin:0 0 4px">${tn(u)}</h3><span class="stars">${stars(Math.round(P))}</span> <span class="mu sm">Prestige ${P} · ${esc(cfn(T(u).cf))}</span></div></div>
  <button class="btn wide sc-tog ${C.auto?'on':''}" data-a="scauto" role="switch" aria-checked="${C.auto?'true':'false'}"><span class="grow"><b>Let the AD handle it</b><small>${C.auto?'The AD sets investments, study hall, the collective and campaigns. He never takes donor strings.':'Off: you make every school decision on this page.'}</small></span><span class="sc-sw"><i></i></span></button>
  <h2>School ratings</h2>${scTiles()}<p class="mu sm" style="margin:6px 0 0">Arrows compare with last season. Tap a rating to see why it moved.</p>
  ${S.ph==='off'&&rv?scReview(rv):''}
  <h2>Program fund</h2>${scFund()}
  <h2>Classroom</h2>${scClassCard()}
  <h2>School investments</h2>${scInvCard()}
  <h2>Capital campaign</h2>${scCmpCard()}
  ${d?`<h2>Donor pledge</h2><div class="card"><p style="margin:0">${esc(d.nm)} gave ${d.n}. You promised to <b>${esc(d.c.tx)}</b> this season. Miss it and he takes it back.</p></div>`:''}
  <h2>Endowment</h2>${scEndCard()}
  <h2>NIL collective</h2>${scColCard()}
  <h2>The people in charge</h2>${scPowChips()}
  <h2>More</h2>${mnRows([{v:'legacy:boost',ic:'coin',n:'Budget & facilities',s:'Facility lines, upgrades, the full ledger'},{v:'legacy:power',ic:IC.dome?'dome':'rank',n:'Power & politics',s:'Requests, demands and power moves'},{v:'legacy:school',ic:'rank',n:'School & AD',s:'Job security, the AD\u2019s goals, every grade'}])}
  ${S.ph!=='off'&&rv?`<h2>Last year</h2>${scReview(rv)}`:''}
  ${C.log.length?`<h2>School notes</h2><div class="list">${C.log.slice(0,6).map(x=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px">${esc(x.tx)}</div><div class="s">${x.y}</div></div></div>`).join('')}</div>`:''}`}
function scWhySheet(){const k=UI.scw,C=S.sc;if(!k||!SC_HOW[k])return '';const n=(SC_TILE.find(x=>x[0]===k)||[k,k])[1],v=gradeNum(S.u,k),sn=C.snap,L=(C.why&&C.why[k])||[];
  const mv=sn&&sn.b[k]!=null?`<p style="margin:0 0 8px">At the ${sn.y} rollover: <b>${sn.b[k]} \u2192 ${sn.a[k]}</b> (${gradeLetter(sn.b[k])} \u2192 ${gradeLetter(sn.a[k])}).</p>`:'<p class="mu" style="margin:0 0 8px">No rollover yet since this page opened. Ratings move at the end of each season.</p>';
  return `<div class="shade" data-a="scwx"></div><div class="psheet sc-sheet" role="dialog" aria-label="${esc(n)}: why it moved"><div class="grab"></div><div class="lab">Why it moved</div><h2 style="margin:4px 0 8px">${esc(n)} <span style="color:${gcol(v)}">${gradeLetter(v)}</span> <span class="mu">${v}</span></h2>
  ${mv}${L.length?`<div class="list">${L.map(x=>`<div class="li"><div class="grow t" style="font-size:15px">${esc(x.tx)}</div>${x.d?`<b class="${x.d>0?'W':'L'}">${x.d>0?'+':''}${x.d}</b>`:''}</div>`).join('')}</div><p class="mu sm" style="margin:6px 0 0">Numbers are pulls toward a target; the rating itself moves only part of the way each season.</p>`:''}
  <p class="sm" style="margin:10px 0 0">${esc(SC_HOW[k])}</p><button class="btn wide" style="margin-top:12px;min-height:48px" data-a="scwx">Close</button></div>`}
function scAct(a,v){if(!S||!S.sc||!/^sc[a-z]+$/.test(a)||!['scw','scwx','scinv','scsh','sccol','scauto','sccmp','scdw','scgive','scend','scwd','scchair'].includes(a))return false;
  const go=(e,ok)=>{if(e){toast(e);return true}save();render();if(ok)toast(ok);return true};
  switch(a){case'scw':UI.scw=v;render();return true;case'scwx':UI.scw=null;render();return true;
    case'scinv':{const [k,l]=String(v).split(':');return go(scInv(k,+l),`${SC_INV[k]?SC_INV[k].n:''}: level ${S.sc.inv[k]}`)}
    case'scsh':return go(scStudy(!S.sc.sh),S.sc.sh?'Study hall is on':'Study hall is off');
    case'sccol':return go(scCol(+v),`${S.sc.col.pct}% of booster gifts to the collective`);
    case'scauto':return go(scAutoSet(!S.sc.auto),S.sc.auto?'The AD handles the school decisions':'You make the school decisions');
    case'sccmp':return go(scCmpStart(v),'Campaign launched');case'scdw':return go(scDonorWk(),'Donor weekend: pledges are in');
    case'scgive':return go(scCmpGive(+v||20),'Gift made to the campaign');case'scend':return go(scEndow(+v),'Locked in the endowment');
    case'scwd':return go(scWithdraw(+v),'Taken out of the endowment');case'scchair':return go(scChair(),'Academic chair endowed')}return false}
const progActSc=progAct;
progAct=function(a,v){return scAct(a,v)||progActSc(a,v)};
const mnPageSc=mnPage;
mnPage=function(tab,rc){if(tab==='legacy'&&UI.pseg==='econ')return econSeg(rc);return mnPageSc(tab,rc)};
const progHomeSc=progHome;
progHome=function(rc){const h=progHomeSc(rc);if(!scOn())return h;const C=S.sc,R=csRoll(),c=scCmpRun();
  const row=mnRow({v:'legacy:econ',ic:'home2',n:'School',s:`Ratings, money, classroom ${R}${c?' · campaign '+Math.round(c.got)+'/'+c.goal:''}${C.auto?' · the AD handles it':''}`,tag:C.cs.b?'!':'',tt:'y',hot:!!C.cs.b});
  return h.replace('<div class="mn-rows">','<div class="mn-rows">'+row)};
const schoolSegSc=schoolSeg;
schoolSeg=function(){const h=schoolSegSc();if(!scOn())return h;const card=`<button class="card fund-go" data-a="mnrow" data-v="legacy:econ" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left"><span class="grow"><b style="font:800 18px/1.1 var(--d);text-transform:uppercase">School dashboard</b><span class="mu sm" style="display:block;margin-top:4px">Academics and campus life move now. Classroom score ${csRoll()}, investments, campaign and endowment.</span></span>${ico('chev',18)}</button>`;
  const i=h.indexOf('<h2>My school</h2>');return i<0?h+card:h.slice(0,i)+'<h2>School dashboard</h2>'+card+h.slice(i)};
const awAfterRenderSc=awAfterRender;
awAfterRender=function(app,tab,off){awAfterRenderSc(app,tab,off);try{if(!S||S.live||!app||!app.insertAdjacentHTML)return;
  if(tab==='legacy'&&UI.pg==='legacy'&&UI.pseg==='econ'&&UI.scw){const h=scWhySheet();if(h)app.insertAdjacentHTML('beforeend',h)}else UI.scw=null}catch(e){if(typeof console!=='undefined')console.error(e)}};
offStep({k:'school',n:'Year in review',at:85,when:()=>!!(S&&S.sc&&S.sc.rv&&S.sc.rv.y===S.yr),v:(o,nx)=>`<h1 style="margin:0 0 10px">The school</h1>${scReview(S.sc.rv)}<h2>Ratings now</h2>${scTiles()}<p class="mu sm" style="margin:6px 0 0">Tap a rating to see why it moved.</p>
  <h2>Capital campaign</h2>${scCmpCard()}<button class="btn wide" style="margin-top:10px;min-height:48px" data-a="mnrow" data-v="legacy:econ">Open the school dashboard</button>${nx()}`});
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.sc-hd{display:flex;align-items:center;gap:12px;background:linear-gradient(120deg,color-mix(in srgb,var(--c1) 35%,var(--pn2)),var(--pn))}.sc-hd .grow{flex:1;min-width:0}
.sc-tog{display:flex;align-items:center;gap:12px;min-height:56px;margin-top:10px;text-align:left;text-transform:none}.sc-tog .grow{flex:1;min-width:0}
.sc-tog b{display:block;font:800 16px/1.1 var(--d);text-transform:uppercase}.sc-tog small{display:block;font:500 13px/1.3 Barlow,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--mu);margin-top:3px}
.sc-sw{flex:none;width:46px;height:28px;border-radius:14px;background:var(--pn3);border:1px solid var(--ln);position:relative}.sc-sw i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--mu);transition:left .15s}
.sc-tog.on .sc-sw{background:var(--tc)}.sc-tog.on .sc-sw i{left:21px;background:var(--tct,#fff)}
.sc-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sc-tile{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;align-items:end;gap:4px 8px;min-height:76px;padding:10px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);color:inherit;text-align:left}
.sc-tile:active{transform:scale(.98)}.sc-tl{grid-column:1/3;font:700 12.5px/1.1 Barlow,system-ui,sans-serif;color:var(--mu);text-transform:uppercase;letter-spacing:.04em}
.sc-tg{font:800 30px/1 var(--d)}.sc-tn{display:flex;align-items:baseline;gap:6px;font:800 18px/1 var(--d);font-variant-numeric:tabular-nums}
.sc-ar{display:inline;font:700 13px/1 var(--d);font-style:normal;border:0;padding:0;background:none;min-width:0}.sc-ar.up{color:#5be38f}.sc-ar.dn{color:#ff9b8f}
.sc-bar{display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--pn3)}.sc-bar i{display:block;height:100%}.sc-bar .s{background:#c4574e}.sc-bar .l{background:#5be38f}
.sc-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:12.5px;color:var(--mu)}.sc-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}.sc-leg .s{background:#c4574e}.sc-leg .l{background:#5be38f}
.sc-in{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.sc-big{font:800 34px/1 var(--d);font-variant-numeric:tabular-nums}.sc-csh,.sc-cmh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;justify-content:space-between}.sc-cmh{justify-content:flex-start;margin-bottom:8px}
.sc-cm{position:relative;height:14px;border-radius:7px;background:linear-gradient(90deg,#7a2b26 0 43.5%,#6b5a1d 43.5% 72.5%,#1f5c3a 72.5%);margin:12px 0 26px}.sc-cm>i{display:block;height:100%;border-radius:7px 0 0 7px;background:rgba(255,255,255,.28);border-right:4px solid #fff}
.sc-cm em{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;opacity:.7}.sc-cm em span{position:absolute;top:19px;left:-8px;font:700 11px/1 Barlow,system-ui,sans-serif;font-style:normal;color:var(--mu)}
.sc-det summary{min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer}
.sc-inv{display:flex;flex-direction:column;gap:8px}.sc-iv{display:flex;align-items:center;gap:10px;margin:0}.sc-iv .grow{flex:1;min-width:0}.sc-iv b{display:block;font:800 16px/1.1 var(--d);text-transform:uppercase}.sc-iv .mu{display:block}
.sc-step{flex:none;display:flex;align-items:center;gap:6px}.sc-step .btn{min-width:46px;min-height:46px;padding:0;font:800 22px/1 var(--d)}.sc-step b{min-width:16px;text-align:center;font:800 20px/1 var(--d)}
.sc-act{display:flex;flex-direction:column;align-items:flex-start;gap:3px;margin-top:8px;min-height:56px;text-align:left;text-transform:none}.sc-act b{font:800 16px/1.1 var(--d);text-transform:uppercase}.sc-act small{font:500 13px/1.25 Barlow,system-ui,sans-serif;letter-spacing:0;color:var(--mu)}
.sc-row2{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.sc-row2 .btn{min-height:46px;padding:0 6px}
.sc-seg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.sc-seg button{min-height:44px;border-radius:10px;background:var(--pn);border:1px solid var(--ln);color:var(--mu);font:800 15px/1 var(--d)}.sc-seg button.on{background:var(--tc);color:var(--tct);border-color:var(--tc2)}
.sc-chips{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.sc-chips button{min-height:60px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);color:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:4px 2px}
.sc-chips b{font:800 20px/1 var(--d)}.sc-chips span{font-size:11px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.sc-rvl{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid var(--ln);font-size:14.5px}.sc-rvl.sub{padding-left:12px;color:var(--mu);font-size:13.5px}.sc-rvl b{font-variant-numeric:tabular-nums;white-space:nowrap}.sc-rvl em{font-style:normal;margin-left:4px}
.sc-ul{margin:4px 0 0;padding-left:18px;font-size:14px}.sc-ul li{margin:3px 0}`;document.head.appendChild(st)}
