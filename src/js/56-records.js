/* ---------- record book and milestones (backlog #9) ----------
   State, created by the upgrade at the bottom (safe on v1 saves at any phase):
     S.rb.bk[tid]  a school's book {g,s,c}: single-game, single-season and career marks, seeded with made-up history
                   for every school the user has coached. S.rb.lg is the same book for the whole league.
                   A mark is {v,n,t,y,id?,d?,h?}: value, holder name, school id, year, holder key, opponent id, h=seeded.
     S.rb.log      newest-first list of records broken and milestones reached [{w,y,wl,lv,sc,k,v,n,t,o,d,tx}] (60 kept)
     S.rb.cs       current winning streak per school id; S.rb.cw[tid] the user's wins as head coach at that school
     S.rb.ms       coach milestones reached {key:year}; S.rb.pm player milestones reached {key:1}
   Season and career marks follow their holder live: a player who already holds the mark this season extends it
   silently; passing someone else's mark is the moment that gets a banner. The old S.rec stays for reading. */
const RBK={py:{n:'Passing yards',u:'passing yards',L:[550,5050,17500]},pt:{n:'Passing TDs',u:'touchdown passes',L:[7,47,140]},
  ry:{n:'Rushing yards',u:'rushing yards',L:[300,2000,6200]},rt:{n:'Rushing TDs',u:'rushing touchdowns',L:[5,24,70]},
  cy:{n:'Receiving yards',u:'receiving yards',L:[265,1680,5300]},ct:{n:'Receiving TDs',u:'touchdown catches',L:[4,21,55]},
  rc:{n:'Receptions',u:'catches',L:[16,135,420]},sk:{n:'Sacks',u:'sacks',L:[5,20,52]},di:{n:'Interceptions',u:'interceptions',L:[3,13,30]}};
const RBT={pts:{n:'Points in a game',u:'points',sc:'g',L:70},w:{n:'Wins in a season',u:'wins',sc:'s',L:16},pf:{n:'Points in a season',u:'points',sc:'s',L:660},
  stk:{n:'Longest winning streak',u:'straight wins',sc:'c',L:30},cw:{n:'Wins by a head coach',u:'wins',sc:'c',L:330}};
const RBSC=['g','s','c'],RBSN={g:'single-game',s:'single-season',c:'career'};
const rbF=v=>(+v||0).toLocaleString();
function rbRng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Seeded history: believable marks a little above what a good season produces, scaled by the school's prestige.
function rbSeedBook(tid,lg){const r=rbRng((lg?9001:tid*131+7)+(S.T.length*17)),t=lg?null:T(tid),pr=t?t.pr:90,f=lg?1:.74+.18*cl((pr-55)/35,0,1),
  y0=S.yr-1,yr=()=>Math.round(1968+r()*(y0-1968-1)),nm=()=>FN[Math.floor(r()*FN.length)]+' '+LN[Math.floor(r()*LN.length)],
  who=()=>lg?S.T[Math.floor(r()*S.T.length)].id:tid,B={g:{},s:{},c:{}};
  for(const k in RBK)RBK[k].L.forEach((L,i)=>{const sc=RBSC[i],v=Math.max(1,Math.round(L*f*(lg?.975+r()*.05:.96+r()*.08)));B[sc][k]={v,n:nm(),t:who(),y:yr(),h:1}});
  const ts=lg?1:f;B.g.pts={v:Math.round(RBT.pts.L*(lg?1:.8+.1*f)),n:'',t:who(),y:yr(),h:1};
  B.s.w={v:lg?16:cl(Math.round(10+(pr-55)/35*4),10,14),n:'',t:who(),y:yr(),h:1};B.s.pf={v:Math.round(RBT.pf.L*ts),n:'',t:who(),y:yr(),h:1};
  B.c.stk={v:lg?30:cl(Math.round(8+(pr-55)/35*7+r()*2),7,17),n:'',t:who(),y:yr(),h:1};
  const cy=yr();B.c.cw={v:lg?RBT.cw.L:cl(Math.round(55+(pr-55)/35*130+r()*20),45,210),n:'Coach '+LN[Math.floor(r()*LN.length)],t:who(),y:Math.min(cy,y0-6),h:1};
  return B}
