/* ---------- awards, bracket reveal, rivalry series (round 2) ----------
   State (all created by onUpgrade below, safe on v1 saves at any phase):
     S.aw.st   {teamId:[star]}  light-weight CPU "stars" (the user's team uses its real roster instead).
                                star = {n,p,o,y,s:{gp,pa,pc,py,pt,pi,ra,ry,rt,rc,cy,ct,sk,di,ff}}; season stats are
                                credited from each simulated CPU game's box score (quickGame hook) and the user's games.
     S.aw.wl   award-watch top 5 for the top award [{...snap,r,mv}], S.aw.pv previous ranks by candidate key
     S.aw.res  this season's awards {y,l:[{k,f:[snap x3]}],seen}  (winner is f[0]); given after title week
     S.aw.h    history, newest first [{y,aw:[{k,w:snap}],al:[snap],ac:{cf,l:[snap]}}]
     S.aw.br   year the bracket reveal was last shown; S.aw.bz {y,v} recruiting buzz from awards
     S.rv      rivalry series {'a_b':{a,b,wa,wb,m:[{y,w,ws,ls}] newest first (10 kept)}}; a<b team ids
     p.hon     [{y,t}] honours on the user's players
   Public API: AWD, awCands(rc), awardsDue(), bracketDue(), giveAwards(), pickAllLeague(), rivalryRec(a,b),
     rivalryLine(a,b), awardName(k), honorsOf(p). */
const AWD=[
  {k:'top',n:'Saturday Crown',h:'The most outstanding player in the country'},
  {k:'qb',n:'Field General Award',h:'The best quarterback'},
  {k:'rb',n:'Workhorse Trophy',h:'The best running back'},
  {k:'wr',n:'Sure Hands Award',h:'The best receiver'},
  {k:'def',n:'Brick Wall Award',h:'The best defensive player'},
  {k:'line',n:'Trench Trophy',h:'The best lineman, offense or defense'},
  {k:'fr',n:'Rising Star Award',h:'The best freshman'},
  {k:'coy',n:'Sideline Award',h:'Coach of the year'}];
const awardName=k=>(AWD.find(a=>a.k===k)||{n:k}).n;
const ALS={QB:1,RB:2,WR:3,TE:1,OL:5,DL:4,LB:3,CB:2,S:2,K:1};           // all-league / all-conference first team (24)
const STP=['QB','RB','WR','WR','TE','OL','DL','DL','LB','CB','S','K'];    // CPU stars per school
const SKILL=['QB','RB','WR','TE'],DEFP=['DL','LB','CB','S'];
const coachName=id=>id===S.u?S.coach.n:S.cc2&&S.cc2.hc&&S.cc2.hc[id]?S.cc2.hc[id].n:FN[(id*17+5)%FN.length]+' '+LN[(id*29+11)%LN.length]; // CPU coaches move: 71-carousel.js

/* ----- CPU stars ----- */
function newStar(t,p,y){const r=SKILL.includes(p)||p==='OL'?t.off:DEFP.includes(p)?t.def:Math.max(60,t.off-4);
  const x=R();return{n:pick(FN)+' '+pick(LN),p,o:cl(Math.round(r+ri(-2,7)),50,99),y:y||(x<.18?1:x<.45?2:x<.73?3:4),s:{}}}
