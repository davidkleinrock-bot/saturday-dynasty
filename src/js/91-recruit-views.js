/* ---------- recruiting views & actions ---------- */
const ftin=h=>Math.floor(h/12)+"'"+h%12+'"';
const GBN={'-1':'Bust','0':'As advertised','1':'Gem'};
function stChip(p){const u=S.u;if(p.cm===u)return `<em class="rstg ${p.sn?'s4':'s3'}">${p.sd?'Signed':p.sn?'Hard commit':'Verbal'}</em>`;if(p.cm!=null)return `<em class="rstg sx">${p.sn?'Signed':'Verbal'} ${esc(T(p.cm).ab)}</em>`;if(p.lo)return '<em class="rstg sx">Locked out</em>';return `<em class="rstg s${p.sg}">${RSTG[p.sg]}</em>`}
const rtxt=p=>{const r=rRange(p);return r[0]===r[1]?''+r[0]:r[0]+'-'+r[1]};
function prow(p,find){const u=S.u,rv=topRival(p),mine=p.cm===u,me=mine&&p.sn?100:pct(p.ui,p),them=pct(rv.v,p),h=hrsOn(p),need=UI.rneed&&UI.rneed[p.p]>0&&p.cm==null;
  const tags=(need?'<i class="mk n">Need</i>':'')+(p.of&&p.cm==null?'<i class="mk">Offer</i>':'')+(p.vw&&p.vw===S.rw.w?'<i class="mk y">Visit</i>':'')+(p.tp?`<i class="mk">${YR[p.y]||'TR'} transfer</i>`:'')+(spec(p)&&p.cm==null&&!p.lo?'<i class="mk">Specialist</i>':'')+pushTag(p)+(typeof lgcTag==='function'?lgcTag(p):'');
  const mv=p.b&&p.mv&&!p.sn?`<i class="dl ${p.mv>0?'up':'dn'}">${p.mv>0?'▲':'▼'}</i>`:'';
  const right=find?`<button class="radd" data-a="rb" data-v="${p.i}" aria-label="Add to board">${ico('plus',22)}</button>`:`<span class="rhr ${h?'on':''}"><b>${h||'–'}</b><small>hrs</small></span>`;
  return `<div class="prw ${mine?'mine':''} ${p.lo||(p.cm!=null&&!mine)?'gone':''}" role="button" tabindex="0" data-a="ropen" data-v="${p.i}"><span class="rpos"><b>${p.p}</b><i>${'★'.repeat(p.st)}</i></span><span class="rmid"><span class="rnm">${p.fav?'<u>★</u>':''}<span>${esc(p.f+' '+p.l)}</span>${mv}</span>
  <span class="rtrack"><i class="me" style="width:${me}%"></i>${rv.id!=null&&!(mine&&p.sn)?`<i class="th" style="left:${them}%"></i>`:''}</span><span class="rsub">${stChip(p)}${tags}<span class="rvs">${mine&&p.sn?'Locked in':`${me}%${rv.id!=null?` · ${esc(T(rv.id).ab)} ${them}%`:''}`}</span></span></span>${right}</div>`}