const rbBook=tid=>{const R=S.rb;return R.bk[tid]||(R.bk[tid]=rbSeedBook(tid,0))};
const rbQuiet={on:0};
const rbHolder=x=>x.n?esc(x.n)+(x.t!=null&&S.T[x.t]?' · '+esc(T(x.t).ab):''):(x.t!=null&&S.T[x.t]?tn(x.t):'');
// Banner text for a broken record. Several phrasings, picked by the record so the same week never reads the same.
function rbText(e){const K=RBK[e.k]||RBT[e.k],sch=e.lv==='l'?'league':(S.T[e.bt??e.t]?esc(T(e.bt??e.t).n):'school'),sc=RBSN[e.sc],o=e.o,
  old=o?` (old mark ${rbF(o.v)}${o.n?', '+esc(o.n):''}${o.y?', '+o.y:''})`:'',vs=e.d!=null&&S.T[e.d]?' against '+tn(e.d):'',who=e.n?esc(e.n)+(e.t!=null&&e.t!==S.u&&S.T[e.t]?' of '+tn(e.t):''):tn(e.t);
  if(RBT[e.k]){if(e.k==='pts')return `${tn(e.t)} put up ${e.v} points${vs}, the most in a game in ${e.lv==='l'?'league':sch} history${old}.`;
    if(e.k==='w')return `${tn(e.t)} win game number ${e.v}, a new ${e.lv==='l'?'league':sch} record for one season${old}.`;
    if(e.k==='pf')return `${tn(e.t)} reach ${rbF(e.v)} points on the season, a new ${e.lv==='l'?'league':sch} high${old}.`;
    if(e.k==='stk')return `${tn(e.t)} make it ${e.v} wins in a row, the longest streak in ${e.lv==='l'?'league':sch} history${old}.`;
    return `${who} picks up win ${e.v} at ${sch}, the most by any head coach there${old}.`}
  const v=rbF(e.v)+' '+K.u,i=(e.v+e.k.length+(e.y||0))%3;
  if(e.sc==='g')return [`${who} piles up ${v}${vs}, a ${sch} single-game record${old}.`,`Record day: ${who} goes for ${v}${vs}. Nobody in ${e.lv==='l'?'the league':sch+' history'} had done more in one game${old}.`,`${who} rewrites the ${sch} book with ${v}${vs}${old}.`][i];
  if(e.sc==='s')return [`${who} passes the ${sch} single-season mark with ${v} and counting${old}.`,`${who} now owns the ${sch} season record: ${v}${old}.`,`New ${sch} season record: ${who}, ${v}${old}.`][i];
  return [`${who} becomes the ${sch} career leader in ${K.u} with ${rbF(e.v)}${old}.`,`${who} climbs to the top of the ${sch} career list: ${v}${old}.`,`The ${sch} career mark for ${K.u} falls to ${who}, now at ${rbF(e.v)}${old}.`][i]}
function rbEv(e){if(rbQuiet.on)return;const R=S.rb;e.w=S.wkey;e.y=S.yr;e.wl=typeof roundName==='function'?roundName():'';e.tx=e.tx||rbText(e);
  R.log.unshift(e);if(R.log.length>60)R.log.length=60;if(e.lv!=='p'||e.big)news((e.lv==='l'?'League record: ':e.lv==='m'?'Milestone: ':e.lv==='p'?'':'School record: ')+e.tx)}
// Compare one value with a mark. id = holder key; season marks carry the year, career marks follow the holder.
function rbChk(B,sc,k,v,who,lv,bt){if(!(v>0))return;const x=B[sc][k];if(x&&v<=x.v)return;
  const same=x&&x.id&&x.id===who.id&&(sc!=='s'||x.y===S.yr);B[sc][k]={v,n:who.n||'',t:who.t,y:S.yr,id:who.id,...(who.d!=null?{d:who.d}:{})};
  const ak=lv+sc+k+(bt??'')+':'+S.yr,R=S.rb;if(sc!=='g'&&!rbQuiet.on){if(R.an[ak])return;R.an[ak]=1}
  if(!same&&!(x&&x.v===0))rbEv({lv,sc,k,v,n:who.n||'',t:who.t,d:who.d,bt,o:x?{v:x.v,n:x.n||(x.t!=null&&S.T[x.t]?T(x.t).n:''),y:x.y}:null})}