function genStars(id){const t=T(id);return STP.map(p=>newStar(t,p))}
// Credits one game to a CPU school's stars from its box score (py/ry/to) and the turnovers its defence forced.
function creditStars(id,pts,py,ry,to,fto,opp){const L=S.aw&&S.aw.st[id];if(!L||id===S.u)return;const by={};for(const x of L)(by[x.p]||(by[x.p]=[])).push(x);
  const G=new Map(),add=(x,k,v)=>{if(x&&v){x.s[k]=(x.s[k]||0)+v;let d=G.get(x);if(!d)G.set(x,d={});d[k]=(d[k]||0)+v}},g=(p,i)=>(by[p]||[])[i||0];   // G: each star's line for this game (record book, 56-records.js)
  for(const x of L)add(x,'gp',1);
  const qb=g('QB'),rb=g('RB'),w1=g('WR'),w2=g('WR',1),te=g('TE'),lb=g('LB'),cb=g('CB'),sf=g('S'),d1=g('DL'),d2=g('DL',1);
  const mg=pts-(opp|0),f=mg>=28?.68:mg>=17?.84:1;   // starters sit late in blowouts
  py=Math.max(0,Math.round((py|0)*f));ry=Math.max(0,Math.round((ry|0)*f));
  const qpy=Math.round(py*rf(.93,1)),pa=qpy?Math.max(8,Math.round(qpy/rf(6.4,8.2))):ri(2,8);add(qb,'pa',pa);add(qb,'pc',Math.min(pa,Math.round(pa*rf(.56,.72))));add(qb,'py',qpy);
  const rby=Math.round(ry*rf(.55,.75)),qry=Math.round(ry*rf(0,.14));add(rb,'ra',rby>0?Math.max(6,Math.round(rby/rf(3.8,5.6))):ri(3,8));add(rb,'ry',rby);add(qb,'ra',ri(1,6));add(qb,'ry',qry);
  const rec=(x,f0,f1)=>{const y=Math.round(py*rf(f0,f1));if(y>0){add(x,'cy',y);add(x,'rc',Math.max(1,Math.round(y/rf(10,15))))}};rec(w1,.25,.4);rec(w2,.12,.22);rec(te,.07,.15);
  const td=Math.max(0,Math.round((pts-(pts>=10?ri(0,2)*3:0))/7)),ps=(py+1)/(py+ry+2);
  for(let i=0;i<td;i++){if(R()>f)continue;if(R()<ps){add(qb,'pt',1);const r=R();add(r<.38?w1:r<.55?w2:r<.67?te:r<.72?rb:null,'ct',1)}else{const r=R();add(r<.62?rb:r<.74?qb:null,'rt',1)}}
  for(let i=0;i<(to|0);i++)if(R()<.6)add(qb,'pi',1);
  for(let i=0;i<(fto|0);i++){const r=R();if(r<.6){const x=R();add(x<.36?cb:x<.6?sf:x<.74?lb:null,'di',1)}else{const x=R();add(x<.3?d1:x<.45?lb:x<.55?d2:null,'ff',1)}}
  const sk=Math.round(rf(0,3.3)+(T(id).def-72)/16);for(let i=0;i<sk;i++){const x=R();add(x<.27?d1:x<.46?d2:x<.62?lb:x<.67?sf:null,'sk',1)}
  emit('starGame',id,G)}
// Box score made up from a final score (old games without one, at upgrade time).
function synthCredit(id,pts,opp,oppPts){const t=T(id),o=T(opp)||t;const tot=Math.max(150,Math.round(210+pts*5+(t.off-o.def)*3+rf(-60,60))),pp=rf(.45,.65);
  creditStars(id,pts,Math.round(tot*pp),Math.round(tot*(1-pp)),R()<.5?ri(0,2):ri(1,3),R()<.5?ri(0,2):ri(1,3),oppPts)}
on('quickGame',(gm,g)=>{if(!S.aw||!g||!g.bx)return;for(const id of [gm.h,gm.a]){const op=oth(gm,id),b=g.bx[id]||{},ob=g.bx[op]||{};creditStars(id,g.s[id],b.py,b.ry,b.to,ob.to,g.s[op])}});
on('userGameDone',(gm,g)=>{if(!S.aw||!g||!g.bx)return;const op=oth(gm,S.u),b=g.bx[op]||{},ub=g.bx[S.u]||{};creditStars(op,g.s[op],b.py,b.ry,b.to,ub.to,g.s[S.u])});

/* ----- candidates & scoring ----- */
const sv=(s,k)=>(s&&s[k])||0;
function apts(c){const s=c.s;switch(c.p){
  case'QB':return sv(s,'py')/22+sv(s,'pt')*5-sv(s,'pi')*4+sv(s,'ry')/12+sv(s,'rt')*5;
  case'RB':return sv(s,'ry')/10+sv(s,'rt')*6+sv(s,'cy')/12+sv(s,'ct')*4;
  case'WR':case'TE':return sv(s,'cy')/9+sv(s,'ct')*6;
  case'DL':case'LB':case'CB':case'S':return sv(s,'sk')*9+sv(s,'di')*11+sv(s,'ff')*6;
  default:return 0}}
