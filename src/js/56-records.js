/* ---------- record book and milestone banners ----------
   State (created by onUpgrade below; safe on a v1 save at any phase):
     S.rb.y0   first season of this dynasty (marks from earlier years are program history)
     S.rb.sc   {teamId:book}  school books, only for schools the coach has led
     S.rb.lg   book           league book
     S.rb.ms   [[key,year]]   coach milestones reached (year 0 = before the book was kept)
     book = {g:{k:[entry x3]},s:{...},c:{...}}  single game / single season / career, best first, 3 kept
     entry = [value,name,year,teamId,oppId?]    name '' for team marks (tp points, w wins)
     star.c   {k:v} career totals on a CPU star (55-awards.js), kept only while he is on a record pace
     g.rbx / g.rbq on the live game: banners already raised this game / waiting for a free wipe
   The old S.rec (your school's season bests, 70-offseason.js) is still written and is read once to seed the book.
   CPU stat lines are the awards module's: creditStars emits 'starGame' with each star's line for that game.
   Public: rbSchool(id), rbTop(book,sc,k), rbView(), rbTabs(), rbShowStrip(sh), RBLOG (banners raised, for tests). */
const RBK=['py','pt','ry','rt','cy','ct','sk','di'],RBTOP=3;
const RBN={py:'passing yards',pt:'passing TDs',ry:'rushing yards',rt:'rushing TDs',cy:'receiving yards',ct:'receiving TDs',sk:'sacks',di:'interceptions',tp:'points',w:'wins'};
const RBS={g:'Single game',s:'Single season',c:'Career'},RBSW={g:'',s:'season ',c:'career '};
const RBWN=[1,10,25,50,100,150,200,300];
const RBM={rk:'First win over a ranked team',t10:'First top-10 win',rv:'First rivalry win',cc:'First conference title',bw:'First bowl win',po:'First playoff trip',pw:'First playoff win',nt:'First national title',s10:'First 10-win season'};
const rbMName=k=>k[0]==='w'&&+k.slice(1)?(k==='w1'?'First career win':k.slice(1)+' career wins'):RBM[k]||k;
/* League marks that stood before the dynasty began: [game, season, career]. Set near the best the sim
   produces in a decade, so a record falls every few seasons instead of every week. */
const RBSEED={py:[560,5100,16800],pt:[8,47,150],ry:[330,2050,6100],rt:[7,24,56],cy:[295,1750,5500],ct:[6,22,56],sk:[7,23,64],di:[5,13,29],tp:[90,660,null],w:[null,16,null]};
// A school's own history for a mid-prestige program (x0.88 to x1.12 by prestige); the league marks above clear the best of these.
const RBSCH={py:[450,4100,13500],pt:[6,34,105],ry:[262,1650,5000],rt:[5,18,45],cy:[235,1400,4100],ct:[4,15,36],sk:[5,16,44],di:[3.5,10,23],tp:[73,520,null],w:[null,11.5,null]};
const RBLOG=[],RBG={};let RBW=null;

/* ----- books ----- */
const rbNew=()=>({g:{},s:{},c:{}});
const rbTop=(B,sc,k)=>{const L=B&&B[sc]&&B[sc][k];return L&&L[0]?L[0][0]:0};
// Files an entry. Returns its rank (1..RBTOP) or 0. A season or career line replaces the same player's lower one.
function rbPut(B,sc,k,e){const L=B[sc][k]||(B[sc][k]=[]);if(!(e[0]>0))return 0;if(L.length>=RBTOP&&e[0]<=L[L.length-1][0])return 0;
  const same=x=>x[1]===e[1]&&x[3]===e[3]&&(sc==='c'||x[2]===e[2])&&(sc!=='g'||(x[0]===e[0]&&x[4]===e[4]));
  const j=L.findIndex(same);if(j>=0){if(L[j][0]>=e[0])return 0;L.splice(j,1)}
  let i=L.findIndex(x=>e[0]>x[0]);if(i<0)i=L.length;if(i>=RBTOP)return 0;L.splice(i,0,e);if(L.length>RBTOP)L.length=RBTOP;return i+1}
