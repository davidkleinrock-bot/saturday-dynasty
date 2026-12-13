/* ---------- recruiting views & actions ---------- */
const ftin=h=>Math.floor(h/12)+"'"+h%12+'"';
const GBN={'-1':'Bust','0':'As advertised','1':'Gem'};
function stChip(p){const u=S.u;if(p.cm===u)return `<em class="rstg ${p.sn?'s4':'s3'}">${p.sd?'Signed':p.sn?'Hard commit':'Verbal'}</em>`;if(p.cm!=null)return `<em class="rstg sx">${p.sn?'Signed':'Verbal'} ${esc(T(p.cm).ab)}</em>`;if(p.lo)return '<em class="rstg sx">Locked out</em>';return `<em class="rstg s${p.sg}">${RSTG[p.sg]}</em>`}
const rtxt=p=>{const r=rRange(p);return r[0]===r[1]?''+r[0]:r[0]+'-'+r[1]};
function prow(p,find){const u=S.u,rv=topRival(p),mine=p.cm===u,me=mine&&p.sn?100:pct(p.ui,p),them=pct(rv.v,p),h=hrsOn(p),need=UI.rneed&&UI.rneed[p.p]>0&&p.cm==null;
  const tags=(need?'<i class="mk n">Need</i>':'')+(p.of&&p.cm==null?'<i class="mk">Offer</i>':'')+(p.vw&&p.vw===S.rw.w?'<i class="mk y">Visit</i>':'')+(p.tp?`<i class="mk">${YR[p.y]||'TR'} transfer</i>`:'')+(p.wv&&p.cm!=null&&!p.sn?'<i class="mk y">Wavering</i>':'');
  const mv=p.b&&p.mv&&!p.sn?`<i class="dl ${p.mv>0?'up':'dn'}">${p.mv>0?'▲':'▼'}</i>`:'';
  const right=find?`<button class="radd" data-a="rb" data-v="${p.i}" aria-label="Add to board">${ico('plus',22)}</button>`:`<span class="rhr ${h?'on':''}"><b>${h||'–'}</b><small>hrs</small></span>`;
  return `<div class="prw ${mine?'mine':''} ${p.lo||(p.cm!=null&&!mine)?'gone':''}" role="button" tabindex="0" data-a="ropen" data-v="${p.i}"><span class="rpos"><b>${p.p}</b><i>${'★'.repeat(p.st)}</i></span><span class="rmid"><span class="rnm">${p.fav?'<u>★</u>':''}<span>${esc(p.f+' '+p.l)}</span>${mv}</span>
  <span class="rtrack"><i class="me" style="width:${me}%"></i>${rv.id!=null&&!(mine&&p.sn)?`<i class="th" style="left:${them}%"></i>`:''}</span><span class="rsub">${stChip(p)}${tags}<span class="rvs">${mine&&p.sn?'Locked in':`${me}%${rv.id!=null?` · ${esc(T(rv.id).ab)} ${them}%`:''}`}</span></span></span>${right}</div>`}