const rbLeg=()=>S.rb.lg;
// player stats: user players count for their school book and the league; CPU stars for the league
function rbPlayer(sc,s,who,user){const ub=user?rbBook(S.u):null;for(const k in RBK){const v=s[k]||0;if(!v)continue;if(ub)rbChk(ub,sc,k,v,who,'s',S.u);rbChk(rbLeg(),sc,k,v,who,'l')}}
const rbCar=p=>{const o={};for(const k in RBK)o[k]=((p.c&&p.c[k])||0)+((p.s&&p.s[k])||0);return o};
const rbStarCar=x=>{const o={};for(const k in RBK)o[k]=((x.cr&&x.cr[k])||0)+((x.s&&x.s[k])||0);return o};
function rbStarWho(tid,x,d){return{n:x.n,t:tid,id:'t'+tid+':'+x.n+':'+x.p,d}}
function rbUserWho(p,d){return{n:p.f+' '+p.l,t:S.u,id:'u'+p.i,d}}
/* ----- milestones ----- */
const RBMW=[1,25,50,75,100,150,200,250,300,400];
function rbMs(k,tx){const R=S.rb;if(R.ms[k])return;R.ms[k]=S.yr;rbEv({lv:'m',k,tx,t:S.u})}
function rbCoachWins(){const rc=recs(),r=rc[S.u]||{w:0};return (S.coach.w||0)+(S.ph==='off'?0:r.w)}
function rbCoachMs(){const c=S.coach,n=rbCoachWins(),cn=esc(c.n);for(const w of RBMW)if(n>=w&&!S.rb.ms['w'+w])rbMs('w'+w,w===1?`${cn} earns his first win as a head coach.`:`${cn} reaches ${w} career wins.`)}
const PMS=[['ry',1000,'a 1,000-yard rushing season'],['cy',1000,'a 1,000-yard receiving season'],['py',3000,'3,000 passing yards'],['py',4000,'4,000 passing yards'],['pt',30,'30 touchdown passes'],['sk',10,'double-digit sacks'],['di',6,'six interceptions']];
const PMC=[['py',10000,'10,000 career passing yards'],['ry',4000,'4,000 career rushing yards'],['cy',3000,'3,000 career receiving yards'],['sk',30,'30 career sacks']];
function rbPlayerMs(){const R=S.rb;for(const p of S.ros){const s=p.s||{},nm=esc(p.f+' '+p.l);
  for(const [k,v,l] of PMS)if((s[k]||0)>=v){const key='u'+p.i+':'+k+v+':'+S.yr;if(!R.pm[key]){R.pm[key]=1;rbEv({lv:'p',k,tx:`${p.p} ${nm} reaches ${l}.`,t:S.u})}}
  const c=rbCar(p);for(const [k,v,l] of PMC)if(c[k]>=v){const key='u'+p.i+':c'+k+v;if(!R.pm[key]){R.pm[key]=1;rbEv({lv:'p',big:1,k,tx:`${p.p} ${nm} goes over ${l}.`,t:S.u})}}}}
/* ----- hooks ----- */
on('quickGame',(gm,g)=>{if(!S.rb||!g)return;try{rbStarGame(gm,g)}catch(e){}});
function rbStarGame(gm,g){for(const id of [gm.h,gm.a]){if(id===S.u)continue;const L=S.aw&&S.aw.st&&S.aw.st[id],P=RBSNAP[id];if(!L||!P||P.length!==L.length)continue;
  L.forEach((x,j)=>{const d={};let any=0;for(const k in RBK){const v=(x.s[k]||0)-(P[j][k]||0);if(v>0){d[k]=v;any=1}}if(any)for(const k in d)rbChk(rbLeg(),'g',k,d[k],rbStarWho(id,x,oth(gm,id)),'l')})}
  RBSNAP[gm.h]=RBSNAP[gm.a]=null}