function posScore(c){if(c.p==='OL')return (c.o-60)*3+c.w*3;if(c.p==='K'||c.p==='P')return (c.o-60)*2+c.w*2;return apts(c)+(c.o-70)*1.5+c.w*2}
const topScore=c=>c.p==='OL'||c.p==='K'||c.p==='P'?-1e9:apts(c)*(DEFP.includes(c.p)?.85:1)+(c.o-70)*1.2+c.w*4;
const AWS={top:topScore,qb:c=>c.p==='QB'?posScore(c):-1e9,rb:c=>c.p==='RB'?posScore(c):-1e9,wr:c=>c.p==='WR'||c.p==='TE'?posScore(c)+(c.p==='TE'?8:0):-1e9,
  def:c=>DEFP.includes(c.p)?apts(c)+(c.o-70)*2+c.w*2:-1e9,line:c=>c.p==='OL'?(c.o-60)*3+c.w*3:c.p==='DL'?(c.o-60)*3+c.w*2+sv(c.s,'sk')*5:-1e9,
  fr:c=>c.y===1&&c.p!=='K'&&c.p!=='P'?posScore(c):-1e9};
function awCands(rc){rc=rc||recs();const out=[],W=id=>rc[id]?rc[id].w:0,st=(S.aw&&S.aw.st)||{};
  for(const id in st){const tid=+id;if(tid===S.u||!S.T[tid])continue;st[id].forEach((x,j)=>out.push({k:'t'+tid+':'+j,n:x.n,p:x.p,o:x.o,y:x.y,t:tid,s:x.s,w:W(tid),u:0}))}
  const r=rc[S.u]||{w:0,l:0},tg=r.w+r.l;
  for(const p of S.ros||[]){if(p.p==='P')continue;const c={k:'u'+p.i,i:p.i,n:p.f+' '+p.l,p:p.p,o:p.o,y:p.y,t:S.u,s:p.s||{},w:r.w,u:1};
    if(tg&&!((p.gs||0)*2>=tg||((p.gp||0)*2>=tg&&apts(c)>0)))continue;if(!tg&&!starters(p.p).includes(p))continue;out.push(c)}
  return out}
function statLine(c){const s=c.s||{},n=v=>(v||0).toLocaleString();
  switch(c.p){case'QB':return `${n(s.py)} pass yds · ${s.pt||0} TD · ${s.pi||0} INT`;case'RB':return `${n(s.ry)} rush yds · ${s.rt||0} TD`;
    case'WR':case'TE':return `${s.rc||0} rec · ${n(s.cy)} yds · ${s.ct||0} TD`;
    case'DL':case'LB':case'CB':case'S':return (s.sk||s.di||s.ff)?`${s.sk||0} sacks · ${s.di||0} INT · ${s.ff||0} FF`:`${c.o} OVR`;
    default:return `${c.o} OVR · ${c.w} wins`}}
const snap=c=>{const o={n:c.n,p:c.p,y:c.y,t:c.t,u:c.u?1:0,ln:statLine(c),k:c.k};if(c.u)o.i=c.i;return o};
function coachCands(rc){return S.T.map(t=>{const r=rc[t.id],ex=cl(6+(t.pr-62)/6,2.5,11.5),rk=S.rk[t.id]||99;
    return{n:coachName(t.id),p:'HC',t:t.id,u:t.id===S.u?1:0,ln:`${r.w}-${r.l}${rk<=25?' · #'+rk:''}${(S.cch||[]).includes(t.id)?' · conf champs':''}`,v:(r.w-ex)*3+r.w*.8+(rk<=25?(26-rk)*.4:0)+((S.cch||[]).includes(t.id)?4:0)}})
  .sort((a,b)=>b.v-a.v).slice(0,3).map(({v,...x})=>x)}
const ranked=(C,f,n)=>C.map(c=>({c,v:f(c)})).filter(x=>x.v>-1e8).sort((a,b)=>b.v-a.v).slice(0,n).map(x=>x.c);

/* ----- award watch ----- */
function awWatch(){if(!S.aw)return;const C=ranked(awCands(),topScore,12),pv=S.aw.pv||{},had=Object.keys(pv).length>0,nv={};C.forEach((c,i)=>nv[c.k]=i+1);
  S.aw.wl=C.slice(0,5).map((c,i)=>({...snap(c),r:i+1,mv:!had?0:pv[c.k]?pv[c.k]-(i+1):99}));S.aw.pv=nv;S.aw.wy=S.yr}