function rfilters(){const sel=(k,lab,opts)=>`<select class="rsel" data-rf="${k}" aria-label="${lab}">${opts.map(([v,n])=>`<option value="${v}" ${String(UI[k]??opts[0][0])===String(v)?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  return `<div class="rfil">${sel('rp','Position',[['All','Position'],...POS.map(p=>[p,p])])}${sel('rs','Stars',[[0,'Stars'],[5,'5 star'],[4,'4 star'],[3,'3 star'],[2,'2 star'],[1,'1 star']])}${sel('rrg','Region',[[-1,'Region'],...REG.map((r,i)=>[i,r])])}${sel('rsg','Stage',[[-1,'Stage'],[0,'Open'],[1,'Top 5'],[2,'Top 3'],[3,'Committed'],[9,'Transfers']])}</div>`}
function rpass(p){const sgf=UI.rsg==null?-1:+UI.rsg;return(!UI.rp||UI.rp==='All'||p.p===UI.rp)&&(!+UI.rs||p.st===+UI.rs)&&(UI.rrg==null||+UI.rrg<0||p.rg===+UI.rrg)&&(sgf<0||(sgf===9?!!p.tp:sgf===3?p.cm!=null:p.cm==null&&p.sg===sgf))}
const rfiltered=()=>(UI.rp&&UI.rp!=='All')||+UI.rs||(UI.rrg!=null&&+UI.rrg>=0)||(UI.rsg!=null&&+UI.rsg>=0);
function sumCard(max){const W=S.rw,L=W.sum||[];if(!L.length)return '';const ord={c:0,h:1,w:2,x:3,l:4,e:5,v:6,s:7,t:8},cls={c:'W',h:'W',w:'Gd',x:'L',l:'L',e:'Gd',v:'',s:'Gd',t:''},ic={c:'✓',h:'🔒',w:'!',x:'✕',l:'✕',e:'✎',v:'⌂',s:'↻',t:'▲'};
  const all=UI.rsumAll||L.length<=max,items=L.slice().sort((a,b)=>ord[a.k]-ord[b.k]).slice(0,all?99:max);
  return `<div class="card rsum"><div class="lab">Recruiting movement · last week</div><ul>${items.map(x=>`<li ${x.i?`data-a="ropen" data-v="${x.i}"`:''}><b class="${cls[x.k]||''}">${ic[x.k]==='🔒'?ico('pen',14):ic[x.k]}</b><span>${x.tx}</span></li>`).join('')}</ul>${all?'':`<button class="btn sm gh wide" data-a="rsumall">Show all ${L.length}</button>`}</div>`}
function dtChip(p){return S.rw.rv[p.i]?`<span class="dtc d${p.dt}">${DTN[p.dt]}</span>`:'<span class="dtc q">?</span>'}
function signeeCard(p){const rev=S.rw.rv[p.i],jr=UI.rjust===p.i;return `<button class="sgc ${rev?'rev d'+p.dt:''} ${jr?'flip':''}" data-a="rrev" data-v="${p.i}"><span class="ob" style="--o:${tier(p.o)}">${p.o}</span><span class="grow"><span class="t">${esc(p.f+' '+p.l)}</span><span class="s">${p.p} · <span class="stars">${'★'.repeat(p.st)}</span>${p.tp?' · '+(YR[p.y]||'')+' transfer':''}${p.gb>0?' · Gem':p.gb<0?' · Bust':''}</span></span>${rev?`<span class="dtc d${p.dt}">${DTN[p.dt]}</span>`:'<span class="dtc q">Tap to reveal</span>'}</button>`}
function rankTable(list,n){const u=S.u,rows=list.slice(0,n),me=list.findIndex(x=>x.id===u);if(me>=n)rows.push(list[me]);
  return `<div class="list">${rows.map(x=>{const r=list.indexOf(x)+1;return `<div class="li ${x.id===u?'me':''}" style="min-height:48px"><span class="num" style="width:30px">${r}</span>${badge(x.id,26)}<div class="grow"><div class="t">${tn(x.id)}</div></div><span class="mu sm">${x.n} commit${x.n===1?'':'s'}</span><span class="num" style="width:44px;text-align:right">${x.s.toFixed(0)}</span></div>`}).join('')}</div><p class="mu sm" style="margin:6px 2px 0">Score: every commit by stars, plus the depth signings each school adds at its usual level to round out an 18-man class.</p>`}
function classView(){const u=S.u,cm=commits().sort((a,b)=>b.st-a.st||b.o-a.o),pend=cm.filter(p=>p.sd&&!S.rw.rv[p.i]),need=needMap(),nl=POS.filter(p=>need[p]>0);
  const row=p=>p.sd?signeeCard(p):`<div class="sgc" data-a="ropen" data-v="${p.i}" role="button"><span class="ob" style="--o:${tier(rRange(p)[1])};${p.sc<3?'font-size:15px':''}">${rtxt(p)}</span><span class="grow"><span class="t">${esc(p.f+' '+p.l)}</span><span class="s">${p.p} · <span class="stars">${'★'.repeat(p.st)}</span>${p.tp?' · transfer':''}</span></span>${stChip(p)}</div>`;
  return `${pend.length?`<div class="ev"><div class="lab">${ico('pen',16)} ${S.ph==='off'?'Signing day':'Early signing day'}</div><h3>${pend.length} signee${pend.length>1?'s':''} put pen to paper. See what you really got.</h3><div class="opts"><button class="btn" data-a="rrevall">Reveal every development trait</button></div></div>`:''}
  <div class="card stats3" style="margin:10px 0"><div><b>${cm.length}</b><span>Commits</span></div><div><b class="Gd">#${classRank()}</b><span>Class rank</span></div><div><b>${Math.max(0,spotsLeft())}</b><span>Spots left</span></div></div>
  ${cm.length?`<div class="sgl">${cm.map(row).join('')}</div>`:`<div class="card empty"><div class="ti">${ico('pen',26)}</div><h3>No commits yet</h3><p class="mu" style="margin:0">Offer prospects and win the battle on your board.</p></div>`}
  ${nl.length?`<h2>Still need</h2><div class="needs">${nl.map(p=>`<button class="nd" data-a="rneed" data-v="${p}"><b>${p}</b><span>${need[p]}</span></button>`).join('')}</div>`:''}<h2>Class rankings</h2>${rankTable(classRanks(),10)}`}
function recruitView(){const u=S.u,W=S.rw,open=recOpen(),cm=commits(),bd=S.pool.filter(p=>p.b),off=S.ph==='off';
  if(!['board','find','class'].includes(UI.rt))UI.rt='board';
  const plan=bd.reduce((s,p)=>s+planCost(p),0),spent=S.pool.reduce((s,p)=>s+(p.hw||0),0),tot=Math.max(off?hrsWk(true):hrsWk(),plan+spent+S.hrs,1),os=W.os;
  const offBar=isOffRec()?`<div class="card rosb"><div class="grow"><div class="lab Gd">Offseason recruiting</div><b>${os.wk>=OFFWKS?'Signing day is here':'Week '+(os.wk+1)+' of '+OFFWKS}</b><div class="mu sm">Transfer portal is open</div></div>${os.wk>=OFFWKS?`<button class="btn pri" data-a="rnsd">Signing day ${ico('chev',18)}</button>`:`<button class="btn pri" data-a="rnext">${ico('ff',18)} Next week</button>`}</div>`:'';
  const head=`<div class="card rqh"><div class="rh1"><div><div class="lab">Hours left</div><div class="big">${S.hrs}<span> / ${tot}</span></div></div><div style="text-align:right"><div class="lab">Class · #${classRank()}</div><div class="big">${cm.length}<span> / ${openSpots()}</span></div></div></div>
  ${open?`<div class="hbar" role="img" aria-label="${plan} hours in the weekly plan, ${spent} spent, ${S.hrs} free"><i class="pl" style="width:${(plan/tot*100).toFixed(1)}%"></i><i class="sp" style="width:${(spent/tot*100).toFixed(1)}%"></i></div><div class="hleg"><span><i class="pl"></i>Weekly plan ${plan}h</span><span><i class="sp"></i>Spent ${spent}h</span><span><i></i>Free ${S.hrs}h</span></div>
  <div class="acts"><button class="btn sm" data-a="rauto">${ico('bolt',16)} Auto-assign</button><button class="btn sm ${W.auto?'pri':''}" data-a="rasst" aria-pressed="${!!W.auto}">${ico('head',16)} Assistants ${W.auto?'on':'off'}</button></div>`:''}</div>${offBar}
  <div class="seg">${[['board','Board · '+bd.length],['find','Find'],['class','Class · '+cm.length]].map(([k,n])=>`<button class="${UI.rt===k?'on':''}" data-a="rt" data-v="${k}">${n}</button>`).join('')}</div>`;
  const sheet=UI.rpid!=null?prospectSheet(S.pool.find(p=>p.i===UI.rpid)):'';UI.rsIn=0;
  if(UI.rt==='class')return head+classView()+sheet;
  if(!open)return head+`<div class="card empty"><div class="ti">${ico('recruit',26)}</div><h3>Signing day is done</h3><p class="mu" style="margin:0">Your class is signed. A new class of prospects arrives when next season starts.</p><button class="btn pri" style="margin-top:12px" data-a="rt" data-v="class">See your class</button></div>`+sheet;
  const need=needMap(),nl=POS.filter(p=>need[p]>0);UI.rneed=need;
  const needs=`<div class="rneeds"><span class="lab">Needs</span>${nl.length?nl.map(p=>`<button class="ndc ${UI.rp===p?'on':''}" data-a="rneed" data-v="${p}"><b>${p}</b>${need[p]}</button>`).join(''):'<span class="mu sm">Deep everywhere</span>'}${rfiltered()?`<button class="ndc x" data-a="rfx">Clear</button>`:''}</div>`;
  const vc=visitCtx(),vn=visitors().length,vbar=`<div class="rvb ${vc.ok?'ok':''}">${ico('home2',15)}<span>${vc.ok?`${esc(vc.lab)} · ${vn}/${VISMAX} visits booked${vc.m>1?' · high stakes':''}`:esc(vc.why)}</span></div>`;
  if(UI.rt==='board'){const grp=p=>p.lo?5:p.cm===u?(p.sn?4:3):p.cm!=null?2:need[p.p]>0?0:1;
    const b=bd.filter(rpass).sort((a,c)=>(c.fav-a.fav)||grp(a)-grp(c)||c.st-a.st||c.ui/th(c)-a.ui/th(a));
    const how=`<details class="how" data-k="how" ${(UI.dk||{}).how?'open':''}><summary>How recruiting works</summary><ul><li>Set weekly actions on a prospect. They repeat every week until you change them, up to ${RCAP}h a week on each prospect.</li><li>He trims his list to a top 5, then a top 3. Fall below the cut and you are locked out.</li><li>Fill his bar with an offer out and he gives a verbal. Verbals can be flipped until he becomes a hard commit.</li><li>Scout to learn what he cares about and his dealbreaker. Sell him on topics he cares about where your grade is strong.</li><li>Official visits need an offer and a top 5 spot, at a home game or a bye. A win in a big game counts for more.</li><li>Offers out: ${offersOut()} of ${maxOffers()}.</li></ul></details>`;
    return head+sumCard(4)+needs+rfilters()+vbar+(b.length?`<div class="rlist">${b.map(p=>prow(p)).join('')}</div>`:bd.length?'<p class="mu" style="text-align:center">Nobody on your board fits that filter.</p>':`<div class="card empty"><div class="ti">${ico('recruit',26)}</div><h3>Your board is empty</h3><p class="mu">Add up to ${BOARD_MAX} prospects, then set weekly hours on them. Or let your assistants build a board.</p><div class="acts"><button class="btn pri" data-a="rt" data-v="find">Find prospects</button><button class="btn" data-a="rauto">Auto-assign</button></div></div>`)+how+sheet}
  const sgf=UI.rsg==null?-1:+UI.rsg,f=S.pool.filter(p=>!p.b&&!p.lo&&!p.sn&&(p.cm==null||sgf===3)&&rpass(p)).sort((a,b)=>b.st-a.st||b.est-a.est).slice(0,40);
  return head+needs+rfilters()+`<div class="lab" style="margin:0 0 8px">${f.length} shown · board ${bd.length}/${BOARD_MAX}</div>`+(f.length?`<div class="rlist">${f.map(p=>prow(p,1)).join('')}</div>`:'<p class="mu" style="text-align:center">Nobody left who fits that filter.</p>')+sheet}
function prospectSheet(p){if(!p)return '';const u=S.u,W=S.rw,t=th(p),a=ranks(p).slice(0,5),mine=p.cm===u,work=canWork(p),km=knownMo(p),r=rRange(p),ab=esc(T(u).ab),h=hrsOn(p),home=p.rg===treg(T(u));
  const list=a.length?a.map((x,i)=>`<div class="rsch ${x.id===u?'me':''}"><span class="n">${i+1}</span>${badge(x.id,22)}<b>${tn(x.id)}${p.cm===x.id?' <i class="mk y">'+(p.sn?'Signed':'Verbal')+'</i>':''}</b><div class="meter"><i style="width:${pct(x.v,p)}%"></i></div><em>${pct(x.v,p)}%</em></div>`).join(''):'<p class="mu sm" style="margin:6px 0">Nobody is recruiting him yet.</p>';
  const mo=p.mo.map((k,i)=>i<km?`<div class="mot"><b class="${motOK(k,p)?'W':'L'}">${motOK(k,p)?'✓':'✕'}</b><span>${GN[k]} <small class="mu">· ${pillarOf(k).n}</small></span><em>${ab} ${gradeLetter(gN(u,k,p))}</em></div>`:`<div class="mot q"><b>?</b><span>Unknown · scout to reveal</span></div>`).join('');
  const db=p.db?(p.sc>=1||mine?`<div class="mot db ${dbOK(p)?'':'bad'}"><b class="${dbOK(p)?'W':'L'}">${dbOK(p)?'✓':'✕'}</b><span>Dealbreaker: ${GN[p.db.k]} ${gradeLetter(p.db.m)} or better</span><em>${ab} ${gradeLetter(gN(u,p.db.k,p))}</em></div>`:`<div class="mot q"><b>!</b><span>Dealbreaker unknown · scout to reveal</span></div>`):'';
  let acts='';
  if(work){const mode=UI.rsm||'soft',vc=visitCtx(),ve=visitErr(p),vOn=p.vw===W.w,syn=vOn?visitSyn(p,visitors()):0;
    const one=`<div class="acts">${p.sc<3?`<button class="btn" data-a="rsc" data-v="${p.i}" ${S.hrs<RCOST.scout?'disabled':''}>${ico('eye',18)} Scout · ${RCOST.scout}h</button>`:''}${p.of?'':`<button class="btn pri" data-a="ro" data-v="${p.i}" ${S.hrs<RCOST.offer?'disabled':''}>${ico('pen',18)} Offer · ${RCOST.offer}h</button>`}</div>${p.sc<3?`<div class="mu sm hint">Next scouting report: ${['a tighter rating range, his top motivation and his dealbreaker','all three motivations','his exact rating and whether he is a gem or a bust'][p.sc]}.</div>`:''}`;
    const con=`<div class="lab rsec">Weekly contact</div><div class="rgrid c4">${Object.keys(RACT).map(k=>`<button class="rb ${p.ac===k?'on':''}" data-a="rct" data-v="${p.i}:${k}"><b>${RACT[k].s}</b><span>${RACT[k].h}h</span></button>`).join('')}</div>`;
    const tops=mode==='sway'?GRADES.map(g=>g.k).filter(k=>!p.mo.includes(k)).sort((x,y)=>gN(u,y,p)-gN(u,x,p)).slice(0,4):pitches(p);
    const wk=p.mo[weakMo(p)],isOn=k=>mode==='sway'?(p.sw&&p.sw.k===k):(p.sl&&p.sl.t===mode&&p.sl.k===k);
    const cur=(p.sl?`${RSELL[p.sl.t].n}: ${GN[p.sl.k]}`:'')+(p.sl&&p.sw?' · ':'')+(p.sw?`Sway to ${GN[p.sw.k]}`:'');
    const sell=`<div class="lab rsec">Pitch${cur?` · <span class="W">${cur}</span>`:''}</div><div class="seg rseg">${[['soft','Soft sell',RSELL.soft.h],['hard','Hard sell',RSELL.hard.h],['sway','Sway',RCOST.sway]].map(([k,n,c])=>`<button class="${mode===k?'on':''}" data-a="rsm" data-v="${k}">${n} · ${c}h</button>`).join('')}</div>
    <div class="mu sm hint">${mode==='soft'?'A safe weekly pitch. Lands best on a topic he cares about where your grade is strong.':mode==='hard'?'Twice the punch on a topic he cares about. Backfires if he does not. Needs his top 5.':`Talk him into caring about one of your strengths instead of ${km>=3?GN[wk].toLowerCase():'his worst fit'}. <b class="Gd">${swayOdds(p)}% chance each week.</b> Needs his top 5.`}</div>
    <div class="rgrid c2">${tops.map(k=>`<button class="rb t ${isOn(k)?'on':''}" data-a="rsl" data-v="${p.i}:${k}"><b>${GN[k]}</b><span>${gradeLetter(gN(u,k,p))}${p.mo.slice(0,km).includes(k)?' · he cares':''}</span></button>`).join('')}</div>`;
    const visit=`<div class="lab rsec">Official visit</div>${p.v?'<div class="mu sm hint">He has taken his official visit.</div>':`<button class="btn wide ${vOn?'pri':''}" data-a="rvis" data-v="${p.i}" ${!vOn&&ve?'disabled':''}>${ico('home2',18)} ${vOn?'Visit booked · tap to cancel':'Book visit · '+RCOST.visit+'h'}</button><div class="mu sm hint">${vOn?(syn>0?'Good mix with the other visitors (+'+Math.round(syn*100)+'%). ':syn<0?'Too many at his position this week ('+Math.round(syn*100)+'%). ':'')+(vc.gm?(vc.m>1?'Big game: a win counts for more, a loss hurts.':'Win and he will be wowed.'):'A steady boost from a quiet campus visit.'):ve?esc(ve):esc(vc.lab)+'. '+(vc.m>1?'Big game: a win counts for more, a loss hurts.':'')}</div>`}`;
    const nil=typeof budget==='function'&&p.of?`<div class="lab rsec">NIL offer · expected ${NILX[p.st]} pts · budget ${budget().left}</div><div class="rgrid c3">${[1,1.5,2].map(x=>`<button class="rb ${p.nil===x?'on':''}" data-a="rnil" data-v="${p.i}:${x}" ${p.nil>=x?'disabled':''}><b>${x}x</b><span>${Math.round(NILX[p.st]*x)} pts</span></button>`).join('')}</div>`:'';
    const full=posFull(p)?`<div class="mu sm hint L">You already have ${posHave(p.p)} at ${p.p} counting commits. He will not commit to you until a spot opens.</div>`:'';
    acts=full+one+con+sell+visit+nil}
  else if(mine)acts=`<div class="card" style="margin-top:12px"><div class="lab W">${p.sd?'Signed':'Hard commit'}</div><p style="margin:6px 0 0">He is locked in with ${tn(u)}. ${p.sd?(W.rv[p.i]?'Development trait: <b>'+DTN[p.dt]+'</b>.':'Reveal his development trait on the Class tab.'):'His development trait is revealed when he signs.'}</p></div>`;
  else if(p.lo)acts='<div class="card" style="margin-top:12px"><div class="lab L">Locked out</div><p style="margin:6px 0 0">He trimmed his list and you did not make the cut.</p></div>';
  else if(p.sn)acts=`<div class="card" style="margin-top:12px"><div class="lab">Off the market</div><p style="margin:6px 0 0">He is locked in with ${tn(p.cm)}.</p></div>`;
  else if(!recOpen())acts='';
  else acts=`<button class="btn pri wide" style="margin-top:12px" data-a="rb" data-v="${p.i}">${ico('plus',18)} Add to board</button>`;
  return `<div class="shade ${UI.rsIn?'':'still'}" data-a="rclose"></div><div class="psheet rsheet ${UI.rsIn?'':'still'}" role="dialog" aria-label="Prospect card"><div class="grab"></div>
  <div class="pch" style="--o:${tier(r[1])}"><div class="pob ${r[0]===r[1]?'':'rng'}"><b>${rtxt(p)}</b><span>${r[0]===r[1]?'OVR':'EST'}</span></div><div class="grow"><div class="lab">${p.p} · ${PARCH[p.p][p.ar]||''} · <span class="stars">${'★'.repeat(p.st)}</span></div><div class="pnm" style="font-size:26px">${esc(p.f)} ${esc(p.l)}</div><div class="mu sm">${ftin(p.ht)} · ${p.wt} lb · ${esc(TOWNS[p.hn]||'')}, ${esc(REG[p.rg]||'')}${home?' (home region)':''}</div>
  <div class="ptg">${stChip(p)}${p.of&&p.cm==null?'<span class="tag t">Offered</span>':''}${p.tp?`<span class="tag">${YR[p.y]||''} transfer</span>`:''}${p.sc>=3||p.en?`<span class="tag ${p.gb>0?'g':p.gb<0?'b':''}">${GBN[p.gb]}</span><span class="tag">Pot ${grade(p.pt)}</span>`:''}</div></div>
  <button class="fav ${p.fav?'on':''}" data-a="rfav" data-v="${p.i}" aria-label="Favourite" aria-pressed="${!!p.fav}">★</button></div>
  ${work?`<div class="rmeter"><span>Weekly plan <b>${planCost(p)}h</b> / ${RCAP}h${p.lg?` · last week <b class="${p.lg>0?'W':'L'}">${p.lg>0?'+':''}${p.lg}%</b>`:''}</span><span>Free <b>${S.hrs}h</b></span></div>`:''}
  <div class="lab rsec">His list · ${RSTG[Math.min(p.sg,4)]}</div><div class="schs">${list}</div>
  <div class="lab rsec">What matters to him</div><div class="mots">${mo}${db}</div>${acts}
  <div class="acts" style="margin-top:14px">${p.b&&!p.sn?`<button class="btn gh" data-a="rx" data-v="${p.i}">${ico('x',16)} Remove</button>`:''}<button class="btn" data-a="rclose">Close</button></div></div>`}
function recruitHubCard(){if(!S.rw||S.ph==='off')return '';const W=S.rw,vs=visitStakes(),L=W.sum||[];
  if(vs)return `<button class="card rhub hot" data-a="tab" data-v="recruit"><div class="lab Gd">${ico('home2',15)} ${vs.vs.length} recruit${vs.vs.length>1?'s':''} on campus${vs.gm?' this game':''}</div><div class="who">${vs.vs.map(p=>`<span>${'★'.repeat(p.st)} ${p.p} ${esc(p.l)}</span>`).join('')}</div><div class="mu sm">${vs.tx}</div></button>`;
  const top=L.filter(x=>'chxle'.includes(x.k)).slice(0,3);if(!top.length)return '';
  return `<button class="card rhub" data-a="tab" data-v="recruit"><div class="lab">${ico('recruit',15)} Recruiting report</div><ul>${top.map(x=>`<li>${x.tx}</li>`).join('')}</ul></button>`}
function visitStakesLine(){const vs=S.rw&&visitStakes();return vs&&vs.gm?`<div class="ivis lab">${vs.vs.length} recruit${vs.vs.length>1?'s':''} watching${vs.m>1?' · high stakes':''}</div>`:''}
// Offseason walkthrough step: offseason recruiting weeks, then the national signing day reveal.
function signingStep(o,nxBtn){const W=S.rw,os=W.os,u=S.u;
  if(!os){return `<div class="card stats3" style="margin:0 0 12px"><div><b>${o.cls.length}</b><span>Signees</span></div><div><b class="Gd">#${o.clsRank}</b><span>Class rank</span></div><div><b>${o.walk}</b><span>Walk-ons</span></div></div><div class="list">${o.cls.slice().sort((a,b)=>b.st-a.st||b.o-a.o).map(p=>`<div class="li"><span class="ob" style="background:${tier(p.o)}">${p.o}</span><div class="grow"><div class="t">${esc(p.n)}</div><div class="s">${p.p} · <span class="stars">${stars(p.st)}</span></div></div></div>`).join('')||'<div class="li">No signees this year</div>'}</div>${nxBtn}`}
  const cm=commits().sort((a,b)=>b.st-a.st||b.o-a.o);
  if(!os.done){const tr=S.pool.filter(p=>p.tp&&p.cm==null).length,left=OFFWKS-os.wk,bd=S.pool.filter(p=>p.b&&!p.sn).length;
    return `<div class="champ nsd"><div class="lab Gd">Offseason recruiting</div><h1>${left>0?left+' week'+(left>1?'s':'')+' to signing day':'Signing day is here'}</h1><p class="mu" style="margin:0">${cm.length} already locked in. Close out your class and work the transfer portal.</p></div>
    <div class="card stats3" style="margin:10px 0"><div><b>${S.hrs}<small>h</small></b><span>Hours left</span></div><div><b>${Math.max(0,spotsLeft())}</b><span>Spots left</span></div><div><b>${tr}</b><span>In the portal</span></div></div>${sumCard(3)}
    <div class="acts"><button class="btn" data-a="tab" data-v="recruit">${ico('recruit',18)} Board · ${bd}</button>${tr&&portalCap()?`<button class="btn" data-a="rportal">${ico('list',18)} Portal · ${tr}</button>`:''}</div>
    ${left>0?`<button class="btn pri go" style="margin-top:10px" data-a="rnext">${ico('ff',20)} Advance to week ${os.wk+2>OFFWKS?'signing day':os.wk+2}</button><button class="btn gh wide" style="margin-top:8px" data-a="rnsd">Skip ahead to signing day</button>`:`<button class="btn pri go" style="margin-top:10px" data-a="rnsd">${ico('pen',20)} National signing day</button>`}`}
  const hid=cm.filter(p=>!W.rv[p.i]).length,el=cm.filter(p=>p.dt>=2&&W.rv[p.i]).length;
  return `<div class="champ nsd"><div class="lab Gd">National signing day</div><h1>${cm.length} signed${cm.length?'':' · none'}</h1><p class="mu" style="margin:0">${hid?'The faxes are in. Tap a signee to reveal his development trait.':el?el+' future star'+(el>1?'s':'')+' in this class.':'A class of steady workers.'}</p></div>
  <div class="card stats3" style="margin:10px 0"><div><b>${cm.length}</b><span>Signees</span></div><div><b class="Gd">#${os.rank}</b><span>Class rank</span></div><div><b>${os.walk||0}</b><span>Walk-ons</span></div></div>
  ${hid>1?`<button class="btn wide" style="margin-bottom:10px" data-a="rrevall">Reveal all ${hid}</button>`:''}<div class="sgl">${cm.map(signeeCard).join('')||'<div class="card empty"><p class="mu" style="margin:0">Nobody signed. Walk-ons fill the roster.</p></div>'}</div>
  <h2>Top classes</h2>${rankTable(classRanks(),5)}${nxBtn}`}
if(typeof offStep==='function')offStep({k:'sign',n:'Signing day',at:30,v:(o,nx)=>signingStep(o,nx())});
function rrender(){const q=typeof document!=='undefined'&&document.querySelector?document.querySelector('.rsheet'):null,y=q?q.scrollTop:0;render();if(y){const n=document.querySelector('.rsheet');if(n)n.scrollTop=y}}
function recruitAct(a,v){
  if(a==='tab'){UI.rpid=null;return false}
  if(a[0]!=='r'||!S.rw)return false;
  const ok=m=>{save();rrender();if(m)toast(m);return true},id=String(v??'').split(':'),p=S.pool.find(x=>x.i==id[0]),k=id[1];
  const run=(e,m)=>e?(toast(e),true):ok(m);
  switch(a){
    case'rt':UI.rt=v;UI.rpid=null;UI.anim=1;render();return true;
    case'ropen':if(!p)return true;UI.rpid=p.i;UI.rsIn=1;UI.rsm=UI.rsm||'soft';render();return true;
    case'rclose':UI.rpid=null;render();return true;
    case'rneed':UI.rp=UI.rp===v?'All':v;if(UI.rt==='class')UI.rt='find';render();return true;
    case'rfx':UI.rp='All';UI.rs=0;UI.rrg=-1;UI.rsg=-1;render();return true;
    case'rportal':UI.tab='recruit';UI.rt='find';UI.rsg=9;UI.rp='All';UI.rs=0;UI.rrg=-1;UI.rpid=null;UI.anim=1;render();return true;
    case'rsumall':UI.rsumAll=1;render();return true;
    case'rsm':UI.rsm=v;rrender();return true;
    case'rb':return p?run(boardAdd(p),'Added to your board'):true;
    case'rx':if(p){boardDrop(p);UI.rpid=null}return ok();
    case'rfav':if(p){if(!p.b){const e=boardAdd(p);if(e)return run(e)}p.fav=p.fav?0:1}return ok();
    case'rsc':if(!p)return true;{const e=doScout(p);return run(e,p.sc>=3?(p.gb>0?'Full report: he is a gem!':p.gb<0?'Full report: bust risk.':'Full report: he is as advertised.'):'Scouting report is in.')}
    case'ro':return p?run(doOffer(p),'Scholarship offered'):true;
    case'rct':return p?run(setContact(p,k)):true;
    case'rsl':return p?run((UI.rsm||'soft')==='sway'?setSway(p,k):setSell(p,UI.rsm||'soft',k)):true;
    case'rvis':if(!p)return true;if(p.vw===S.rw.w){cancelVisit(p);return ok('Visit cancelled')}return run(doVisit(p),'Visit booked');
    case'rnil':return p?run(doNil(p,+k),'NIL offer made'):true;
    case'rauto':if(!recOpen())return true;autoRecruit();return ok('Assistants set your board and hours');
    case'rasst':S.rw.auto=S.rw.auto?0:1;return ok(S.rw.auto?'Assistants will recruit for you every week':'You are running recruiting yourself');
    case'rnext':if(!isOffRec())return true;if(S.rw.os.wk>=OFFWKS)nationalSigningDay();else recruitWeek();UI.rsumAll=0;UI.anim=1;return ok();
    case'rnsd':if(!isOffRec())return true;while(S.rw.os.wk<OFFWKS)recruitWeek();nationalSigningDay();UI.rpid=null;UI.tab='home';UI.anim=1;return ok();
    case'rrev':if(p&&p.sd&&p.cm===S.u&&!S.rw.rv[p.i]){S.rw.rv[p.i]=1;UI.rjust=p.i;ok(p.dt>=2?`${DTN[p.dt]} development!`:'');UI.rjust=null}return true;
    case'rrevall':for(const q of S.pool)if(q.cm===S.u&&q.sd)S.rw.rv[q.i]=1;return ok();
  }
  return false}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.rf;if(k&&S){UI[k]=e.target.value;render()}});