on('userGameDone',(gm,g,won)=>{if(!S.rb||!g)return;try{const op=oth(gm,S.u),ub=rbBook(S.u);
  for(const id in g.ps||{}){const p=S.ros.find(x=>x.i==id);if(!p)continue;const s=g.ps[id];for(const k in RBK){const v=s[k]||0;if(v>0){rbChk(ub,'g',k,v,rbUserWho(p,op),'s',S.u);rbChk(rbLeg(),'g',k,v,rbUserWho(p,op),'l')}}}
  rbStarGame(gm,g);
  if(won){S.rb.cw[S.u]=(S.rb.cw[S.u]||0)+1;rbChk(ub,'c','cw',S.rb.cw[S.u],{n:S.coach.n,t:S.u,id:'coach'},'s',S.u);
    const rk=S.rk[op]||99,cn=esc(S.coach.n);if(rk<=25)rbMs('rk',`${cn} beats a ranked team for the first time: #${rk} ${tn(op)}.`);if(rk<=10)rbMs('t10',`A first top-10 scalp for ${cn}: #${rk} ${tn(op)}.`);
    if(gm.rv)rbMs('rv',`${cn} wins his first rivalry game. The ${esc(T(S.u).tr||'trophy')} stays home.`);if(gm.b||(gm.n&&!gm.po))rbMs('bw',`${cn} wins his first bowl game, the ${esc(gm.n||'bowl')}.`);
    if(gm.po)rbMs('pw',`${cn} wins a playoff game for the first time.`);if(S.ph==='ccg')rbMs('cc',`${cn} wins his first conference title.`);if(S.ph==='p4'||S.ph==='po3')rbMs('nt',`${cn} is a national champion for the first time.`)}
  rbCoachMs()}catch(e){if(typeof console!=='undefined')console.error(e)}});
on('roundDone',()=>{if(!S.rb)return;try{rbRound()}catch(e){if(typeof console!=='undefined')console.error(e)}});
function rbRound(){const R=S.rb,u=S.u,ub=rbBook(u),L=rbLeg();
  for(const gm of roundGames()){if(gm.hs==null)continue;const w=winner(gm),l=loser(gm);
    for(const [id,pts,op] of [[gm.h,gm.hs,gm.a],[gm.a,gm.as,gm.h]]){const who={n:'',t:id,id:'T'+id+':'+S.yr+':'+S.wkey,d:op};rbChk(L,'g','pts',pts,who,'l');if(id===u)rbChk(ub,'g','pts',pts,who,'s',u)}
    R.cs[w]=(R.cs[w]||0)+1;R.cs[l]=0;if(R.cs[w]===1)R.ss[w]=(R.ss[w]||0)+1;const sw={n:'',t:w,id:'S'+w+':'+(R.ss[w]||0)};rbChk(L,'c','stk',R.cs[w],sw,'l');if(w===u)rbChk(ub,'c','stk',R.cs[w],sw,'s',u)}
  const rc=recs();for(const t of S.T){const r=rc[t.id],who={n:'',t:t.id,id:'Y'+t.id};rbChk(L,'s','w',r.w,who,'l');rbChk(L,'s','pf',r.pf,who,'l');if(t.id===u){rbChk(ub,'s','w',r.w,who,'s',u);rbChk(ub,'s','pf',r.pf,who,'s',u)}}
  for(const p of S.ros){const who=rbUserWho(p);rbPlayer('s',p.s||{},who,1);rbPlayer('c',rbCar(p),who,1)}
  const st=(S.aw&&S.aw.st)||{};for(const id in st){if(+id===u)continue;for(const x of st[id]){const who=rbStarWho(+id,x);rbPlayer('s',x.s||{},who,0);rbPlayer('c',rbStarCar(x),who,0)}}
  rbPlayerMs();rbCoachMs();
  if(S.ph==='reg'&&S.wk>=S.sch.length-1){const r=rc[u];if(r.w>=10)rbMs('u10',`${esc(S.coach.n)} wins ten games in a season for the first time.`);if(r.l===0&&r.w>=11)rbMs('unb',`${tn(u)} finish the regular season unbeaten.`)}}