/* ----- awards night (computed after title week, revealed when the postseason starts) ----- */
function honor(id,t){const p=(S.ros||[]).find(x=>x.i===id);if(!p)return;p.hon??=[];if(!p.hon.some(h=>h.y===S.yr&&h.t===t))p.hon.push({y:S.yr,t})}
const honorsOf=p=>(p&&p.hon)||[];
function histEntry(){let h=S.aw.h.find(x=>x.y===S.yr);if(!h){h={y:S.yr};S.aw.h.unshift(h);S.aw.h.sort((a,b)=>b.y-a.y);if(S.aw.h.length>30)S.aw.h.length=30}return h}
function giveAwards(){if(!S.aw||(S.aw.res&&S.aw.res.y===S.yr))return S.aw&&S.aw.res;const rc=recs(),C=awCands(rc),L=[];
  const dw=new Set();for(const a of AWD){const f=a.k==='coy'?coachCands(rc):ranked(a.k==='line'?C.filter(c=>!dw.has(c.k)):C,AWS[a.k],3).map(snap);if(a.k==='def'&&f[0])dw.add(f[0].k);L.push({k:a.k,f})}
  S.aw.res={y:S.yr,l:L,seen:0};histEntry().aw=L.map(x=>({k:x.k,w:x.f[0]}));
  let bz=0;const top=L[0].f[0];if(top)news(`${esc(top.n)} of ${tn(top.t)} wins the ${S.yr} ${awardName('top')}.`);
  for(const x of L){const w=x.f[0];if(!w||!w.u)continue;const nm=awardName(x.k);bz+=x.k==='top'?4:1.5;
    if(typeof addXP==='function')addXP(x.k==='top'?150:x.k==='coy'?90:60,nm);if(w.i!=null)honor(w.i,nm);if(x.k!=='top')news(`${esc(w.n)} wins the ${esc(nm)}.`)}
  if(bz)S.aw.bz={y:S.yr,v:Math.min(6,bz)};return S.aw.res}
const awardsDue=()=>!!(S&&S.aw&&S.aw.res&&S.aw.res.y===S.yr&&!S.aw.res.seen&&isPost());
const bracketDue=()=>!!(S&&S.aw&&S.ph==='p1'&&S.seed&&S.seed.length===12&&S.aw.br!==S.yr);

/* ----- all-league and all-conference teams (after the title game) ----- */
function pickTeam(C){const out=[];for(const p in ALS)for(const c of ranked(C.filter(c=>c.p===p),posScore,ALS[p]))out.push(snap(c));return out}
function pickAllLeague(){if(!S.aw)return;const h=histEntry();if(h.al)return h;const rc=recs(),C=awCands(rc),cf=T(S.u).cf;
  h.al=pickTeam(C);h.ac={cf,l:pickTeam(C.filter(c=>T(c.t).cf===cf))};
  const mine=h.al.filter(x=>x.u),mc=h.ac.l.filter(x=>x.u);for(const x of mine)if(x.i!=null)honor(x.i,'All-League');for(const x of mc)if(x.i!=null)honor(x.i,'All-Conference');
  if(mine.length&&typeof addXP==='function')addXP(Math.min(60,mine.length*12),'All-League selections');
  if(mine.length)news(`${mine.length} ${tn(S.u)} player${mine.length>1?'s':''} named to the All-League team.`);
  if(mine.length&&S.aw.bz&&S.aw.bz.y===S.yr)S.aw.bz.v=Math.min(6,S.aw.bz.v+.5);else if(mine.length)S.aw.bz={y:S.yr,v:Math.min(2,mine.length*.5)};
  return h}
// a small brand bump for award winners while that class is being recruited (this bowl season and next year)
(gradeMods.brand||(gradeMods.brand=[])).push(id=>S&&S.aw&&S.aw.bz&&id===S.u&&S.yr<=S.aw.bz.y+1?S.aw.bz.v:0);