// f: 0 for the league book, else a school's prestige factor.
function rbHistory(B,f,y0,tid,cap){const SD=f?RBSCH:RBSEED;for(const k in SD)SD[k].forEach((b,i)=>{if(b==null)return;const sc='gsc'[i];let v=b*(f||1)*rf(.96,1.04);if(cap&&cap[sc+k])v=Math.min(v,cap[sc+k]);
  const used=new Set();
  for(let j=0;j<RBTOP;j++){let y=y0-ri(1,45);while(used.has(y))y--;used.add(y);   // one team mark per year
    rbPut(B,sc,k,[Math.max(1,Math.round(v)),k==='tp'||k==='w'?'':pick(FN)+' '+pick(LN),y,tid()]);v=v*rf(.9,.97)-(b<40?.4:0)}})}
// A school's book. The first time a school is opened it gets its program history, scaled to its prestige,
// and any league marks its players already hold.
function rbSchool(id){const A=S.rb.sc;if(A[id])return A[id];const B=A[id]=rbNew(),t=T(id),f=cl(.9+((t?t.pr:60)-50)*.005,.88,1.12);
  rbHistory(B,f,S.rb.y0,()=>id,{gry:288});
  for(const sc in S.rb.lg)for(const k in S.rb.lg[sc])for(const e of S.rb.lg[sc][k])if(e[3]===id)rbPut(B,sc,k,e.slice());
  return B}
// Marks from the old S.rec go in as they are; program history is trimmed so it never outranks one of them.
function rbFromRec(s){for(const id in s.rec||{}){if(!s.T[id])continue;const B=rbSchool(+id),R0=s.rec[id];
  for(const k in R0){const r=R0[k];if(!r||!(r.v>0)||!RBN[k])continue;const L=B.s[k]||(B.s[k]=[]);
    if(L[0]&&L[0][0]>=r.v){const m=r.v*rf(.86,.96)/L[0][0];for(const e of L)e[0]=Math.max(1,Math.min(r.v-1,Math.floor(e[0]*m)));B.s[k]=L.filter(e=>e[0]<r.v)}
    const e=[r.v,k==='w'?'':String(r.n||''),r.y||s.yr,+id];rbPut(B,'s',k,e);rbPut(s.rb.lg,'s',k,e.slice())}}}
function rbSeedMiles(s){const c=s.coach||{},ms=s.rb.ms,H=(s.hist||[]).slice().sort((a,b)=>a.y-b.y),at={},has=k=>ms.some(x=>x[0]===k),add=(k,y)=>{if(!has(k))ms.push([k,y||0])};
  let w=0;const fy=(f)=>{const h=H.find(f);return h?h.y:0};for(const h of H){w+=h.w||0;for(const n of RBWN)if(w>=n&&!at[n])at[n]=h.y}
  let tot=c.w||0;try{if(s.sch&&s.sch.length&&s.ph!=='off')tot+=recs()[s.u].w}catch(e){}
  for(const n of RBWN)if(tot>=n)add('w'+n,at[n]||(tot-(c.w||0)>0&&(c.w||0)<n?s.yr:0));
  if(c.cc>0)add('cc',fy(h=>h.cc));if(c.nt>0)add('nt',fy(h=>h.post==='National champions'));if(c.bw>0)add('bw',fy(h=>/^Won the /.test(h.post||'')));
  if(c.po>0)add('po',fy(h=>/^(Lost in the|Playoff|National champions)/.test(h.post||'')));if(c.nt>0||H.some(h=>/title game/.test(h.post||'')))add('pw',fy(h=>/title game|National champions/.test(h.post||'')));
  if(c.rw>0)add('rv',0);if(H.some(h=>h.w>=10))add('s10',fy(h=>h.w>=10));if((c.w||0)>=15)add('rk',0)}

