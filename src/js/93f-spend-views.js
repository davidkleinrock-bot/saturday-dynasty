/* ---------- Program > Upgrades & projects: one page to spend the program fund (77-spend.js) ----------
   spendSeg(): the fund, upkeep and suite income, the AD-spends-surplus switch and the reserve sweep, area chips
   (UI.spa: best buys, then each SP_AREA), track cards (now / next / cost / status), season spending, the purchase log.
   Linked from the Program menu, Budget & facilities (spFacBtn on a maxed facility line, spLink) and the School dashboard.
   Taps (spAct, ahead of progAct): spa spbuy sprc spauto spsw. */
PROGP.spend='Upgrades & projects';
const spLv=(x,t)=>x.k[0]==='f'&&x.k[1]==='_'?`Level ${FAC_MAX+t}`:`Tier ${t}`;
const spBestN=b=>!b?'':b.k[0]==='L'?(FAC.find(f=>f.k===b.k.slice(2))||{n:''}).n:SP_K[b.k].n;
const spAreaN=a=>(SP_AREA.find(x=>x[0]===a)||[a,a])[1];
function spCard(x,best){const k=x.k,t=spTier(k),b=S.spd.b[k],lock=x.rq&&!x.rq(),idle=spIdle(k),c=spCost(k),pts=Math.floor(S.pts||0),e=spCan(k),nt=t+(b?1:0),live=!!S.live;
  const now=t?x.fx(spEff(k,t)):'Nothing yet',nx=x.fx(spEff(k,nt+1)),st=[];
  if(b)st.push(`<b class="Gd">Building ${spLv(x,b.t).toLowerCase()}: opens at the start of ${b.y}</b>`);
  if(idle)st.push('<b class="L">Idle this season: upkeep was not paid</b>');
  if(x.bld&&!b)st.push(`Takes ${x.bld} season${x.bld>1?'s':''} to build`);
  if(x.up)st.push(`Upkeep ${x.up} a tier a season${t?` (now ${x.up*t})`:''}`);
  const lab=lock?esc(x.rqt):b?'Under construction':pts>=c?`${x.bld?'Build':'Buy'} ${spLv(x,nt+1).toLowerCase()} \u00b7 ${c}`:`${spLv(x,nt+1)} costs ${c} (${c-pts} short)`;
  return `<div class="card sp-c${best?' sp-best':''}"><div class="sp-h"><div class="grow"><b>${esc(x.n)}</b><span class="mu sm">${best?esc(spAreaN(x.a))+' \u00b7 ':''}${esc(x.h||'')}</span></div><span class="tag ${t?'y':''}">${spLv(x,t)}</span></div>
  <div class="fac-fx"><span><em>Now</em>${esc(now)}</span><span><em>Next</em>${esc(nx)}</span>${st.length?`<span class="sm">${st.join(' \u00b7 ')}</span>`:''}</div>
  <button class="btn ${!e?'pri':''} wide sp-b" data-a="spbuy" data-v="${k}" ${e||live?'disabled':''}>${lab}</button></div>`}
function spLineCard(fk){const f=FAC.find(x=>x.k===fk),l=facLv(fk),c=facCost(fk),pts=Math.floor(S.pts||0),can=pts>=c&&!S.live;
  return `<div class="card sp-c sp-best"><div class="sp-h"><div class="grow"><b>${esc(f.n)}</b><span class="mu sm">Facilities · ${esc(f.h)}</span></div><span class="tag">Level ${l}/${FAC_MAX}</span></div>
  <div class="fac-fx"><span><em>Now</em>${l?f.fx(l):'No effect yet'}</span><span><em>Next</em>${f.fx(l+1)}</span><span class="sm">Every five facility levels also raise your campus rating a step.</span></div>
  <button class="btn ${can?'pri':''} wide sp-b" data-a="bstup" data-v="${fk}" ${can?'':'disabled'}>${pts>=c?`Build level ${l+1} · ${c}`:`Level ${l+1} costs ${c} (${c-pts} short)`}</button></div>`}
function spRcCard(x){const n=spRcN(x.k),c=spRcCost(x.k),e=spRcCan(x.k),pts=Math.floor(S.pts||0),done=n>=x.mx,closed=x.when&&!x.when();
  const lab=done?'Done for this season':closed?esc(x.wt):pts>=c?`Spend ${c}`:`Costs ${c} (${c-pts} short)`;
  return `<div class="card sp-c"><div class="sp-h"><div class="grow"><b>${esc(x.n)}</b><span class="mu sm">${esc(x.h)}</span></div><span class="tag ${n?'y':''}">${x.mx<99?`${n}/${x.mx}`:n?n+'\u00d7':'\u2013'}</span></div>
  <div class="fac-fx"><span><em>Each</em>${esc(x.fx)}</span>${x.mx<99&&!x.g?'<span class="sm mu">Each round this season costs half again as much. Resets every season.</span>':''}</div>
  <button class="btn ${!e?'pri':''} wide sp-b" data-a="sprc" data-v="${x.k}" ${e||S.live?'disabled':''}>${lab}</button></div>`}