function rfilters(){const sel=(k,lab,opts)=>`<select class="rsel" data-rf="${k}" aria-label="${lab}">${opts.map(([v,n])=>`<option value="${v}" ${String(UI[k]??opts[0][0])===String(v)?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  return `<div class="rfil">${sel('rp','Position',[['All','Position'],['KP','K / P'],...POS.map(p=>[p,p])])}${sel('rs','Stars',[[0,'Stars'],[5,'5 star'],[4,'4 star'],[3,'3 star'],[2,'2 star'],[1,'1 star']])}${sel('rrg','Region',[[-1,'Region'],...REG.map((r,i)=>[i,r])])}${sel('rsg','Stage',[[-1,'Stage'],[0,'Open'],[1,'Top 5'],[2,'Top 3'],[3,'Committed'],[8,'Locked out'],[9,'Transfers']])}</div>`}
function rpass(p){const sgf=UI.rsg==null?-1:+UI.rsg;return(!UI.rp||UI.rp==='All'||p.p===UI.rp||(UI.rp==='KP'&&spec(p)))&&(!+UI.rs||p.st===+UI.rs)&&(UI.rrg==null||+UI.rrg<0||p.rg===+UI.rrg)&&(sgf<0||(sgf===9?!!p.tp:sgf===8?!!p.lo:sgf===3?p.cm!=null:p.cm==null&&p.sg===sgf))}
const rfiltered=()=>(UI.rp&&UI.rp!=='All')||+UI.rs||(UI.rrg!=null&&+UI.rrg>=0)||(UI.rsg!=null&&+UI.rsg>=0);
function sumCard(max){const W=S.rw,L=W.sum||[];if(!L.length)return '';const ord={c:0,h:1,x:2,l:3,e:4,v:5,s:6,t:7,a:8},cls={c:'W',h:'W',x:'L',l:'L',e:'Gd',v:'',s:'Gd',t:'',a:'Gd'},ic={c:'✓',h:'🔒',x:'✕',l:'✕',e:'✎',v:'⌂',s:'↻',t:'▲',a:'»'};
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
/* Recruiting, rebuilt around "what to do, what remains, what you can do" (see 90c-menus.js for the frame):
   home      feature card (last week's movement) · This week panel (hours, calls, visits, offers, scouting, Three moves,
             assistants) · menu rows (Board, Class, Search pool, Portal, Movement, How it works)
   lists     UI.rt board|offers|visits|class|find, one compact row per prospect, filter chips on top
   prospect  UI.rpid: his own page, the actions as big buttons with their hour costs, disabled with the reason */
const RCH=[['board','Board'],['offers','Offers'],['visits','Visits'],['class','Committed'],['find','Search pool']];
const RSUBT={moves:'Three moves',sum:'Last week',how:'How recruiting works',asst:'Assistant strategy'};
function recTitle(){return RSUBT[UI.rt]||'Recruiting board'}
function recHowCard(){return `<div class="card how-c"><ul class="how-l"><li>Set weekly actions on a prospect. They repeat every week until you change them, up to ${RCAP}h a week on each prospect.</li><li>He trims his list to a top 5, then a top 3. Fall below the cut and you are locked out, but once per stage a late push from his page can get you back on his list (the odds are shown).</li><li>Fill his bar with an offer out and he gives a verbal. Verbals can be flipped until he becomes a hard commit.</li><li>Scout to learn what he cares about and his dealbreaker. Sell him on topics he cares about where your grade is strong.</li><li>Missing his dealbreaker by a little only slows you down. Within ${DB_TOL} points he can still commit; a promise, his visit and a coach from his region each close the gap.</li><li>Kickers and punters are cheap: they need less interest, the offer is free, and a ${CAMP_H}h specialist camp goes a long way. Tap K/P to find them.</li><li>Official visits need an offer and a top 5 spot, at a home game or a bye. A win in a big game counts for more.</li><li>Offers out: ${offersOut()} of ${maxOffers()}.</li></ul></div>`}
function recHrs(){const bd=S.pool.filter(p=>p.b),off=S.ph==='off',plan=bd.reduce((s,p)=>s+planCost(p),0),spent=S.pool.reduce((s,p)=>s+(p.hw||0),0),tot=Math.max(off?hrsWk(true):hrsWk(),plan+spent+S.hrs,1);return{plan,spent,tot}}
function recruitView(){const W=S.rw;if(!W)return '';
  if(UI.rpid!=null){const p=S.pool.find(x=>x.i===UI.rpid);if(p)return prospectSheet(p);UI.rpid=null}
  if(UI.pg!=='recruit')return recHome0();
  if(UI.rt==='moves')return flMvCard()||`<div class="card empty"><p class="mu" style="margin:0">${W.auto?'Your assistants are running recruiting, so there are no suggested moves.':'No moves to suggest right now.'}</p></div>`;
  if(UI.rt==='sum'){return sumCard(99)||'<div class="card empty"><p class="mu" style="margin:0">Nothing moved last week.</p></div>'}
  if(UI.rt==='how')return recHowCard();
  if(UI.rt==='asst')return asView();
  return recList()}
function recHome0(){const W=S.rw,open=recOpen(),cm=commits(),bd=S.pool.filter(p=>p.b),u=S.u,os=W.os,off=S.ph==='off';
  const L=(W.sum||[]).filter(x=>x.k!=='a').sort((a,b)=>'chxlevst'.indexOf(a.k)-'chxlevst'.indexOf(b.k)),KN={c:'Commitment',h:'Hard commit',x:'Lost',l:'Locked out',e:'Signed',v:'Visit',s:'Swayed',t:'Moving up'};
  const F=L.slice(0,4).map(x=>{const p=x.i?S.pool.find(q=>q.i===x.i):null;return{k:'Last week · '+(KN[x.k]||'Recruiting'),t:p?`${'★'.repeat(p.st)} ${p.p} ${esc(p.f+' '+p.l)}`:esc(KN[x.k]||'Recruiting'),s:x.tx,vis:p?`<span class="mn-big ${'ch'.includes(x.k)?'W':'xl'.includes(x.k)?'L':''}">${p.p}</span>`:`<span class="mn-ico">${ico('recruit',40)}</span>`,a:p?'ropen':'mnrow',v:p?p.i:'recruit:sum'}});
  mnSafe(()=>{const vs=visitStakes();if(vs)F.unshift({k:`${ico('home2',14)} On campus this week`,t:`${vs.vs.length} official visit${vs.vs.length>1?'s':''}`,s:vs.tx,vis:mnBig(vs.vs.length),a:'mnrow',v:'recruit:visits'})});
  F.push({k:'Your class',t:`${cm.length} commit${cm.length===1?'':'s'} · class #${classRank()}`,s:`${Math.max(0,spotsLeft())} spots left of ${openSpots()}.`,vis:mnBig('#'+classRank(),'Gd'),a:'mnrow',v:'recruit:class'});
  mnSafe(()=>{const x=typeof drFeat==='function'&&drFeat();if(x){F.splice(F.length-1,0,x);if(F.length>6)F.splice(F.length-3,1)}}); // pro pipeline (97g-draft.js)
  let panel='';
  if(!open)panel=`<div class="card rwk"><div class="lab">This week</div><h3 style="margin:6px 0 4px">Signing day is done</h3><p class="mu sm" style="margin:0">Your class is signed. A new class of prospects arrives when next season starts.</p></div>`;
  else{const {plan,spent,tot}=recHrs(),vc=visitCtx(),vn=visitors().length,calls=bd.filter(p=>p.ac&&canWork(p)).length,idle=bd.filter(p=>canWork(p)&&!planCost(p)&&p.cm==null).length,sc=bd.filter(p=>canWork(p)&&p.sc<3).length,mv=mnSafe(()=>flMvRows(),[])||[],md=mv.filter(x=>x.done).length,nxt=mv.find(x=>!x.done);
    const cell=(v,val,lab,sub,cls)=>`<button class="rwc ${cls||''}" data-a="mnrow" data-v="recruit:${v}"><b>${val}</b><span>${lab}</span><small>${sub}</small></button>`;
    panel=`<div class="card rwk"><div class="rwh"><span class="lab">This week</span><span class="lab mu">${isOffRec()?(os.wk>=OFFWKS?'Signing day':'Offseason week '+(os.wk+1)+' of '+OFFWKS):esc(phShort())}</span></div>
    <div class="rwhr"><div class="big">${S.hrs}<span>h left of ${tot}h</span></div><div class="hbar" role="img" aria-label="${plan} hours in the weekly plan, ${spent} spent, ${S.hrs} free"><i class="pl" style="width:${(plan/tot*100).toFixed(1)}%"></i><i class="sp" style="width:${(spent/tot*100).toFixed(1)}%"></i></div></div>
    <div class="rwg">${cell('board',calls,'Calls',idle?idle+' without a plan':'weekly contact set',idle?'y':'')}${cell('visits',vc.ok?vn+'/'+VISMAX:'—','Visits',vc.ok?(vn?'booked':'open slots'):'not this week')}${cell('offers',offersOut()+'/'+maxOffers(),'Offers',maxOffers()-offersOut()+' left')}${cell('board',sc,'Scouting',sc?'to scout':'all done')}</div>
    ${mv.length?`<button class="rwm" data-a="mnrow" data-v="recruit:moves"><span class="lab Gd">Three moves</span><span class="grow">${nxt?esc(nxt.lab||nxt.t||''):'All three done'}</span><b>${3-md>0?(mv.length-md)+' left':'Done'}</b>${ico('chev',16)}</button>`:''}
    ${isOffRec()?`<div class="acts">${os.wk>=OFFWKS?`<button class="btn pri" data-a="rnsd">${ico('pen',18)} Signing day</button>`:`<button class="btn pri" data-a="rnext">${ico('ff',18)} Next week</button>`}</div>`:''}
    <div class="acts"><button class="btn sm" data-a="rauto">${ico('bolt',16)} Auto-assign</button><button class="btn sm ${W.auto?'pri':''}" data-a="rasst" aria-pressed="${!!W.auto}">${ico('head',16)} Assistants ${W.auto?'on':'off'}</button></div>${asPanelRow()}</div>`}
  const need=needMap(),nl=POS.filter(p=>need[p]>0),tr=S.pool.filter(p=>p.tp&&p.cm==null&&!p.lo).length,avail=S.pool.filter(p=>!p.b&&!p.lo&&!p.sn&&p.cm==null).length;
  const rows=[open?{v:'recruit:board',ic:'list',n:'Board',s:`${bd.length} of ${BOARD_MAX} · ${bd.filter(p=>p.of&&p.cm==null).length} offered · ${bd.filter(p=>p.cm===u).length} committed`}:null,
    {v:'recruit:class',ic:'pen',n:'Committed class',s:`${cm.length} of ${openSpots()} · class #${classRank()}${cm.some(p=>p.sd&&!W.rv[p.i])?' · reveal signees':''}`,hot:cm.some(p=>p.sd&&!W.rv[p.i])},
    open?{v:'recruit:find',ic:'eye',n:'Search pool',s:`${avail} available${nl.length?' · needs '+nl.join(' '):''}`}:null,
    open&&tr&&portalCap()?{a:'rportal',v:'',ic:'list',n:'Transfer portal',s:`${tr} in the portal · ${portalIn()} of ${portalCap()} on your board`}:null,
    (W.sum||[]).length?{v:'recruit:sum',ic:'megaphone',n:'Last week',s:`${W.sum.length} moves on your board`}:null,
    {v:'recruit:how',ic:'head',n:'How recruiting works',s:'Stages, offers, visits, pitches'}];
  return mnFeat('recruit',F.slice(0,6))+panel+mnRows(rows)}
function recList(){const u=S.u,W=S.rw,open=recOpen(),bd=S.pool.filter(p=>p.b),cm=commits();if(!RCH.some(x=>x[0]===UI.rt))UI.rt='board';const rt=UI.rt;
  const cnt={board:bd.length,offers:bd.filter(p=>p.of&&p.cm==null&&!p.lo).length,visits:visitors().length,class:cm.length,find:''};
  const chips=`<div class="chips rch" role="tablist">${RCH.map(([k,n])=>`<button class="chip ${rt===k?'on':''}" data-a="rt" data-v="${k}" role="tab" aria-selected="${rt===k}">${n}${cnt[k]!==''?` <b>${cnt[k]}</b>`:''}</button>`).join('')}</div>`;
  if(rt==='class')return chips+classView();
  if(!open)return chips+`<div class="card empty"><h3>Signing day is done</h3><p class="mu" style="margin:0">A new class of prospects arrives when next season starts.</p></div>`;
  const need=needMap(),nl=POS.filter(p=>need[p]>0);UI.rneed=need;const fo=UI.rfo||rfiltered();
  const tools=`<div class="rneeds"><button class="ndc kp ${UI.rp==='KP'?'on':''}" data-a="rspec" aria-pressed="${UI.rp==='KP'}"><b>K/P</b>${S.pool.filter(q=>spec(q)&&!q.tp&&q.cm==null&&!q.sn&&!q.lo).length}</button><span class="lab">Needs</span>${nl.length?nl.map(p=>`<button class="ndc ${UI.rp===p?'on':''}" data-a="rneed" data-v="${p}"><b>${p}</b>${need[p]}</button>`).join(''):'<span class="mu sm">Deep everywhere</span>'}<button class="ndc fx ${fo?'on':''}" data-a="rfo" aria-expanded="${!!fo}">${ico('list',15)} Filter</button>${rfiltered()?`<button class="ndc x" data-a="rfx">Clear</button>`:''}</div>${fo?rfilters():''}`;
  const grp=p=>p.lo?5:p.cm===u?(p.sn?4:3):p.cm!=null?2:need[p.p]>0?0:1,ord=(a,c)=>(c.fav-a.fav)||grp(a)-grp(c)||c.st-a.st||c.ui/th(c)-a.ui/th(a);
  if(rt==='find'){const sgf=UI.rsg==null?-1:+UI.rsg,f=S.pool.filter(p=>!p.b&&(!p.lo||sgf===8)&&!p.sn&&(p.cm==null||sgf===3||(sgf===8&&p.lo))&&rpass(p)).sort((a,b)=>b.st-a.st||b.est-a.est).slice(0,40);
    return chips+tools+`<div class="lab" style="margin:0 0 8px">${f.length} shown · board ${bd.length}/${BOARD_MAX}${sgf===9?' · transfer portal':''}</div>`+(f.length?`<div class="rlist">${f.map(p=>prow(p,1)).join('')}</div>`:'<p class="mu" style="text-align:center">Nobody left who fits that filter.</p>')}
  let L=bd.filter(rpass),top='';
  if(rt==='offers'){L=L.filter(p=>p.of);top=`<p class="mu sm rnote">${offersOut()} of ${maxOffers()} scholarship offers out. Offer from his page.</p>`}
  if(rt==='visits'){const vc=visitCtx(),vn=visitors().length;L=L.filter(p=>p.vw===W.w||(!p.v&&p.of&&canWork(p)&&(myRank(p)||99)<=5));top=`<div class="rvb ${vc.ok?'ok':''}">${ico('home2',15)}<span>${vc.ok?`${esc(vc.lab)} · ${vn}/${VISMAX} visits booked${vc.m>1?' · high stakes':''}`:esc(vc.why)}</span></div>`;
    L.sort((a,c)=>((c.vw===W.w)-(a.vw===W.w))||ord(a,c))}else L.sort(ord);
  const empty=rt==='board'&&!bd.length?`<div class="card empty"><div class="ti">${ico('recruit',26)}</div><h3>Your board is empty</h3><p class="mu">Add up to ${BOARD_MAX} prospects, then set weekly hours on them. Or let your assistants build a board.</p><div class="acts"><button class="btn pri" data-a="rt" data-v="find">Search pool</button><button class="btn" data-a="rauto">Auto-assign</button></div></div>`
    :`<p class="mu" style="text-align:center">${rt==='visits'?'Nobody is ready for a visit. He needs your offer and you in his top 5.':rt==='offers'?'No offers out yet.':'Nobody on your board fits that filter.'}</p>`;
  return chips+tools+top+(L.length?`<div class="rlist">${L.map(p=>prow(p)).join('')}</div>`:empty)}
function prospectSheet(p){if(!p)return '';const u=S.u,W=S.rw,a=ranks(p).slice(0,5),mine=p.cm===u,work=canWork(p),km=knownMo(p),r=rRange(p),ab=esc(T(u).ab),home=p.rg===treg(T(u)),rv=topRival(p),me=mine&&p.sn?100:pct(p.ui,p),them=pct(rv.v,p);
  const list=a.length?a.map((x,i)=>`<div class="rsch ${x.id===u?'me':''}"><span class="n">${i+1}</span>${badge(x.id,22)}<b>${tn(x.id)}${p.cm===x.id?' <i class="mk y">'+(p.sn?'Signed':'Verbal')+'</i>':''}</b><div class="meter"><i style="width:${pct(x.v,p)}%"></i></div><em>${pct(x.v,p)}%</em></div>`).join(''):'<p class="mu sm" style="margin:6px 0">Nobody is recruiting him yet.</p>';
  const mo=p.mo.map((k,i)=>i<km?`<div class="mot"><b class="${motOK(k,p)?'W':'L'}">${motOK(k,p)?'✓':'✕'}</b><span>${GN[k]} <small class="mu">· ${pillarOf(k).n}</small></span><em>${ab} ${gradeLetter(gN(u,k,p))}</em></div>`:`<div class="mot q"><b>?</b><span>Unknown · scout to reveal</span></div>`).join('');
  const db=p.db?(p.sc>=1||mine?dbRow(p)+(work?dbWays(p):''):`<div class="mot q"><b>!</b><span>Dealbreaker unknown · scout to reveal</span></div>`):'';
  const report=`<div class="mots">${mo}${db}</div>${p.sc<3&&work?`<div class="mu sm hint">Next scouting report: ${['a tighter rating range, his top motivation and his dealbreaker','all three motivations','his exact rating and whether he is a gem or a bust'][p.sc]}.</div>`:''}`;
  const head=`<div class="pch" style="--o:${tier(r[1])}"><div class="pob ${r[0]===r[1]?'':'rng'}"><b>${rtxt(p)}</b><span>${r[0]===r[1]?'OVR':'EST'}</span></div><div class="grow"><div class="lab">${p.p} · ${PARCH[p.p][p.ar]||''} · <span class="stars">${'★'.repeat(p.st)}</span></div><div class="pnm" style="font-size:25px">${esc(p.f)} ${esc(p.l)}</div><div class="mu sm">${ftin(p.ht)} · ${p.wt} lb · ${esc(TOWNS[p.hn]||'')}, ${esc(REG[p.rg]||'')}${home?' (home region)':''}</div>
  <div class="ptg">${stChip(p)}${typeof lgcTag==='function'?lgcTag(p,'tag'):''}${p.of&&p.cm==null?'<span class="tag t">Offered</span>':''}${p.tp?`<span class="tag">${YR[p.y]||''} transfer</span>`:''}${p.sc>=3||p.en?`<span class="tag ${p.gb>0?'g':p.gb<0?'b':''}">${GBN[p.gb]}</span><span class="tag">Pot ${grade(p.pt)}</span>`:''}</div></div>
  <button class="fav ${p.fav?'on':''}" data-a="rfav" data-v="${p.i}" aria-label="Favourite" aria-pressed="${!!p.fav}">★</button></div>
  <div class="rpi"><div class="rpil"><span>Interest <b>${me}%</b>${p.lg&&work?` · last week <b class="${p.lg>0?'W':'L'}">${p.lg>0?'+':''}${p.lg}%</b>`:''}</span><span>${rv.id!=null&&!(mine&&p.sn)?`${esc(T(rv.id).ab)} <b>${them}%</b>`:''}</span></div><span class="rtrack"><i class="me" style="width:${me}%"></i>${rv.id!=null&&!(mine&&p.sn)?`<i class="th" style="left:${them}%"></i>`:''}</span>${work?`<div class="rpil rpln"><span>Weekly plan <b>${planCost(p)}h</b> / ${RCAP}h</span><span>Free <b>${S.hrs}h</b></span></div>`:''}</div>`;
  let body='';
  if(work){const vc=visitCtx(),ve=visitErr(p),vOn=p.vw===W.w,syn=vOn?visitSyn(p,visitors()):0,pc=planCost(p);
    const scE=p.sc>=3?'Fully scouted.':S.hrs<RCOST.scout?'Not enough hours left this week.':'',ofE=p.of?'':offersOut()>=maxOffers()?`No offers left (${offersOut()} of ${maxOffers()} out).`:S.hrs<RCOST.offer?'Not enough hours left this week.':'',viE=vOn?'':p.v?'He already took his official visit.':ve;
    const big=(a,ic,n,c,dis,on,lab)=>`<button class="rpa ${on?'on':''}" data-a="${a}" data-v="${p.i}" ${dis?'disabled':''} aria-label="${esc(lab||n)}">${ico(ic,22)}<b>${n}</b><span>${c}</span></button>`;
    const cE=spec(p)?campWhy(p):'',acts=`<div class="rpas ${spec(p)?'c4':''}">${big('rsc','eye',p.sc>=3?'Scouted':'Scout',p.sc>=3?'Full report':RCOST.scout+'h · report '+(p.sc+1)+'/3',!!scE)}${p.of&&!p.sn&&!p.sd?big('rpull','pen',UI.rpull===p.i?'Pull offer?':'Offered',UI.rpull===p.i?(p.cm===S.u?'Tap again: he decommits':'Tap again to pull'):'✓ Out · tap to pull',false,UI.rpull!==p.i):big('ro','pen',p.of?'Offered':'Offer',p.of?'✓ Out':RCOST.offer+'h',!!(p.of||ofE),p.of)}${big('rvis','home2',vOn?'Booked':'Visit',vOn?'Tap to cancel':p.v?'Done':RCOST.visit+'h',!vOn&&!!viE,vOn,vOn?'Cancel visit':'Book visit')}${spec(p)?big('rcamp','bolt',p.cp?'Camped':'Camp',p.cp?'✓ Done':CAMP_H+'h',!!cE,p.cp,'Specialist camp'):''}</div>`;
    const why=[cE&&!p.cp&&spec(p)?['Camp',cE]:null,scE&&p.sc<3?['Scout',scE]:null,ofE?['Offer',ofE]:null,viE?['Visit',viE]:null].filter(Boolean),vh=vOn?(syn>0?'Good mix with the other visitors (+'+Math.round(syn*100)+'%). ':syn<0?'Too many at his position this week ('+Math.round(syn*100)+'%). ':'')+(vc.gm?(vc.m>1?'Big game: a win counts for more, a loss hurts.':'Win and he will be wowed.'):'A steady boost from a quiet campus visit.'):'';
    const whyL=why.length||vh?`<div class="rpw">${why.map(([n,e])=>`<p><b>${n}</b> ${esc(e)}</p>`).join('')}${vh?`<p><b>Visit</b> ${vh}</p>`:''}</div>`:'';
    const full=posFull(p)?`<div class="mu sm hint L">You already have ${posHave(p.p)} at ${p.p} counting commits. He will not commit to you until a spot opens.</div>`:'';
    const hasNil=typeof budget==='function'&&p.of,tabs=[['con','Contact'],['pitch','Pitch'],...(hasNil?[['nil','NIL']]:[]),['list','His list'],['rep','Report']];let pt=UI.rpt||'con';if(!tabs.some(x=>x[0]===pt))pt='con';
    const afford=d=>d<=0||(d<=S.hrs&&pc+d<=RCAP);
    let panel='';
    if(pt==='con')panel=`<div class="lab rsec">Weekly contact</div><div class="rgrid c4">${Object.keys(RACT).map(k=>{const d=p.ac===k?-RACT[k].h:RACT[k].h-(p.ac?RACT[p.ac].h:0);return `<button class="rb ${p.ac===k?'on':''}" data-a="rct" data-v="${p.i}:${k}" ${afford(d)?'':'disabled'}><b>${RACT[k].s}</b><span>${RACT[k].h}h</span></button>`}).join('')}</div><div class="mu sm hint">Repeats every week until you change it. Up to ${RCAP}h a week on him; his plan is ${pc}h. Tap again to stop.</div>`;
    else if(pt==='pitch'){const mode=UI.rsm||'soft',tops=mode==='sway'?GRADES.map(g=>g.k).filter(k=>!p.mo.includes(k)).sort((x,y)=>gN(u,y,p)-gN(u,x,p)).slice(0,4):pitches(p),wk=p.mo[weakMo(p)],isOn=k=>mode==='sway'?(p.sw&&p.sw.k===k):(p.sl&&p.sl.t===mode&&p.sl.k===k);
      const cur=(p.sl?`${RSELL[p.sl.t].n}: ${GN[p.sl.k]}`:'')+(p.sl&&p.sw?' · ':'')+(p.sw?`Sway to ${GN[p.sw.k]}`:''),lock=mode!=='soft'&&p.sg<1,cost=k=>mode==='sway'?(p.sw&&p.sw.k===k?-RCOST.sway:p.sw?0:RCOST.sway):(isOn(k)?-RSELL[mode].h:RSELL[mode].h-(p.sl?RSELL[p.sl.t].h:0));
      panel=`<div class="lab rsec">Pitch${cur?` · <span class="W">${cur}</span>`:''}</div><div class="seg rseg">${[['soft','Soft sell',RSELL.soft.h],['hard','Hard sell',RSELL.hard.h],['sway','Sway',RCOST.sway]].map(([k,n,c])=>`<button class="${mode===k?'on':''}" data-a="rsm" data-v="${k}">${n} · ${c}h</button>`).join('')}</div>
      <div class="mu sm hint">${lock?'<b class="L">Opens once he names a top 5.</b> ':''}${mode==='soft'?'A safe weekly pitch. Lands best on a topic he cares about where your grade is strong.':mode==='hard'?'Twice the punch on a topic he cares about. Backfires if he does not. Needs his top 5.':`Talk him into caring about one of your strengths instead of ${km>=3?GN[wk].toLowerCase():'his worst fit'}. <b class="Gd">${swayOdds(p)}% chance each week.</b> Needs his top 5.`}</div>
      <div class="rgrid c2">${tops.map(k=>`<button class="rb t ${isOn(k)?'on':''}" data-a="rsl" data-v="${p.i}:${k}" ${lock||!afford(cost(k))?'disabled':''}><b>${GN[k]}</b><span>${gradeLetter(gN(u,k,p))}${p.mo.slice(0,km).includes(k)?' · he cares':''}</span></button>`).join('')}</div>`}
    else if(pt==='nil')panel=`<div class="lab rsec">NIL offer · expected ${NILX[p.st]} pts · budget ${budget().left}</div><div class="rgrid c3">${[1,1.5,2].map(x=>{const amt=Math.round(NILX[p.st]*(x-(p.nil||0)));return `<button class="rb ${p.nil===x?'on':''}" data-a="rnil" data-v="${p.i}:${x}" ${p.nil>=x||amt>budget().left?'disabled':''}><b>${x}x</b><span>${Math.round(NILX[p.st]*x)} pts</span></button>`}).join('')}</div><div class="mu sm hint">Paid from the program budget. A bigger deal lands harder with prospects who care about money.</div>`;
    else if(pt==='list')panel=`<div class="lab rsec">His list · ${RSTG[Math.min(p.sg,4)]}</div><div class="schs">${list}</div>`;
    else panel=`<div class="lab rsec">What matters to him</div>${report}`;
    body=full+dbHint(p)+acts+whyL+(spec(p)&&!p.cp?`<p class="mu sm hint">Specialist: needs less interest than other recruits, his offer is free, and a camp day (${CAMP_H}h, once) is a big boost and a full look at him.</p>`:'')+`<div class="seg rpt" role="tablist">${tabs.map(([k,n])=>`<button class="${pt===k?'on':''}" data-a="rpt" data-v="${k}" role="tab" aria-selected="${pt===k}">${n}</button>`).join('')}</div>${panel}`}
  else{let st='';
    if(mine)st=`<div class="card" style="margin-top:12px"><div class="lab W">${p.sd?'Signed':'Hard commit'}</div><p style="margin:6px 0 0">He is locked in with ${tn(u)}. ${p.sd?(W.rv[p.i]?'Development trait: <b>'+DTN[p.dt]+'</b>.':'Reveal his development trait on the Committed list.'):'His development trait is revealed when he signs.'}</p></div>`;
    else if(p.lo)st=pushCard(p);
    else if(p.sn)st=`<div class="card" style="margin-top:12px"><div class="lab">Off the market</div><p style="margin:6px 0 0">He is locked in with ${tn(p.cm)}.</p></div>`;
    else if(recOpen())st=`<button class="btn pri wide" style="margin-top:12px" data-a="rb" data-v="${p.i}">${ico('plus',18)} Add to board</button><div class="mu sm hint">Add him to work him: scout, call, offer and visit.</div>`;
    body=st+`<div class="lab rsec">His list · ${RSTG[Math.min(p.sg,4)]}</div><div class="schs">${list}</div><div class="lab rsec">What matters to him</div>${report}`}
  return `<div class="rsheet rpage" role="region" aria-label="Prospect">${head}${typeof lgcLine==='function'?lgcLine(p):''}${body}
  ${p.b&&!p.sn?`<div class="acts" style="margin-top:16px"><button class="btn gh" data-a="rx" data-v="${p.i}">${ico('x',16)} Remove from board</button></div>`:''}</div>`}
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
    <div class="card stats3" style="margin:10px 0"><div><b>${S.hrs}<small>h</small></b><span>Hours left</span></div><div><b>${Math.max(0,spotsLeft())}</b><span>Spots left</span></div><div><b>${tr}</b><span>In the portal</span></div></div>${sumCard(3)}${flMvCard()}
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
  if(a.slice(0,3)==='rgy')return asAct(a,v,ok);
  const run=(e,m)=>e?(toast(e),true):ok(m);
  switch(a){
    case'rt':UI.rt=v;UI.rpid=null;UI.pg='recruit';UI.anim=1;render();return true;
    case'rpt':UI.rpt=v;rrender();return true;
    case'rfo':UI.rfo=UI.rfo?0:1;render();return true;
    case'ropen':if(!p)return true;UI.tab='recruit';UI.rpid=p.i;UI.rpt=canWork(p)?'con':'list';UI.rsm=UI.rsm||'soft';UI.anim=1;render();{const m=typeof document!=='undefined'&&document.getElementById&&document.getElementById('main');if(m)m.scrollTop=0}return true;
    case'rclose':UI.rpid=null;UI.anim=1;render();return true;
    case'rneed':UI.rp=UI.rp===v?'All':v;if(UI.rt==='class'||!RCH.some(x=>x[0]===UI.rt))UI.rt='find';UI.pg='recruit';render();return true;
    case'rfx':UI.rp='All';UI.rs=0;UI.rrg=-1;UI.rsg=-1;render();return true;
    case'rportal':UI.tab='recruit';UI.pg='recruit';UI.rt='find';UI.rsg=9;UI.rp='All';UI.rs=0;UI.rrg=-1;UI.rpid=null;UI.anim=1;render();return true;
    case'rsumall':UI.rsumAll=1;render();return true;
    case'rsm':UI.rsm=v;rrender();return true;
    case'rb':return p?run(boardAdd(p),'Added to your board'):true;
    case'rx':if(p){boardDrop(p);UI.rpid=null}return ok();
    case'rfav':if(p){if(!p.b){const e=boardAdd(p);if(e)return run(e)}p.fav=p.fav?0:1}return ok();
    case'rsc':if(!p)return true;{const e=doScout(p);return run(e,p.sc>=3?(p.gb>0?'Full report: he is a gem!':p.gb<0?'Full report: bust risk.':'Full report: he is as advertised.'):'Scouting report is in.')}
    case'ro':return p?run(doOffer(p),'Scholarship offered'):true;
    case'rpull':if(!p)return true;if(UI.rpull!==p.i){UI.rpull=p.i;rrender();return true}UI.rpull=null;return run(pullOffer(p),'Offer pulled');
    case'rct':return p?run(setContact(p,k)):true;
    case'rsl':return p?run((UI.rsm||'soft')==='sway'?setSway(p,k):setSell(p,UI.rsm||'soft',k)):true;
    case'rvis':if(!p)return true;if(p.vw===S.rw.w){cancelVisit(p);return ok('Visit cancelled')}return run(doVisit(p),'Visit booked');
    case'rnil':return p?run(doNil(p,+k),'NIL offer made'):true;
    case'rprom':return p?run(doPromise(p),'Promise made: his dealbreaker gap is smaller'):true;
    case'rcamp':return p?run(doCamp(p),'Specialist camp: big boost, full look at him'):true;
    case'rspec':UI.rp=UI.rp==='KP'?'All':'KP';if(UI.rp==='KP'||!RCH.some(x=>x[0]===UI.rt))UI.rt='find';UI.pg='recruit';render();return true;
    case'rpush':{if(!p)return true;const e=latePush(p,k==='1');if(e)return run(e);const r=pushLast;if(r&&r.won)UI.rpt='con';return ok(r&&r.won?'Late push worked: you are back on his list':`He did not budge (${r?r.odds:0}% chance)`)}
    case'rauto':if(!recOpen())return true;{const tx=autoRecruit();return ok(tx||'Assistants set your board and hours')}
    case'rasst':S.rw.auto=S.rw.auto?0:1;return ok(S.rw.auto?'Assistants will recruit for you every week':'You are running recruiting yourself');
    case'rnext':if(!isOffRec())return true;if(S.rw.os.wk>=OFFWKS)nationalSigningDay();else recruitWeek();UI.rsumAll=0;UI.anim=1;return ok();
    case'rnsd':if(!isOffRec())return true;while(S.rw.os.wk<OFFWKS)recruitWeek();nationalSigningDay();UI.rpid=null;UI.tab='home';UI.anim=1;return ok();
    case'rrev':if(p&&p.sd&&p.cm===S.u&&!S.rw.rv[p.i]){S.rw.rv[p.i]=1;UI.rjust=p.i;ok(p.dt>=2?`${DTN[p.dt]} development!`:'');UI.rjust=null}return true;
    case'rrevall':for(const q of S.pool)if(q.cm===S.u&&q.sd)S.rw.rv[q.i]=1;return ok();
  }
  return false}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.rf;if(k&&S){UI[k]=e.target.value;render()}});