// season's end: CPU stars bank their season into a career total (55-awards copies it forward with the star)
on('preEndSeason',()=>{if(!S.rb||!S.aw)return;try{rbRound0();for(const id in S.aw.st)for(const x of S.aw.st[id]){const c=x.cr||(x.cr={});for(const k in RBK)if(x.s&&x.s[k])c[k]=(c[k]||0)+x.s[k]}}catch(e){}});
function rbRound0(){for(const p of S.ros){const who=rbUserWho(p);rbPlayer('s',p.s||{},who,1);rbPlayer('c',rbCar(p),who,1)}}
on('newSeason',()=>{if(!S.rb)return;const R=S.rb;rbBook(S.u);R.an={};for(const k in R.pm)if(/:\d{4}$/.test(k)&&!k.endsWith(':'+S.yr))delete R.pm[k]});
// live game: a toast the moment one of your players passes a school single-game mark
on('play',g=>{if(!S||!S.rb||g.quiet||!hasU(g)||typeof document==='undefined'||typeof toast!=='function')return;try{const B=rbBook(S.u).g;g.rbT=g.rbT||[];
  for(const id in g.ps){const s=g.ps[id];for(const k in RBK){const x=B[k];if(!x||!(s[k]>x.v))continue;const key=id+k;if(g.rbT.includes(key))continue;const p=S.ros.find(q=>q.i==id);if(!p)continue;g.rbT.push(key);
    toast(`School record! ${p.f} ${p.l}: ${rbF(s[k])} ${RBK[k].u}, past ${x.n||'the old mark'} (${rbF(x.v)})`)}}}catch(e){}});
/* ----- this week's lines, for the weekly recap and the sim-ahead recap ----- */
const rbSince=w0=>S.rb?S.rb.log.filter(e=>e.w>=w0):[];
function rbWeek(){if(!S.rb)return[];const w=S.wkey-1;return S.rb.log.filter(e=>e.w===w&&(e.lv==='l'||e.t===S.u||e.bt===S.u||e.lv==='m'||e.lv==='p'))}
/* ----- upgrade: a fresh book seeded with history, then filled from what the save already knows ----- */
function rbParse(ln){const o={},n=s=>+String(s).replace(/,/g,'');let m;
  if((m=/([\d,]+) pass yds · (\d+) TD · (\d+) INT/.exec(ln))){o.py=n(m[1]);o.pt=n(m[2])}
  if((m=/([\d,]+) rush yds · (\d+) TD/.exec(ln))){o.ry=n(m[1]);o.rt=n(m[2])}
  if((m=/(\d+) rec · ([\d,]+) yds · (\d+) TD/.exec(ln))){o.rc=n(m[1]);o.cy=n(m[2]);o.ct=n(m[3])}
  if((m=/(\d+) sacks · (\d+) INT/.exec(ln))){o.sk=n(m[1]);o.di=n(m[2])}return o}