/* ----- rivalry series ----- */
const rvKey=(a,b)=>a<b?a+'_'+b:b+'_'+a;
function rivalryRec(a,b){return S&&S.rv?S.rv[rvKey(a,b)]||null:null}
function rvAdd(r,y,w,ws,ls){if(w===r.a)r.wa++;else r.wb++;r.m.unshift({y,w,ws,ls});if(r.m.length>10)r.m.length=10}
function rvNew(a,b){const x=Math.min(a,b),y=Math.max(a,b);return{a:x,b:y,wa:0,wb:0,m:[]}}
function rvSeed(a,b,yr){const r=rvNew(a,b),pa=cl(.5+(T(r.a).pr-T(r.b).pr)/50,.2,.8);
  for(let y=yr-20;y<yr;y++){const w=R()<pa?r.a:r.b,ws=ri(14,45),ls=Math.max(0,ws-ri(1,24));rvAdd(r,y,w,ws,ls===ws?ws-1:ls)}return r}
function rvRecord(g){if(g.hs==null||g.rvr||!S.T[g.h]||T(g.h).riv!==g.a)return;g.rvr=1;const k=rvKey(g.h,g.a),r=S.rv[k]||(S.rv[k]=rvNew(g.h,g.a));rvAdd(r,S.yr,winner(g),Math.max(g.hs,g.as),Math.min(g.hs,g.as))}
function rvStreak(r){if(!r||!r.m.length)return{id:null,n:0};const id=r.m[0].w;let n=0;for(const m of r.m){if(m.w!==id)break;n++}return{id,n}}
const rvHolder=r=>r&&r.m.length?r.m[0].w:null;
function rivalryLine(a,b){const r=rivalryRec(a,b);if(!r)return '';const me=a===r.a?r.wa:r.wb,them=a===r.a?r.wb:r.wa,s=rvStreak(r);
  const st=s.n?(s.id===a?'won':'lost')+(s.n>1?' last '+s.n:' last meeting'):'';return `Series ${me}-${them}${st?' · '+st:''}`}

/* ----- hooks ----- */
on('newSeason',()=>{if(!S.aw)return;const st=S.aw.st;
  for(const t of S.T){const id=t.id;if(id===S.u){delete st[id];continue}
    if(!st[id]){st[id]=genStars(id);continue}
    st[id]=st[id].map(x=>x.y>=4||(x.y===3&&x.o>=86&&R()<.4)?newStar(t,x.p,R()<.35?1:ri(2,3)):{...x,y:x.y+1,o:cl(x.o+ri(0,4),50,99),s:{}})}
  S.aw.pv={};S.aw.wl=[];awWatch()});
on('roundDone',ph=>{if(!S.aw)return;for(const g of roundGames())rvRecord(g);
  if(ph==='reg'||ph==='ccg')awWatch();if(ph==='ccg')giveAwards();
  if(ph==='p4'||ph==='po3'){if(!S.aw.res||S.aw.res.y!==S.yr)giveAwards();pickAllLeague()}});
on('endSeason',o=>{const h=S.aw&&S.aw.h.find(x=>x.y===S.yr);if(h&&h.al)o.al=1;if(S.aw&&S.aw.res&&S.aw.res.y===S.yr)S.aw.res.seen=1});
onUpgrade(s=>{s.aw??={};const A=s.aw;A.st??={};A.h??=[];A.pv??={};A.wl??=[];A.res??=null;A.br??=null;A.bz??=null;s.rv??={};
  if(!s.T)return;const live=!!(s.sch&&s.sch.length);   // a brand-new dynasty gets its stars from newSeason
  const fresh=[];if(live)for(const t of s.T)if(t.id!==s.u&&!A.st[t.id]){A.st[t.id]=genStars(t.id);fresh.push(t.id)}
  if(fresh.length){const F=new Set(fresh);for(const g of allGames())if(g.hs!=null){if(F.has(g.h))synthCredit(g.h,g.hs,g.a,g.as);if(F.has(g.a))synthCredit(g.a,g.as,g.h,g.hs)}}
  for(const t of s.T)if(t.riv!=null&&t.id<t.riv&&s.T[t.riv]&&!s.rv[rvKey(t.id,t.riv)])s.rv[rvKey(t.id,t.riv)]=rvSeed(t.id,t.riv,s.yr);
  if(!live)return;for(const g of allGames())rvRecord(g);
  if(!A.wl.length&&s.ph!=='off'&&!isPost())awWatch();
  if(s.ph!=='p1'&&A.br!==s.yr&&isPost())A.br=s.yr;
  if(isPost()&&s.ph!=='off'&&(!A.res||A.res.y!==s.yr))giveAwards()});