function spendSeg(){if(!spOn())return '<div class="card empty"><p class="mu" style="margin:0">This page opens once the season is set up.</p></div>';
  const P=S.spd,pts=Math.max(0,Math.round(S.pts||0)),a=UI.spa||'best',own=SP_TR.reduce((n,x)=>n+spTier(x.k),0),bld=Object.keys(P.b).length,up=spUpk(),su=spSuite();
  const chips=[['best','Best buys'],...SP_AREA];
  const body=a==='best'?(()=>{const B=spBest(3);const any=B.some(x=>x.ok);return `<p class="mu sm" style="margin:0 0 8px">${any?'The most effect for the money right now, weighted by what matters on Saturdays.':'Nothing affordable yet. These are next in line.'}</p>${B.map(b=>b.k[0]==='L'?spLineCard(b.k.slice(2)):spCard(SP_K[b.k],1)).join('')}`})()
    :a==='ssn'?`<p class="mu sm" style="margin:0 0 8px">Small buys for this season only. They reset at the next season start.</p>${SP_RC.map(spRcCard).join('')}`
    :SP_TR.filter(x=>x.a===a).map(x=>spCard(x)).join('');
  return `<div class="card fund-hd"><div class="stats3" style="margin:0 0 8px"><div><b class="Gd">${pts}</b><span>Program fund</span></div><div><b>${own}</b><span>Tiers owned</span></div><div><b class="${up?'L':''}">${up?'-'+up:0}</b><span>Upkeep a season</span></div></div>
  <p class="mu sm" style="margin:0">Every upgrade keeps going: each tier costs about a third more than the last and adds a bit less, so there is always something to buy and money never runs away with the game.${su?` Luxury suites pay <b>${su}</b> a season.`:''}${bld?` ${bld} project${bld>1?'s':''} under construction.`:''}</p></div>
  <div class="sp-chips" role="tablist" aria-label="Areas">${chips.map(([k,n])=>`<button data-a="spa" data-v="${k}" role="tab" aria-selected="${a===k?'true':'false'}" class="${a===k?'on':''}">${esc(n)}</button>`).join('')}</div>
  <h2>${esc(a==='best'?'Best buys':spAreaN(a))}</h2><div class="sp-l">${body}</div>
  <h2>Settings</h2>
  <button class="btn wide sc-tog ${P.auto?'on':''}" data-a="spauto" role="switch" aria-checked="${P.auto?'true':'false'}"><span class="grow"><b>The AD spends surplus</b><small>${P.auto?'At each season start the AD buys the best buys, keeping a reserve of at least 150.':'Off: you choose every purchase.'}</small></span><span class="sc-sw"><i></i></span></button>
  ${S.sc?`<div class="card sp-sw"><div class="lab">Reserve sweep</div><p class="mu sm" style="margin:4px 0 8px">At each season start, anything above this goes into the endowment, which pays 5% a year for good.</p><div class="sc-seg" style="grid-template-columns:repeat(4,minmax(0,1fr))" role="radiogroup" aria-label="Reserve sweep">${[[0,'Off'],[300,'300'],[600,'600'],[1000,'1000']].map(([v,n])=>`<button data-a="spsw" data-v="${v}" role="radio" aria-checked="${P.sw===v?'true':'false'}" class="${P.sw===v?'on':''}">${n}</button>`).join('')}</div></div>`:''}
  ${P.log.length?`<h2>Recent purchases</h2><div class="list">${P.log.slice(0,10).map(x=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px">${esc(x.tx)}</div><div class="s">${x.y}</div></div>${x.n?`<span class="res L">${x.n}</span>`:''}</div>`).join('')}</div>`:''}
  ${mnRows([{v:'legacy:boost',ic:'coin',n:'Budget & facilities',s:'The five facility lines, income and the full ledger'},S.sc?{v:'legacy:econ',ic:'home2',n:'School',s:'Investments, campaign, endowment'}:null])}`}
// a maxed facility line on Budget & facilities: its next prestige level, bought here
function spFacBtn(fk){if(!spOn())return '';const x=SP_K['f_'+fk];if(!x)return '';const t=spTier(x.k),c=spCost(x.k),e=spCan(x.k),pts=Math.floor(S.pts||0);
  return `${t?`<div class="fac-fx"><span><em>Beyond</em>Level ${FAC_MAX+t}: ${esc(x.fx(spEff(x.k,t)))}</span></div>`:''}<button class="btn ${!e?'pri':''} wide" data-a="spbuy" data-v="${x.k}" ${e||S.live?'disabled':''}>${pts>=c?`Build level ${FAC_MAX+t+1} \u00b7 ${c}`:`Level ${FAC_MAX+t+1} costs ${c} (${c-pts} short)`}</button>`}
const spLink=()=>spOn()?`<button class="card fund-go" data-a="mnrow" data-v="legacy:spend" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left"><span class="grow"><b style="font:800 18px/1.1 var(--d);text-transform:uppercase">Upgrades & projects</b><span class="mu sm" style="display:block;margin-top:4px">Endless upgrades past every max, position rooms, medical, stadium and campus projects, season spending. Best buy now: ${esc(spBestN(spBest(1)[0]))}.</span></span>${ico('chev',18)}</button>`:'';
function spAct(a,v){if(!S||!S.spd||!['spa','spbuy','sprc','spauto','spsw'].includes(a))return false;
  const go=(e,ok)=>{if(e){if(typeof toast==='function')toast(e);return true}save();render();if(ok&&typeof toast==='function')toast(ok);return true};
  switch(a){case'spa':UI.spa=String(v);render();return true;
    case'spbuy':{const x=SP_K[v];if(!x)return true;const e=spBuy(v);return go(e,x.bld?`${x.n}: construction starts`:`${x.n}: ${spLv(x,spTier(v)).toLowerCase()}`)}
    case'sprc':{const x=SP_RCK[v];if(!x)return true;return go(spRc(v),x.n+': done')}
    case'spauto':S.spd.auto=S.spd.auto?0:1;return go('',S.spd.auto?'The AD spends surplus at each season start':'You choose every purchase');
    case'spsw':S.spd.sw=[0,300,600,1000].includes(+v)?+v:0;return go('',S.spd.sw?`Anything above ${S.spd.sw} goes to the endowment at the season start`:'Reserve sweep is off')}
  return false}
const progActSp=progAct;
progAct=function(a,v){return spAct(a,v)||progActSp(a,v)};
const mnPageSp=mnPage;
mnPage=function(tab,rc){if(tab==='legacy'&&UI.pseg==='spend')return spendSeg(rc);return mnPageSp(tab,rc)};
const progHomeSp=progHome;
progHome=function(rc){const h=progHomeSp(rc);if(!spOn())return h;const b=spBest(1)[0],aff=b&&b.ok;
  const row=mnRow({v:'legacy:spend',ic:'coin',n:'Upgrades & projects',s:`${Math.floor(S.pts||0)} to spend${b?' \u00b7 best buy: '+esc(spBestN(b))+' '+b.c:''}`,tag:aff?'$':'',tt:'g'});
  return h.replace('<div class="mn-rows">','<div class="mn-rows">'+row)};
const boostSegSp=boostSeg;
boostSeg=function(){const h=boostSegSp(),L=spLink();if(!L)return h;const i=h.indexOf('<h2>This season</h2>');return i<0?h+L:h.slice(0,i)+L+h.slice(i)};
const econSegSp=econSeg;
econSeg=function(rc){const h=econSegSp(rc),L=spLink();if(!L)return h;const i=h.indexOf('<h2>School investments</h2>');return i<0?h+L:h.slice(0,i)+'<h2>Upgrades & projects</h2>'+L+h.slice(i)};
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.sp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.sp-chips button{min-height:44px;padding:0 12px;border-radius:22px;background:var(--pn);border:1px solid var(--ln);color:var(--mu);font:800 14px/1 var(--d);text-transform:uppercase;letter-spacing:.03em}
.sp-chips button.on{background:var(--tc);color:var(--tct);border-color:var(--tc2)}
.sp-l{display:flex;flex-direction:column;gap:10px}.sp-c{display:flex;flex-direction:column;gap:8px;margin:0}.sp-h{display:flex;align-items:center;gap:8px}.sp-h .grow{flex:1;min-width:0}
.sp-h b{display:block;font:800 18px/1.1 var(--d);text-transform:uppercase}.sp-h .mu{display:block;margin-top:2px}.sp-b{min-height:46px}.sp-best{border-color:color-mix(in srgb,var(--gd,#f0c040) 55%,var(--ln))}
.sp-sw{margin-top:10px}`;document.head.appendChild(st)}