/* ----- the user's games: what would stand right now ----- */
// pend=1 while the game is still being played (its stats are not in p.s yet).
function rbScan(g,pend){const out=[],u=S.u,op=oth(g,u);
  for(const id in g.ps){const p=S.ros.find(x=>x.i==id);if(!p)continue;const gs=g.ps[id],n=p.f+' '+p.l;
    for(const k of RBK){const v=gs[k]||0;if(!v)continue;const sv=((p.s||{})[k]||0)+(pend?v:0),cv=sv+((p.c||{})[k]||0);
      out.push({sc:'g',k,v,n,e:[v,n,S.yr,u,op]},{sc:'s',k,v:sv,n,e:[sv,n,S.yr,u]},{sc:'c',k,v:cv,n,e:[cv,n,S.yr,u]})}}
  if(g.s[u]>0)out.push({sc:'g',k:'tp',v:g.s[u],n:'',e:[g.s[u],'',S.yr,u,op]});
  return out}
// Best current CPU total for a stat, so a "league mark" banner is never premature.
function rbCpuBest(sc,k){let m=0;const st=(S.aw&&S.aw.st)||{};for(const id in st)for(const x of st[id]){const v=((x.s||{})[k]||0)+(sc==='c'?((x.c||{})[k]||0):0);if(v>m)m=v}return m}
// Which of those beat the book. A player adding to his own season or career mark is not news twice.
function rbBreaks(C){const out=[],u=S.u,B=rbSchool(u),L=S.rb.lg,best={};
  for(const c of C){const x=best[c.sc+c.k];if(!x||c.v>x.v)best[c.sc+c.k]=c}   // two players past the old mark: only the leader breaks it
  for(const c of Object.values(best)){const top=(B[c.sc][c.k]||[])[0];if(top&&c.v<=top[0])continue;
    if(c.sc!=='g'&&top&&top[1]===c.n&&top[3]===u&&(c.sc==='c'||top[2]===S.yr))continue;
    const lt=rbTop(L,c.sc,c.k),lg=c.v>lt&&(c.sc==='g'||c.v>rbCpuBest(c.sc,c.k));
    out.push({...c,lg,id:c.sc+c.k+':'+c.n})}
  return out}
const rbLast=n=>{const a=String(n).split(' ');return a.length>1?a.slice(1).join(' '):n};
function rbBanner(b){const v=b.v.toLocaleString();return{id:b.id,t:'Record!',sub:`${b.n?rbLast(b.n)+': ':''}${v} ${RBN[b.k]} breaks the ${b.lg?'league':'school'} ${RBSW[b.sc]}mark`}}
const rbLine=b=>`${b.n?esc(b.n)+': ':''}${b.v.toLocaleString()} ${RBN[b.k]}, a new ${b.lg?'league':'school'} ${RBSW[b.sc]}mark`;

/* ----- coach milestones ----- */
function rbMiles(gm,won,pend){const c=S.coach,M=new Set(S.rb.ms.map(x=>x[0])),out=[],add=k=>{if(!M.has(k)){M.add(k);out.push(k)}},op=oth(gm,S.u),ph=S.ph||'';
  const inPO=ph[0]==='p'&&(seedOf(S.u)>0||(ph[1]==='o'&&gm!==S.bowl));if(inPO)add('po');
  if(!won)return out;
  const sw=recs()[S.u].w+(pend?1:0),w=(c.w||0)+sw;for(const n of RBWN)if(w>=n)add('w'+n);
  const rk=S.rk[op]||99;if(rk<=25)add('rk');if(rk<=10)add('t10');if(gm.rv)add('rv');if(ph==='ccg')add('cc');
  if(gm.b||(S.bowl&&gm===S.bowl))add('bw');else if(inPO)add('pw');
  if(ph==='p4'||ph==='po3')add('nt');if(sw>=10)add('s10');
  return out}

/* ----- banners: one wipe each, through UI.flash ----- */
function rbLive(g){const X=g.rbx||(g.rbx={}),Q=g.rbq||(g.rbq=[]);
  for(const b of rbBreaks(rbScan(g,1)))if(!X[b.id]){X[b.id]=1;Q.push(rbBanner(b))}
  if(g.over&&!X.ms){X.ms=1;const gm=uGame();if(gm)for(const k of rbMiles(gm,g.s[S.u]>g.s[oth(g,S.u)],1)){X['m:'+k]=1;Q.push({id:'m:'+k,t:'Milestone',sub:rbMName(k)})}}}
