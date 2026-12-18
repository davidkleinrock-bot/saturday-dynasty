/* ---------- Program > Staff (the whole staff tree) and Program > Power & politics: views and taps ----------
   staffSeg() replaces the coordinators-only Staff page: payroll under the one cap, you, the two coordinators, seven
   position coaches and four front-office chairs, what they add, staff moves and the coaching tree.
   One sheet at a time (drawn after render, .shade + .psheet): a person (UI.tbo = chair key, or 'oc'/'dc') with
   extend / promote / replace / let go, or the candidate pool (UI.tbpool, filtered by UI.tbpf).
   powerSeg(): power, capital and security; the open demand; the five people; requests; power moves; the log.
   Taps (tbAct, run through the stfAct chain): tbo tbx tbpool tbpf tbhire tbfire tbext tbprom tbcofire tbcoext tbdep
   polask poldem polmove. */
const staffSeg0=staffSeg;
const tbIni=n=>esc(String(n||'').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase());
const tbGc=g=>g>=85?'W':g>=74?'Gd':g>=62?'':'L';
const tbSrc=p=>p.src==='asst'&&p.fr!=null&&S.T[p.fr]?'Assistant at '+tn(p.fr):p.src==='boost'?'Booster pick'+(p.bk?' ('+esc(p.bk)+')':''):p.src==='alum'?'Former player'+(p.al?' ('+esc(p.al)+')':''):ST_SRC[p.src]||'On staff';
const tbSp=p=>(ST_SP[p.sp]||{n:'Generalist'}).n;
const TB_SH={qb:'QB coach',sk:'RB/WR/TE',ol:'OL coach',dl:'DL coach',lb:'LB coach',db:'DB coach',st:'Special teams',rc:'Recruiting',sc:'Strength',gm:'Personnel',nil:'NIL',oc:'OC',dc:'DC'};
IC.dome='<path d="M3 21h18M5 21V11M19 21V11M9 21v-7M15 21v-7M3 11h18M5 11a7 7 0 0 1 14 0M12 4V2"/>';
function tbRow(k,p,lab){const c=stc(k)||{n:STF_SD[k],sh:k.toUpperCase()};
  if(!p)return `<button class="tb-row vac" data-a="tbo" data-v="${k}"><span class="tb-av">${ico('plus',18)}</span><span class="grow"><b>Chair open</b><small>${esc(lab||c.n)} · tap to fill</small></span>${ico('chev',16)}</button>`;
  const exp=(p.yrs??2)<=1;return `<button class="tb-row" data-a="tbo" data-v="${k}"><span class="tb-av">${tbIni(p.n)}</span><span class="grow"><b>${esc(p.n)}</b><small>${esc(TB_SH[k]||lab||c.n)} · ${p.lvl?'Level '+p.lvl:tbSp(p)} · age ${p.age??'–'}${exp?' · <em class="Gd">contract up</em>':''}</small></span><span class="tb-g ${p.lvl?'Gd':tbGc(p.g)}">${p.lvl?'L'+p.lvl:p.g}</span><span class="tb-sal">${p.sal}<i>/yr</i></span></button>`}