function rbFill(s){const R=s.rb,u=s.u;rbQuiet.on=1;try{
  // the old single-season book (S.rec) and the season-by-season list
  for(const tid in s.rec||{}){const B=rbBook(+tid),o=s.rec[tid];for(const k of ['py','pt','ry','cy','sk'])if(o[k]&&o[k].v>((B.s[k]||{}).v||0))B.s[k]={v:o[k].v,n:o[k].n,t:+tid,y:o[k].y};
    if(o.w&&o.w.v>((B.s.w||{}).v||0))B.s.w={v:o.w.v,n:'',t:+tid,y:o.w.y}}
  for(const h of s.hist||[]){if(h.id==null||!s.T[h.id])continue;const B=rbBook(h.id);if(h.w>((B.s.w||{}).v||0))B.s.w={v:h.w,n:'',t:h.id,y:h.y};R.cw[h.id]=(R.cw[h.id]||0)+h.w}
  // award winners and All-League lines carry season stat lines: the best of them go in the league book
  for(const h of (s.aw&&s.aw.h)||[]){const L=[...(h.aw||[]).map(a=>a.w).filter(Boolean),...(h.al||[])];for(const x of L){if(!x.ln||x.p==='HC')continue;const st=rbParse(x.ln);
    for(const k in st){const B=R.lg.s,c=B[k];if(st[k]>(c?c.v:0))B[k]={v:st[k],n:x.n,t:x.t,y:h.y}}}}
  if(s.sch&&s.sch.length){rbBook(u);const rc=recs();R.cw[u]=Math.max(R.cw[u]||0,0)+(s.hist&&s.hist.some(h=>h.y===s.yr)?0:(rc[u]||{w:0}).w);rbRound0()}
  const c=s.coach||{},w=(c.w||0)+(s.ph==='off'?0:((recs()[u]||{}).w||0));for(const x of RBMW)if(w>=x)R.ms['w'+x]=R.ms['w'+x]||s.yr;
  if(c.rw)R.ms.rv=R.ms.rv||s.yr;if(c.bw)R.ms.bw=R.ms.bw||s.yr;if(c.cc)R.ms.cc=R.ms.cc||s.yr;if(c.nt)R.ms.nt=R.ms.nt||s.yr;if((s.hist||[]).some(h=>h.w>=10))R.ms.u10=R.ms.u10||s.yr;
  for(const p of s.ros||[]){const sp=p.s||{};for(const [k,v] of PMS)if((sp[k]||0)>=v)R.pm['u'+p.i+':'+k+v+':'+s.yr]=1;const cc=rbCar(p);for(const [k,v] of PMC)if(cc[k]>=v)R.pm['u'+p.i+':c'+k+v]=1}
}finally{rbQuiet.on=0}}
onUpgrade(s=>{if(!s.T)return;if(s.rb&&s.rb.lg){s.rb.an??={};return}const S0=S;S=s;try{s.rb={v:1,bk:{},lg:rbSeedBook(0,1),log:[],cs:{},ss:{},cw:{},ms:{},pm:{},an:{}};rbBook(s.u);rbFill(s)}finally{S=S0}});

/* ----- Records screen (History) ----- */
function rbView(){const lg=UI.rbL==='l',sc=UI.rbS||'g',u=S.u,B=lg?S.rb.lg:rbBook(u);
  const keys=[...Object.keys(RBK),...Object.keys(RBT).filter(k=>RBT[k].sc===sc)].filter(k=>B[sc][k]);
  const row=k=>{const x=B[sc][k],K=RBK[k]||RBT[k],nw=!x.h,cur=x.y===S.yr&&nw;return `<div class="rb-r ${x.t===u&&nw?'me':''}"><div class="grow"><div class="rb-k">${esc(K.n)}</div><div class="rb-h">${x.t!=null&&S.T[x.t]?badge(x.t,18):''}<span>${rbHolder(x)||'—'}${x.y?' · '+x.y:''}${x.d!=null&&S.T[x.d]&&sc==='g'?' · vs '+esc(T(x.d).ab):''}</span></div></div>${cur?'<span class="tag y">'+S.yr+'</span>':''}<b class="rb-v">${rbF(x.v)}</b></div>`};
  const ms=Object.entries(S.rb.ms).sort((a,b)=>b[1]-a[1]),recent=S.rb.log.filter(e=>lg?e.lv==='l':e.lv!=='l').slice(0,12);
  const chip=(a,v,on,l)=>`<button class="${on?'on':''}" data-a="${a}" data-v="${v}">${l}</button>`;
  return `<div class="shade rb-shade" data-a="rbx"></div><div class="psheet rb-sheet" role="dialog" aria-label="Record book"><div class="grab"></div><div class="lab">Record book</div><h2 style="margin-top:6px">${lg?'League records':esc(T(u).n)+' records'}</h2>
  <div class="seg rb-seg">${chip('rbl','s',!lg,esc(T(u).ab))}${chip('rbl','l',lg,'League')}</div><div class="seg rb-seg">${chip('rbs','g',sc==='g','Game')}${chip('rbs','s',sc==='s','Season')}${chip('rbs','c',sc==='c','Career')}</div>
  <div class="rb-list">${keys.map(row).join('')}</div><p class="mu sm rb-note">Marks without a year from your dynasty were set before your time. Gold years were set this season.</p>
  ${recent.length?`<div class="lab aw-sl">Recently broken</div><div class="rb-log">${recent.map(e=>`<div class="rb-e ${e.lv}"><b>${e.y}</b><span>${e.tx}</span></div>`).join('')}</div>`:''}
  ${!lg?`<div class="lab aw-sl">Coach milestones</div>${ms.length?`<div class="rb-ms">${ms.map(([k,y])=>`<span class="tag ${/^(nt|cc|unb)$/.test(k)?'y':''}">${y} · ${esc(rbMsName(k))}</span>`).join('')}</div>`:'<p class="mu sm">First win, first ranked win, first bowl: they all land here.</p>'}`:''}
  <button class="btn wide" style="margin-top:12px" data-a="rbx">Close</button></div>`}