function rbPop(g){const b=g.rbq.shift(),rest=g.over?g.rbq.splice(0):[];for(const x of [b,...rest]){RBLOG.push({id:x.id,via:'live'});if(RBLOG.length>40)RBLOG.shift()}
  return{t:b.t,big:1,id:S.u,c:'rec',sub:b.sub+(rest.length?` · +${rest.length} more`:'')}}
function rbLater(g){if(g.rbt||typeof setTimeout==='undefined'||typeof document==='undefined')return;g.rbt=1;
  setTimeout(()=>{g.rbt=0;if(!S||S.live!==g||!g.rbq||!g.rbq.length)return;if(g3Busy()){rbLater(g);return}UI.flash=rbPop(g);render()},1900)}
on('play',g=>{if(!S||!S.rb||S.live!==g||!hasU(g))return;try{rbLive(g)}catch(e){}});
on('flash',g=>{if(!g||!g.rbq||!g.rbq.length)return;if(UI.flash&&UI.flash.big){if(g.over)rbLater(g);return}UI.flash=rbPop(g)});

/* ----- filing: after the user's game, after every CPU game, at season's end ----- */
on('starGame',(id,G)=>{RBG[id]=G});
function rbCpuGame(id,pts,op){const L=S.rb.lg;if(rbPut(L,'g','tp',[pts,'',S.yr,id,op])===1)news(`League record: ${tn(id)} hang ${pts} on ${tn(op)}, the most points in a game.`);
  const G=RBG[id];if(!G)return;delete RBG[id];
  for(const [x,d] of G)for(const k of RBK)if(d[k]&&rbPut(L,'g',k,[d[k],x.n,S.yr,id,op])===1)news(`League record: ${esc(x.n)} of ${tn(id)} sets the single-game mark with ${d[k].toLocaleString()} ${RBN[k]}.`)}
on('quickGame',(gm,g)=>{if(!S.rb||!g)return;rbCpuGame(gm.h,g.s[gm.h],gm.a);rbCpuGame(gm.a,g.s[gm.a],gm.h)});
on('userGameDone',(gm,g,won)=>{if(!S.rb||!g)return;const u=S.u,op=oth(gm,u),B=rbSchool(u),L=S.rb.lg,X=g.rbx||{},wait=new Set((g.rbq||[]).map(x=>x.id)),W=[];let fresh=0;
  const C=rbScan(g,0);
  for(const b of rbBreaks(C)){const nw=!X[b.id]||wait.has(b.id);if(nw){fresh++;RBLOG.push({id:b.id,via:'after'})}W.push({t:'Record!',tx:rbLine(b)});news(`Record! ${rbLine(b)}.`)}
  for(const c of C){rbPut(B,c.sc,c.k,c.e);rbPut(L,c.sc,c.k,c.e.slice())}
  for(const k of rbMiles(gm,won,0)){const id='m:'+k;if(!X[id]||wait.has(id)){fresh++;RBLOG.push({id,via:'after'})}S.rb.ms.push([k,S.yr]);W.push({t:'Milestone',tx:esc(rbMName(k))});news(`Milestone: ${esc(rbMName(k))} for ${esc(S.coach.n)}.`)}
  if(RBLOG.length>40)RBLOG.splice(0,RBLOG.length-40);
  rbCpuGame(op,g.s[op],u);
  RBW=W.length?{yr:S.yr,ph:S.ph,wk:S.wk,l:W,fresh}:null});