function staffSeg(){if(!tbOn())return staffSeg0();tbCoFix();const st=S.staff,pay=payAll(),cap=tbCap(),c=S.coach,L=STC.map(x=>tbP(x.k)).filter(Boolean),avg=L.length?Math.round(L.reduce((a,p)=>a+p.g,0)/L.length):0,pool=(st.pool&&st.pool.L)||[];
  const tot=stfTotals(),fx=tbFx(),tl=st.tl||[],tr=st.tree||[],tb=stfTree(),gone=(st.gone2||[]);
  return `<div class="card"><div class="stats3" style="margin:0 0 8px"><div><b class="${pay>cap?'L':''}">${pay}</b><span>Payroll</span></div><div><b>${cap}</b><span>Cap</span></div><div><b class="${tbGc(avg)}">${avg}</b><span>Staff grade</span></div></div>
  <div class="meter ${pay>cap*.9?'y':''}"><i style="width:${cl(pay/cap*100,0,100)}%"></i></div>
  <p class="mu sm" style="margin:8px 0 0">Salaries come out of the program fund when the season starts. The school adds ${tbAllow()} a year for the support staff, enough for an average one. A grade of 70 is average: better coaches lift their players a little, weaker ones cost a little.</p></div>
  ${gone.length?gone.map(x=>`<div class="ev"><div class="lab">${ico('phone',16)} Staff news</div><h3 style="margin:4px 0 0">${esc(x.n)} ${x.why==='retires'?'retired':'left for a promotion'}</h3><p class="mu sm" style="margin:4px 0 0">${esc(stc(x.k).n)}. Hire a replacement, or someone is promoted from within at kickoff.</p></div>`).join(''):''}
  <h2>Head coach</h2><button class="tb-row" data-a="mnrow" data-v="legacy:coach"><span class="tb-av me">${tbIni(c.n)}</span><span class="grow"><b>${esc(c.n)} (you)</b><small>${esc((ARCH[c.ar]||{}).n||'Coach')} · level ${c.lvl||1} · abilities and archetype</small></span>${ico('chev',16)}</button>
  <h2>Coordinators</h2><div class="tb-l">${tbRow('oc',st.oc,STF_SD.oc)}${tbRow('dc',st.dc,STF_SD.dc)}</div>
  <h2>Position coaches</h2><div class="tb-l">${STC.filter(x=>!x.fo).map(x=>tbRow(x.k,tbP(x.k))).join('')}</div>
  <h2>Front office</h2><div class="tb-l">${STC.filter(x=>x.fo).map(x=>tbRow(x.k,tbP(x.k))).join('')}</div>
  <button class="btn pri wide tb-pool" data-a="tbpool" data-v="all">${ico('plus',18)} Candidates · ${pool.length} available</button>
  <h2>What your staff adds</h2><div class="card"><ul class="stf-pk tot">${Object.keys(tot).map(k=>`<li><span>${STF_TX[k]?STF_TX[k](tot[k]):''}</span></li>`).join('')}${fx.map(f=>`<li><span>${esc(f.tx)}</span></li>`).join('')}</ul>
  <p class="mu sm" style="margin:8px 0 0">Coordinators add their perks. Position coaches and the front office are measured from a 70 grade, and stack with your archetype, abilities, facilities and development plans.</p></div>
  ${tl.length?`<h2>Staff moves</h2><div class="list">${tl.slice(0,8).map(x=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px">${esc(x.tx)}</div><div class="s">${x.y}</div></div></div>`).join('')}</div>`:''}
  <h2>Coaching tree${tb?` <span class="tag g" style="margin-left:auto">+${stfPct(tb)}% pitches</span>`:''}</h2>${tr.length?`<div class="list">${tr.map(x=>`<div class="li">${x.t!=null&&S.T[x.t]?badge(x.t,30):''}<div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${x.t!=null&&S.T[x.t]?'Head coach at '+tn(x.t):'Head coach elsewhere'}</div></div><span class="tag">${x.sd==='oc'?'OC':'DC'} to ${x.y}</span></div>`).join('')}</div>`
    :'<div class="card empty"><p class="mu" style="margin:0">No assistant of yours has become a head coach yet.</p></div>'}
  <p class="mu sm">After a season with ${STF_POACH_W} or more wins, another school may hire a coordinator as its head coach. Ambitious position coaches leave for coordinator jobs; loyalty keeps them. Contracts that run out are renewed for two seasons if you do nothing.</p>`}
// one person's sheet
function tbMeter(n,v,c){return `<div class="mrow"><span>${n}</span><div class="meter ${c||''}"><i style="width:${cl(v,0,100)}%"></i></div><b>${v}</b></div>`}
function tbSheet(){const k=UI.tbo;if(!k||!tbOn())return '';const st=S.staff,co=k==='oc'||k==='dc',c=co?null:stc(k),p=co?st[k]:tbP(k);if(!co&&!c){UI.tbo=null;return ''}
  const title=co?STF_SD[k]:c.n,live=!!S.live;let body='';
  if(!p){const can=co?STC.filter(x=>!x.fo&&(x.sd==='s'||x.sd===k[0])&&tbP(x.k)):[];
    body=`<p class="mu" style="margin:4px 0 12px">${co?'Promote a position coach from your staff, or hire from the candidate pool in the offseason. Left open, someone is promoted at kickoff.':'Hire from the candidate pool. Left open, someone is promoted from within at kickoff.'}</p>
    ${co?can.map(x=>{const q=tbP(x.k),lv=tbCoLvl(q.g);return `<button class="btn wide tb-act" data-a="tbprom" data-v="${x.k}:${k}"><b>Promote ${esc(q.n)}</b><small>${esc(x.n)} · grade ${q.g} · starts at level ${lv}</small></button>`}).join(''):''}
    ${!co?`<button class="btn pri wide tb-act" data-a="tbpool" data-v="${k}"><b>See candidates</b><small>${((st.pool&&st.pool.L)||[]).filter(x=>x.ch===k).length} for this chair</small></button>`:S.ph==='off'?`<button class="btn wide tb-act" data-a="mnrow" data-v="legacy:staff"><b>Offseason coordinator candidates</b><small>In the Coordinators step of the offseason</small></button>`:''}`}
  else if(co){const bo=tbBuy({sal:p.sal,yrs:p.yrs??2}),can=(p.yrs??2)<=2;
    body=`${stfCard(p,k,{bar:1,lab:'On staff'})}<div class="list" style="margin-top:8px">${[['Contract',`${p.yrs??2} season${(p.yrs??2)===1?'':'s'} left`],['Age',p.age??'–'],['On staff since',p.h?(p.y0||S.yr)+' (your hire)':p.y0||'–']].map(([a,b])=>`<div class="li"><div class="grow t" style="font-size:15px">${a}</div><b>${b}</b></div>`).join('')}</div>
    ${tbMeter('Loyalty',p.loy??55)}${tbMeter('Ambition',p.amb??50,'y')}
    <button class="btn wide tb-act" data-a="tbcoext" data-v="${k}" ${can&&!live?'':'disabled'}><b>Extend three seasons</b><small>${can?'+'+Math.max(1,Math.round(p.sal*.12))+' a year · more loyal':'His deal still has years on it'}</small></button>
    <button class="btn wide tb-act tb-fire ${UI.tbx===k?'on':''}" data-a="tbcofire" data-v="${k}" ${live?'disabled':''}><b>${UI.tbx===k?'Tap again to let him go':'Let him go'}</b><small>Buyout ${bo} from the fund · the chair stays open until you fill it</small></button>`}
  else{const fx=tbFx().find(x=>x.k===k),bo=tbBuy(p),can=(p.yrs||0)<=2,sides=['oc','dc'].filter(sd=>!st[sd]&&!c.fo&&(c.sd==='s'||c.sd===sd[0]));
    const dept=k==='rc'?['staff','Recruiting support','+6 recruiting hours a week each level',S.up.rec||0]:k==='sc'?['equip','Strength program','+10% player growth each level',S.up.str||0]:null;
    body=`<div class="tb-sh"><span class="tb-av big">${tbIni(p.n)}</span><div class="grow"><div class="lab">${esc(title)}</div><h2 style="margin:4px 0 6px">${esc(p.n)}</h2><span class="tag ${tbGc(p.g)==='W'?'g':tbGc(p.g)==='Gd'?'y':''}">Grade ${p.g}</span> <span class="tag t">${tbSp(p)}</span> <span class="tag">Age ${p.age}</span></div></div>
    <div class="list">${[['Salary',p.sal+' a year'],['Contract',`${p.yrs} season${p.yrs===1?'':'s'} left`],['Recruiting tie',esc(REG[p.rg]||'None')],['Came from',tbSrc(p)]].map(([a,b])=>`<div class="li"><div class="grow t" style="font-size:15px">${a}</div><b style="text-align:right">${b}</b></div>`).join('')}</div>
    ${tbMeter('Loyalty',p.loy)}${tbMeter('Ambition',p.amb,'y')}
    ${fx?`<div class="card" style="margin-top:10px"><div class="lab">What he adds</div><p style="margin:4px 0 0">${esc(fx.tx)}</p><p class="mu sm" style="margin:4px 0 0">${esc(c.h)}. ${tbSp(p)}: ${Object.entries((ST_SP[p.sp]||{m:{}}).m).filter(([,v])=>v!==1).map(([x,v])=>(v>1?'more ':'less ')+({dev:'development',game:'game day',tie:'recruiting tie',hrs:'hours',pitch:'pitch',grow:'growth',inj:'injury care',ptl:'portal',keep:'retention',don:'donations',deal:'NIL savings'}[x]||x)).join(', ')}.</p></div>`:''}
    ${dept?`<div class="card" style="margin-top:10px"><div class="lab">${dept[1]} · level ${dept[3]} of 4</div><div class="pips" style="margin:6px 0">${[0,1,2,3].map(i=>`<i class="${i<dept[3]?'on':''}"></i>`).join('')}</div><p class="mu sm" style="margin:0 0 8px">${dept[2]}. It belongs to the program and stays when coaches change.</p>${dept[3]<4?`<button class="btn wide" data-a="bup" data-v="${dept[0]}" ${(S.pts||0)>=BUD[dept[0]].cost(dept[3])?'':'disabled'}>Buy level ${dept[3]+1} · ${BUD[dept[0]].cost(dept[3])}</button>`:''}</div>`:''}
    <button class="btn wide tb-act" data-a="tbext" data-v="${k}" ${can&&!live?'':'disabled'}><b>Extend three seasons</b><small>${can?'+'+tbExtCost(p)+' a year · more loyal':'His deal still has years on it'}</small></button>
    ${sides.map(sd=>`<button class="btn wide tb-act" data-a="tbprom" data-v="${k}:${sd}" ${live?'disabled':''}><b>Promote to ${STF_SD[sd].toLowerCase()}</b><small>Starts at level ${tbCoLvl(p.g)} · ${Math.max(p.sal+3,3+4*tbCoLvl(p.g))} a year · his chair opens</small></button>`).join('')}
    <button class="btn wide tb-act" data-a="tbpool" data-v="${k}"><b>Look for a replacement</b><small>${((st.pool&&st.pool.L)||[]).filter(x=>x.ch===k).length} candidates for this chair</small></button>
    <button class="btn wide tb-act tb-fire ${UI.tbx===k?'on':''}" data-a="tbfire" data-v="${k}" ${live?'disabled':''}><b>${UI.tbx===k?'Tap again to let him go':'Let him go'}</b><small>Buyout ${bo} from the fund · ${p.src==='boost'?'his booster will not like it':'the chair stays open until you fill it'}</small></button>`}
  return `<div class="shade" data-a="tbx"></div><div class="psheet tb-sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div>${p&&co?`<div class="lab" style="margin:4px 0 8px">${esc(title)}</div>`:!p?`<h2 style="margin:6px 0 4px">${esc(title)}: chair open</h2>`:''}${body}<button class="btn wide" style="margin-top:12px;min-height:48px" data-a="tbx">Close</button></div>`}
// the candidate pool
function tbPoolSheet(){if(!UI.tbpool||!tbOn())return '';const st=S.staff,f=UI.tbpf||'all',L=((st.pool&&st.pool.L)||[]).map((p,i)=>({p,i})).filter(x=>f==='all'||x.p.ch===f),pay=payAll(),cap=tbCap();
  const fs=[['all','All'],...STC.map(c=>[c.k,c.sh])];
  return `<div class="shade" data-a="tbx"></div><div class="psheet tb-sheet" role="dialog" aria-label="Staff candidates"><div class="grab"></div><h2 style="margin:6px 0 4px">Candidates</h2>
  <p class="mu sm" style="margin:0 0 8px">Assistants at other schools, up-and-comers, former players and boosters' picks. Payroll ${pay} of ${cap}. A new pool comes every offseason.</p>
  <div class="tb-chips">${fs.map(([k,n])=>`<button class="${f===k?'on':''}" data-a="tbpf" data-v="${k}">${esc(n)}</button>`).join('')}</div>
  ${L.length?L.map(({p,i})=>{const c=stc(p.ch),cur=tbP(p.ch),bo=cur?tbBuy(cur):0,fits=pay-((cur||{}).sal||0)+p.sal<=cap,ok=fits&&(S.pts||0)>=bo&&!S.live;
    return `<div class="card tb-cand"><div class="tb-sh"><span class="tb-av">${tbIni(p.n)}</span><div class="grow"><div class="lab">${esc(c.n)}</div><b class="tb-cn">${esc(p.n)}</b><div class="mu sm">${tbSrc(p)}</div></div><span class="tb-g ${tbGc(p.g)}">${p.g}</span></div>
    <div class="tb-facts"><span>${tbSp(p)}</span><span>Age ${p.age}</span><span>${p.sal} a year</span><span>${p.yrs} seasons</span><span>Loyal ${p.loy}</span><span>Ambition ${p.amb}</span><span>Tie: ${esc(REG[p.rg]||'none')}</span></div>
    <button class="btn ${ok?'pri':''} wide" data-a="tbhire" data-v="${i}" ${ok?'':'disabled'}>${!fits?'Over the payroll cap':cur?`Hire, replacing ${esc(cur.n.split(' ').pop())}${bo?' (buyout '+bo+')':''}`:'Hire'}</button></div>`}).join(''):'<div class="card empty"><p class="mu" style="margin:0">No one for this chair right now.</p></div>'}
  <button class="btn wide" style="margin-top:12px;min-height:48px" data-a="tbx">Close</button></div>`}
/* ----- Power & politics ----- */
const polTone=v=>v>=65?'W':v>=40?'':'L';
function powerSeg(){if(!polOn())return '<div class="card empty"><p class="mu" style="margin:0">Nothing to see yet.</p></div>';const P=S.pol,c=S.coach,pw=polPow(),d=P.dem,hot=hotSeat();
  const reqs=POL_REQ.map(r=>{const used=polUsed(r.k),okk=!r.ok||r.ok(),od=Math.round(polOdds(r.k)*100),can=!used&&okk&&P.pc>=r.c&&!S.live;
    return `<div class="card pol-req"><div class="fac-h"><div class="grow"><b>${r.n}</b><span class="mu sm">Ask the ${POL_P[r.w].n.toLowerCase()}</span></div><span class="tag y">${r.c} capital</span></div><p class="sm" style="margin:6px 0">${esc(r.h())}</p>
      <button class="btn ${can?'pri':''} wide" data-a="polask" data-v="${r.k}" ${can?'':'disabled'}>${used?'Asked this season':!okk?esc(r.why?r.why():'Not possible now'):P.pc<r.c?`Needs ${r.c} capital`:`Ask · ${od}% chance`}</button></div>`}).join('');
  const ppl=Object.keys(POL_P).map(k=>{const v=polF(k);return `<div class="card pol-p"><div class="fac-h"><div class="grow"><b>${POL_P[k].n}</b><span class="mu sm">${esc(polName(k))}</span></div><span class="tb-g ${polTone(v)}">${v}</span></div>
    <div class="meter ${v<35?'r':v<50?'y':''}"><i style="width:${v}%"></i></div><p class="mu sm" style="margin:6px 0 0">Wants: ${POL_P[k].ag}${k==='bst'?` Gifts ${polBstMul()>=1?'+':''}${Math.round((polBstMul()-1)*100)}% at this favor.`:''}</p>
    ${k==='bst'?P.big.map(b=>`<div class="li pol-big"><div class="grow"><div class="t" style="font-size:15px">${esc(b.n)}</div><div class="s">Big booster · wants to ${POL_W[b.w]||b.w}</div></div><span class="tb-g ${polTone(b.f)}">${b.f}</span></div>`).join(''):''}</div>`}).join('');
  const moves=`<div class="card"><p class="mu sm" style="margin:0 0 8px">Power ${pw}. Pushing the AD out takes 70 power, 60 job security, the board at 50 and 40 capital. Taking the AD's job yourself takes 85 power, 70 job security and 50 capital.</p>
    ${P.adc?`<button class="btn wide" data-a="polmove" data-v="give" ${S.live?'disabled':''}>Hand the AD's job to someone else</button>`:`<button class="btn ${polOustOk()?'pri':''} wide" data-a="polmove" data-v="oust" ${polOustOk()&&!S.live?'':'disabled'}>Push the AD out · 40 capital</button>
    <button class="btn ${polTakeOk()?'pri':''} wide" style="margin-top:8px" data-a="polmove" data-v="take" ${polTakeOk()&&!S.live?'':'disabled'}>Take on the AD's duties · 50 capital</button>`}</div>`;
  return `<div class="card"><div class="stats3" style="margin:0 0 6px"><div><b class="Gd">${pw}</b><span>Power</span></div><div><b>${P.pc}</b><span>Capital</span></div><div><b class="${c.sec<30?'L':''}">${c.sec}</b><span>Job security</span></div></div>
  ${hot?'<div class="hot">Hot seat. Friends on the board and in the president\'s office matter now.</div>':''}
  <p class="mu sm" style="margin:0">Capital comes from wins, titles, goals met and years on the job. Spend it on requests. The president and the board move your job security at the end of the season.${P.adc?' You are also the athletic director: only the board can fire you.':''}</p></div>
  ${d?`<div class="ev pol-dem"><div class="lab">${ico('bolt',16)} ${POL_P[d.w].n} wants something</div><h3>${d.tx}</h3><div class="opts">${d.o.map((o,i)=>`<button class="btn" data-a="poldem" data-v="${i}" ${S.live?'disabled':''}>${esc(o)}${i===d.df?' <small class="mu">(default)</small>':''}</button>`).join('')}</div><p class="mu sm" style="margin:8px 0 0">${d.ph==='reg'?`Answer within ${d.left} round${d.left===1?'':'s'}, or the default happens.`:'Answer before kickoff, or the default happens.'}</p></div>`:''}
  <h2>The people who run the school</h2>${ppl}
  <h2>Requests <span class="tag y" style="margin-left:auto">${P.pc} capital</span></h2><p class="mu sm" style="margin:0 0 8px">One of each a season. A yes spends the capital; a no still costs half.</p>${reqs}
  <h2>Power moves</h2>${moves}
  <h2>Politics log</h2>${P.log.length?`<div class="list">${P.log.slice(0,10).map(x=>`<div class="li"><div class="grow"><div class="t" style="font-size:15px">${esc(x.tx)}</div><div class="s">${x.y}</div></div></div>`).join('')}</div>`:'<div class="card empty"><p class="mu" style="margin:0">Quiet so far.</p></div>'}`}
/* ----- taps ----- */
function tbAct(a,v){if(!S)return false;const done=(e,ok)=>{if(e){toast(e)}else{UI.tbx=null;save();render();if(ok)toast(ok)}return true};
  switch(a){
    case'tbo':UI.tbo=String(v);UI.tbpool=0;UI.tbx=null;render();return true;
    case'tbx':UI.tbo=null;UI.tbpool=0;UI.tbx=null;render();return true;
    case'tbpool':UI.tbpool=1;UI.tbpf=v||'all';UI.tbo=null;render();return true;
    case'tbpf':UI.tbpf=v;render();return true;
    case'tbhire':{const c=((S.staff.pool||{}).L||[])[+v],e=tbHire(+v);if(!e){UI.tbpool=0;UI.tbo=null}return done(e,c&&`${c.n} joins your staff`)}
    case'tbfire':if(UI.tbx!==v){UI.tbx=v;render();return true}{const e=tbFire(v);if(!e)UI.tbo=v;return done(e,'He is gone. The chair is open.')}
    case'tbcofire':if(UI.tbx!==v){UI.tbx=v;render();return true}{const e=tbCoFire(v);return done(e,'He is gone. The chair is open.')}
    case'tbext':return done(tbExt(v),'Extended three seasons');
    case'tbcoext':return done(tbCoExt(v),'Extended three seasons');
    case'tbprom':{const [k,sd]=String(v).split(':'),e=tbProm(k,sd);if(!e)UI.tbo=sd;return done(e,'Promoted')}
    case'polask':{const r=polAsk(v);if(r.err){toast(r.err);return true}save();render();toast(r.tx);return true}
    case'poldem':{const tx=polPick(+v);save();render();if(tx)toast(tx.replace(/<[^>]*>/g,''));return true}
    case'polmove':{const e=v==='oust'?polOust():v==='take'?polTakeAD():polGiveAD();return done(e,v==='oust'?'A new athletic director':v==='take'?'You are the AD now':'A new AD takes over')}}
  return false}
const stfActP=stfAct;
stfAct=function(a,v){return tbAct(a,v)||stfActP(a,v)};
// sheets go on top of the whole screen
const awAfterRenderP=awAfterRender;
awAfterRender=function(app,tab,off){awAfterRenderP(app,tab,off);try{if(!S||S.live||!app||!app.insertAdjacentHTML)return;
  if(tab==='legacy'&&UI.pg==='legacy'&&UI.pseg==='staff'){const h=UI.tbpool?tbPoolSheet():UI.tbo?tbSheet():'';if(h)app.insertAdjacentHTML('beforeend',h)}else{UI.tbo=null;UI.tbpool=0;UI.tbx=null}}catch(e){if(typeof console!=='undefined')console.error(e)}};
// Program menu wiring, a dot and a Coach Central card while someone is waiting on an answer
PROGP.power='Power & politics';
const navDotP=navDot;
navDot=function(k,tab){const d=navDotP(k,tab);if(d||k===tab||k!=='legacy')return d;return S&&S.pol&&S.pol.dem?'<i class="dot"></i>':''};
const hubFeatP=hubFeat;
hubFeat=function(rc){const F=hubFeatP(rc);try{const d=S.pol&&S.pol.dem;if(d)F.splice(1,0,{k:`${ico('bolt',14)} ${POL_P[d.w].n}`,t:d.tx,s:'Tap to answer. Ignore it and the default happens.',vis:`<span class="mn-ico">${ico('head',40)}</span>`,a:'mnrow',v:'legacy:power',bg:'#6a4a8a'})}catch(e){}return F.slice(0,6)};
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=`
.tb-l{display:flex;flex-direction:column;gap:6px}
.tb-row{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;padding:8px 12px;border-radius:14px;background:var(--pn);border:1px solid var(--ln);text-align:left;color:inherit}
.tb-row:active{transform:scale(.99)}.tb-row .grow{flex:1;min-width:0}.tb-row b{display:block;font:800 17px/1.1 var(--d);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tb-row small{display:block;font-size:12.5px;color:var(--mu);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-row small em{font-style:normal}
.tb-row.vac{border-style:dashed;opacity:.85}
.tb-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 15px/1 var(--d);background:var(--pn3);color:var(--ink);border:2px solid var(--ln)}
.tb-av.me{background:var(--tc);color:var(--tct);border-color:var(--tc2)}.tb-av.big{width:56px;height:56px;font-size:21px}
.tb-g{flex:none;min-width:38px;padding:4px 6px;border-radius:9px;text-align:center;font:800 18px/1 var(--d);background:var(--pn3);font-variant-numeric:tabular-nums}
.tb-sal{flex:none;width:42px;text-align:right;font:800 15px/1 var(--d);color:var(--mu)}.tb-sal i{font-style:normal;font-size:10px;margin-left:1px}
.tb-pool{margin-top:12px;min-height:50px}
.tb-sh{display:flex;align-items:center;gap:12px;margin:4px 0 10px}.tb-sh .grow{flex:1;min-width:0}
.tb-act{display:flex;flex-direction:column;align-items:flex-start;gap:3px;margin-top:8px;min-height:56px;text-align:left;text-transform:none}
.tb-act b{font:800 16px/1.1 var(--d);text-transform:uppercase}.tb-act small{font:500 12.5px/1.2 var(--b,inherit);color:var(--mu);letter-spacing:0}
.tb-fire.on{background:#a4161a;border-color:#a4161a;color:#fff}.tb-fire.on small{color:#ffd1cb}
.tb-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.tb-chips button{min-height:44px;min-width:48px;padding:0 10px;border-radius:12px;background:var(--pn);border:1px solid var(--ln);font:800 14px/1 var(--d);text-transform:uppercase;color:var(--mu)}
.tb-chips button.on{color:var(--tct);background:var(--tc);border-color:var(--tc2)}
.tb-cand{margin-bottom:8px}.tb-cn{display:block;font:800 18px/1.1 var(--d);text-transform:uppercase}
.tb-facts{display:flex;flex-wrap:wrap;gap:4px 10px;margin:0 0 10px;font-size:13px;color:var(--mu)}
.tb-cand .btn{min-height:46px}
.pol-req,.pol-p{margin-bottom:8px}.pol-req .btn{min-height:46px}.pol-big{min-height:48px;margin-top:6px;padding:6px 0 0;border-top:1px solid var(--ln)}
.pol-dem .opts small{font-size:12px;margin-left:6px}`;document.head.appendChild(st)}
// School & AD: one card that points at the politics page (the AD's favor and the demand waiting, if any).
const schoolSegP=schoolSeg;schoolSeg=function(){const h=schoolSegP();if(!S.pol||typeof polPow!=='function')return h;
  const P=S.pol,d=P.dem,card=`<h2>Power &amp; politics</h2><button class="card fund-go" data-a="mnrow" data-v="legacy:power" style="display:flex;align-items:center;gap:12px"><span class="grow"><b style="font:800 22px/1 var(--d)">${polPow()}</b> <span class="mu sm">power · ${P.pc} capital · AD favor ${Math.round(P.f.ad)}</span><span class="mu sm" style="display:block;margin-top:6px">${d?esc(POL_P[d.w].n)+' wants an answer.':'Requests to the AD, president and board, and power moves.'}</span></span>${ico('chev',18)}</button>`;
  const i=h.indexOf('<h2>Program fund</h2>');return i<0?h+card:h.slice(0,i)+card+h.slice(i)};