const rbMsName=k=>({rk:'First ranked win',t10:'First top-10 win',rv:'First rivalry win',bw:'First bowl win',pw:'First playoff win',cc:'First conference title',nt:'First national title',u10:'First 10-win season',unb:'Unbeaten regular season'})[k]||(k[0]==='w'?(k==='w1'?'First win':k.slice(1)+' wins'):k);
function rbHistCard(){if(!S.rb)return '';const B=rbBook(S.u),mine=Object.values(B.s).concat(Object.values(B.g),Object.values(B.c)).filter(x=>!x.h).length;
  return `<button class="card rb-card" data-a="rbo"><span class="ti2">${ico('legacy',20)}</span><div class="grow"><div class="t">Record book</div><div class="mu sm">${esc(T(S.u).ab)} and league marks · game, season, career${mine?' · '+mine+' set in your dynasty':''}</div></div>${ico('chev',16)}</button>`}
function rbAct(a,v){if(!S||!S.rb)return false;
  if(a==='rbo'){UI.rbOpen=1;UI.rbL=v==='l'?'l':UI.rbL||'s';render();return true}
  if(a==='rbx'){UI.rbOpen=0;render();return true}
  if(a==='rbl'){UI.rbL=v;render();return true}
  if(a==='rbs'){UI.rbS=v;render();return true}
  return false}
const RBCSS=`.rb-shade{z-index:44}.rb-sheet{z-index:45}.rb-seg{margin:10px 0 0}
.rb-list{display:flex;flex-direction:column;gap:6px;margin-top:12px}
.rb-r{display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 12px;border-radius:12px;background:var(--pn);border:1px solid var(--ln)}
.rb-r.me{background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 40%,var(--pn)),var(--pn));box-shadow:inset 3px 0 0 var(--tc2)}
.rb-k{font:800 16px/1.05 var(--d);text-transform:uppercase}.rb-h{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:13px;color:var(--mu);min-width:0}.rb-h span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rb-r>.grow{flex:1 1 auto;min-width:0}.rb-v{flex:none;margin-left:auto;font:800 22px/1 var(--d);color:var(--gold)}.rb-note{margin:8px 2px 0}
.rb-log{display:flex;flex-direction:column;gap:6px}.rb-e{display:flex;gap:10px;padding:8px 10px;border-radius:10px;background:var(--pn);font-size:14px;line-height:1.3}.rb-e b{flex:none;font:800 15px/1.3 var(--d);color:var(--gold)}
.rb-e.l{box-shadow:inset 3px 0 0 var(--gold)}.rb-ms{display:flex;flex-wrap:wrap;gap:6px}
.rb-card{display:flex;align-items:center;gap:12px;width:100%;text-align:left;min-height:60px}.rb-card .t{font:800 18px/1 var(--d);text-transform:uppercase}`;
if(typeof document!=='undefined'&&document.head&&document.createElement){const st=document.createElement('style');st.textContent=RBCSS;document.head.appendChild(st)}