on('preEndSeason',()=>{if(!S.rb)return;const L=S.rb.lg,y=S.yr,rc=recs(),u=S.u,B=rbSchool(u),nw=[];
  for(const t of S.T){const r=rc[t.id];rbPut(L,'s','tp',[r.pf,'',y,t.id]);rbPut(L,'s','w',[r.w,'',y,t.id])}
  rbPut(B,'s','tp',[rc[u].pf,'',y,u]);rbPut(B,'s','w',[rc[u].w,'',y,u]);
  for(const p of S.ros||[]){const n=p.f+' '+p.l;for(const k of RBK){const sv=(p.s||{})[k]||0,cv=sv+((p.c||{})[k]||0);if(sv){rbPut(B,'s',k,[sv,n,y,u]);rbPut(L,'s',k,[sv,n,y,u])}if(cv){rbPut(B,'c',k,[cv,n,y,u]);rbPut(L,'c',k,[cv,n,y,u])}}}
  const st=(S.aw&&S.aw.st)||{};
  for(const id in st){const tid=+id;if(tid===u||!S.T[tid])continue;for(const x of st[id]){const s=x.s||{},c=x.c||{};let keep=0;
    for(const k of RBK){const v=s[k]||0,cv=v+(c[k]||0);if(!cv)continue;
      if(v&&rbPut(L,'s',k,[v,x.n,y,tid])===1)nw.push(`${esc(x.n)} of ${tn(tid)} finishes with ${v.toLocaleString()} ${RBN[k]}, a new league season mark`);
      if(rbPut(L,'c',k,[cv,x.n,y,tid])===1)nw.push(`${esc(x.n)} of ${tn(tid)} now owns the league career mark: ${cv.toLocaleString()} ${RBN[k]}`);
      c[k]=cv;if(cv>=.75*rbTop(L,'c',k)*Math.min(1,x.y/4))keep=1}
    if(keep&&x.y<4)x.c=c;else delete x.c}}
  for(const tx of nw.slice(0,3))news('League record: '+tx+'.');
  // a playoff trip that ended without the user playing a game (v1 formats) still counts
  if(!S.rb.ms.some(m=>m[0]==='po')&&(seedOf(u)>0||S.po.some(r=>r.some(hasU)))){S.rb.ms.push(['po',y]);news(`Milestone: ${esc(rbMName('po'))} for ${esc(S.coach.n)}.`)}});
on('newSeason',()=>{if(S.rb)rbSchool(S.u)});

onUpgrade(s=>{if(!s.T||!s.coach)return;const seeded=!s.rb;s.rb??={};const A=s.rb;A.y0??=(s.yr||2027)-((s.coach&&s.coach.yrs)||0);A.sc??={};A.ms??=[];
  if(!A.lg){A.lg=rbNew();const ids=s.T.map(t=>t.id).filter(id=>id!==s.u),top=ids.slice().sort((a,b)=>s.T[b].pr-s.T[a].pr).slice(0,30);rbHistory(A.lg,0,A.y0,()=>R()<.7?pick(top):pick(ids))}
  for(const sc of 'gsc'){A.lg[sc]??={};for(const id in A.sc)A.sc[id][sc]??={}}
  if(s.u!=null&&s.T[s.u])rbSchool(s.u);
  if(seeded){rbFromRec(s);rbSeedMiles(s);const B=rbSchool(s.u);
    for(const p of s.ros||[]){const n=p.f+' '+p.l;for(const k of RBK){const cv=((p.c||{})[k]||0)+((p.s||{})[k]||0);if(cv&&(p.c||{})[k])rbPut(B,'c',k,[cv,n,s.yr,s.u])}}}
  for(const k in RBG)delete RBG[k]});

/* ----- views ----- */
const rbCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function rbTabs(){const h=UI.hseg||'hist';return `<div class="mseg big rb-tabs" role="group" aria-label="History room">${[['hist','History'],['rb','Record book'],['rbl','League book']].map(([k,n])=>`<button class="${h===k?'on':''}" data-a="hseg" data-v="${k}">${n}</button>`).join('')}</div>`}
function rbView(){const lg=UI.hseg==='rbl',u=S.u,B=lg?S.rb.lg:rbSchool(u),dk=UI.dk||{},y0=S.rb.y0,c=S.coach;
  const who=e=>e[1]?esc(e[1]):S.T[e[3]]?tn(e[3]):'Unknown';
  const sub=(e,sc)=>[lg&&e[1]&&S.T[e[3]]?esc(T(e[3]).ab):'',e[2],sc==='g'&&e[4]!=null&&S.T[e[4]]?'vs '+esc(T(e[4]).ab):''].filter(Boolean).join(' · ');
  const mine=e=>e[3]===u&&e[2]>=y0;
  const row=(sc,k)=>{const L=B[sc][k]||[];if(!L.length)return '';const e=L[0],key='rb'+(lg?'l':'s')+sc+k;
    return `<details class="rb-r ${mine(e)?'me':''}" data-k="${key}" ${dk[key]?'open':''}><summary><div class="grow"><div class="lab">${rbCap(RBN[k])}</div><div class="t">${who(e)}</div><div class="s">${sub(e,sc)}${e[2]===S.yr?' <span class="tag y">New</span>':''}</div></div><span class="num">${e[0].toLocaleString()}</span>${ico('chev',16)}</summary>
    <div class="rb-x">${L.slice(1).map((x,i)=>`<div class="${mine(x)?'me':''}"><i>${i+2}</i><span class="grow">${who(x)} <em>${sub(x,sc)}</em></span><b>${x[0].toLocaleString()}</b></div>`).join('')||'<div><span class="grow mu">No other marks on file.</span></div>'}</div></details>`};
  const sect=sc=>{const ks=[...RBK,...(sc==='c'?[]:['tp']),...(sc==='s'?['w']:[])],h=ks.map(k=>row(sc,k)).join('');return h?`<h2>${RBS[sc]}</h2><div class="list rb-l">${h}</div>`:''};
  let ms='';
  if(!lg){const M=S.rb.ms.slice().reverse();let sw=0;try{sw=S.ph==='off'?0:recs()[u].w}catch(e){}const w=(c.w||0)+sw,nx=RBWN.find(n=>n>w),todo=Object.keys(RBM).filter(k=>!M.some(m=>m[0]===k)).slice(0,3);
    ms=`<h2>Coach milestones</h2><div class="card rb-ms">${nx?`<div class="rb-nx"><div class="grow"><div class="lab">Next up</div><b>${nx} career wins</b></div><span class="tag t">${nx-w} to go</span></div><div class="meter y"><i style="width:${cl(w/nx*100,2,100).toFixed(0)}%"></i></div>`:''}
    ${M.length?`<ul>${M.map(m=>`<li><span class="ti2">${ico('legacy',18)}</span><span class="grow">${esc(rbMName(m[0]))}</span><em>${m[1]||'Earlier'}</em></li>`).join('')}</ul>`:'<p class="mu sm" style="margin:10px 0 0">Win a game and the first one goes up here.</p>'}
    ${todo.length?`<p class="mu sm rb-todo">Still to come: ${todo.map(k=>esc(RBM[k]).toLowerCase()).join(', ')}.</p>`:''}</div>`}
  return `<div class="card rb-hd">${lg?'':badge(u,40)}<div class="grow"><div class="lab">${lg?'League book':'Record book'}</div><h3>${lg?'Every school, all time':tn(u)}</h3><p class="mu sm">${lg?'The best marks any player or team has put up. Tap a record for the next two on the list.':'School marks for a game, a season and a career. Tap a record for the next two on the list.'}</p></div></div>
  ${sect('g')}${sect('s')}${sect('c')}${ms}`}
// Results recap: this week's records and milestones. The wipe plays once, for anything the game screen did not already show.
function rbShowStrip(sh){const W=RBW;if(!W||!sh||W.yr!==sh.yr||W.ph!==sh.ph||W.wk!==sh.wk||!W.l.length)return '';const first=W.fresh&&!sh.rbSeen;sh.rbSeen=1;
  return `<div class="rb-strip">${W.l.slice(0,4).map(x=>`<div><b>${x.t}</b><span>${x.tx}</span></div>`).join('')}${W.l.length>4?`<div><span class="mu">+${W.l.length-4} more in the record book</span></div>`:''}${first?`<div class="wipe rec"><div class="wi"><b>${W.l[0].t}</b><span>${W.l.length>1?W.l.length+' new marks':'One for the book'}</span></div></div>`:''}</div>`}
